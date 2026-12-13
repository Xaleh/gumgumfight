import {
  applyFirstArts,
  type CardData,
  cardLegality,
  cardsWithArts,
  cleanArts,
  type Color,
  DECK_SIZE,
  FORMATS,
  findArt,
  formatIssues,
  formatDeckList,
  formatLabel,
  needsManual,
  isColorCompatible,
  leaderAllows,
  MAX_COPIES,
  anyNumberAllowed,
  parseDeckList,
  rarityCode,
  spoilerCards,
  validateDeck,
  validateYonkoDeck,
  withArt,
  YONKO_DECK_SIZE,
} from '@gumgum/engine';
import { Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { api, type ApiCard, ApiError, canPlay, type DeckDuplicate, type DeckSummary, hasPerk, isAdmin, modeLabel, spoilerText, whyNotPlayable } from '../api';
import { useAuth } from '../auth';
import { matchesCardQuery, parseCardQuery } from '../cardSearch';
import { deckNumbers } from '../deckLibrary';
import type { DeckLink } from '../deeplink';
import { useLongPress } from '../hooks/useLongPress';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { type MessageKey, type Translate, useT, useTryT } from '../i18n';
import { savedDeckData } from '../recap/matchDeck';
import { useSettings } from '../settings';
import { CardHoverPreview, fillSlots, StaticCardZoom } from './CardInfo';
import { CardFilterBar, cardRarities, type RarityFilter, SPOILER_SET as SPOILERS } from './CardFilterBar';
import { StaticCard } from './CardView';
import { DeckLibrary } from './DeckLibrary';
import { CostCurve, useFavoriteToggle } from './DeckTile';
import { DeckViewer } from './DeckViewer';
import { DeckSuggestionsPanel } from './DeckSuggestions';
import { DeckDetailsPanel } from './DeckDetails';
import { DeckVersionsPanel } from './DeckVersions';
import { HandTestPanel } from './HandTest';
import { Icon } from './Icons';
import { SupportModal } from './Support';
import { PageMenu } from './AppShell';
import { type PendingTour, setPendingDeck } from '../tourPending';

// A decklist em imagem (o desenho do kit de divulgação): carregada só ao exportar.
const MatchDeck = lazy(() => import('./MatchDeck'));

interface Draft {
  id: string | null; // null = ainda não salvo
  name: string;
  leader: string;
  cards: Map<string, number>;
  /** Arte alternativa escolhida: número da carta -> id da arte (`CardArt.id`). */
  arts: Map<string, string>;
  /** user = meu (editável); builtin/community = somente leitura, editar cria uma cópia. */
  kind: 'builtin' | 'community' | 'user';
}

const emptyDraft = (name: string): Draft => ({ id: null, name, leader: '', cards: new Map(), arts: new Map(), kind: 'user' });

/** O que desfazer/refazer restaura: Líder, cartas e artes (o nome e o deck salvo continuam). */
type Snapshot = Pick<Draft, 'leader' | 'cards' | 'arts'>;
const HISTORY_MAX = 100;

const COLORS: Array<{ id: Color; label: MessageKey }> = [
  { id: 'red', label: 'deck.color.red' },
  { id: 'green', label: 'deck.color.green' },
  { id: 'blue', label: 'deck.color.blue' },
  { id: 'purple', label: 'deck.color.purple' },
  { id: 'black', label: 'deck.color.black' },
  { id: 'yellow', label: 'deck.color.yellow' },
];

const CATEGORY_ORDER = { leader: 0, character: 1, event: 2, stage: 3 };
/** Os grupos do deck (grade e lista), na ordem em que aparecem. */
const DECK_CATEGORIES = ['character', 'event', 'stage'] as const;
const CATEGORY_LABEL: Record<CardData['category'], MessageKey> = {
  leader: 'deck.cat.leader',
  character: 'deck.cat.character',
  event: 'deck.cat.event',
  stage: 'deck.cat.stage',
};

const PAGE = 60;

/** Carta sob o mouse e o elemento dela (âncora do popover ampliado). */
interface Hovered {
  card: CardData;
  anchor: HTMLElement;
}

/**
 * Abre na biblioteca de decks; o editor abre ao escolher um deck. `link`: lista vinda de um deep
 * link (`/?deck=`): o editor abre com ela preenchida, como deck novo não salvo; `linkInvalid`:
 * havia um link, mas sem lista legível (só um aviso); `openId`: um deck salvo para abrir direto.
 */
export function DeckBuilder({
  onExit,
  link,
  linkInvalid,
  openId,
  startYonko,
  tour,
}: {
  onExit: () => void;
  link?: DeckLink;
  linkInvalid?: boolean;
  openId?: string;
  /** Abre direto um deck novo no modo Yonko (60 cartas, uma de cada), vindo da sala do Yonko. */
  startYonko?: boolean;
  /** Montando um deck para um torneio (a inscrição ficou pendente): aviso no topo e "Voltar ao torneio". */
  tour?: PendingTour;
}) {
  const [allCards, setAllCards] = useState<ApiCard[]>([]);
  const [decks, setDecks] = useState<DeckSummary[]>([]);
  const auth = useAuth();
  const t = useT();
  /** Avisos do motor (`validateDeck`, `formatIssues`, `parseDeckList`): chave `rules.…` ou o texto em português. */
  const tryT = useTryT();
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(t('deck.newDeckName')));
  const [dirty, setDirty] = useState(false);
  /** Biblioteca (galeria de decks) ou o editor de um deck. */
  const [view, setView] = useState<'library' | 'editor'>(link || linkInvalid || openId || startYonko ? 'editor' : 'library');
  /** Desfazer/refazer (Líder, cartas e artes). */
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  /** Aviso rápido da última mudança, com "Desfazer". */
  const [toast, setToast] = useState<{ text: string; key: number; plain?: boolean } | null>(null);
  const { showImages, animations } = useSettings();
  /** O modo que o jogador escolheu para ver o deck; `null` = ainda o padrão (ver `mode`, mais abaixo). */
  const [pickedMode, setMode] = useState<'list' | 'grid' | 'curve' | 'hand' | 'tips' | 'versions' | 'details' | null>(null);
  /** "Exportar imagem": a decklist desenhada para baixar e compartilhar. */
  const [imageOpen, setImageOpen] = useState(false);
  /** Tela estreita: catálogo ou deck (abas no pé da tela). */
  const [mobileTab, setMobileTab] = useState<'catalog' | 'deck'>('catalog');
  /** Até onde cada aba estava rolada: voltar ao catálogo cai na mesma carta, e não no topo da grade. */
  const tabScroll = useRef({ catalog: 0, deck: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  /** Cresce a cada carta que entra ou sai pela mão do jogador: refaz o pulso da contagem na aba "Deck". */
  const [totalTick, setTotalTick] = useState(0);
  /** Deck salvo com a mesma lista (aviso antes de criar uma cópia sem mudança). */
  const [dupe, setDupe] = useState<DeckDuplicate | null>(null);
  /** Visualizador aberto: o rascunho (`draft`) ou um deck da biblioteca (id). */
  const [viewing, setViewing] = useState<'draft' | string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** Montando para um torneio: o último deck salvo vale nele (ou por que não). */
  const [tourCheck, setTourCheck] = useState<{ ok: true; name: string } | { ok: false; why: string | null } | null>(null);
  /** Confere o deck salvo nas regras do torneio e, se vale, deixa-o escolhido para a volta à inscrição. */
  const checkForTour = (d: DeckSummary | undefined) => {
    if (!tour || !d) return;
    if (canPlay(d, tour.format, tour.spoilers, tour.spoilerSet)) {
      setPendingDeck(tour.id, d.id);
      setTourCheck({ ok: true, name: d.name });
    } else setTourCheck({ ok: false, why: whyNotPlayable(d, tour.format, tour.spoilers, tour.spoilerSet) });
  };
  const [error, setError] = useState<string | null>(null);
  const [hovered, setHoveredState] = useState<Hovered | null>(null);
  const [textModal, setTextModal] = useState<null | 'import' | 'export'>(null);
  /** Carta com o seletor de arte alternativa aberto. */
  const [artPicker, setArtPicker] = useState<CardData | null>(null);
  /**
   * Artes alternativas (AA) são do plano Grumete (R$ 5) para cima; sem ele, o clique abre o convite para apoiar.
   * Com o apoio desligado no servidor, ficam livres para todos (como as Estatísticas Pro).
   */
  const canAltArt = !auth.config?.support || hasPerk(auth.user, 'grumete');
  const [aaLocked, setAaLocked] = useState(false);
  const openArtPicker = (card: CardData) => (canAltArt ? setArtPicker(card) : setAaLocked(true));
  /** Carta aberta em modal (toque longo). */
  const [zoom, setZoom] = useState<CardData | null>(null);
  const closeZoom = useCallback(() => setZoom(null), []);
  /** Com mouse, a carta sob o cursor aparece ampliada num popover; no toque, segurar o dedo abre o modal. */
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');
  /** Tela estreita: os filtros ficam escondidos atrás do botão "Filtros" para sobrar espaço para as cartas. */
  const narrow = useMediaQuery('(max-width: 1100px)');
  /**
   * O "−" na carta do catálogo que já está no deck: no toque não há botão direito, e na tela estreita o deck (com
   * o − e o + dele) fica na outra aba.
   */
  const quickRemove = narrow || !canHover;
  // Toque longo numa linha do deck atual: abre a carta dela (um só handler para a lista toda).
  const entryPress = useLongPress<HTMLDivElement>((e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('.entry')?.dataset.card;
    const card = id ? byId.get(id) : undefined;
    if (card) setZoom(shown(card));
  });
  const setHovered = useCallback((card: CardData | null, anchor?: HTMLElement) => {
    setHoveredState(card && anchor ? { card, anchor } : null);
  }, []);
  // Rolar a tela move a âncora: o popover fecha até a próxima carta sob o mouse.
  useEffect(() => {
    if (!hovered) return;
    const off = () => setHoveredState(null);
    window.addEventListener('scroll', off, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', off, { capture: true });
  }, [hovered]);
  // A carta saiu da tela (por exemplo, a última cópia foi removida do deck) sem disparar mouseleave.
  useEffect(() => {
    if (hovered && !hovered.anchor.isConnected) setHoveredState(null);
  });

  // filtros
  const [query, setQuery] = useState('');
  const [colors, setColors] = useState<Color[]>([]);
  const [category, setCategory] = useState<'' | 'leader' | 'character' | 'event' | 'stage'>('');
  const [cost, setCost] = useState('');
  const [rarity, setRarity] = useState<RarityFilter>('');
  const [set, setSet] = useState('');
  const [onlyCompatible, setOnlyCompatible] = useState(true);
  const [onlyAutomated, setOnlyAutomated] = useState(false);
  /** Montando para o All Blue: o catálogo só mostra o que vale nele e a lista marca o que não vale. */
  const [allBlue, setAllBlue] = useState(false);
  /**
   * Montando para o Yonko (mesa de todos contra todos): 60 cartas, uma cópia de cada (docs/regras-yonko.md). Liga
   * sozinho ao abrir ou importar uma lista com mais de 50 cartas.
   */
  const [yonko, setYonko] = useState(Boolean(startYonko));
  /** Tamanho do deck e cópias de cada carta no modo em uso. */
  const target = yonko ? YONKO_DECK_SIZE : DECK_SIZE;
  const copiesMax = yonko ? 1 : MAX_COPIES;
  /** A carta já tem o máximo de cópias (no Yonko, nem "any number of this card" passa de 1). */
  const atMax = (card: CardData | undefined, n: number) => (yonko ? n >= 1 : n >= MAX_COPIES && !(card && anyNumberAllowed(card)));
  const [limit, setLimit] = useState(PAGE);

  const byId = useMemo(() => new Map(allCards.map((c) => [c.id, c])), [allCards]);
  // O deck em grade (o padrão com as imagens das cartas ligadas; sem elas, a lista), lista, curva, mão de teste…
  // Versões e detalhes só existem para deck salvo, e a curva só é um modo na tela estreita (na larga ela fica sempre à
  // vista no resumo ao lado): fora disso vale o padrão.
  const homeMode = showImages ? 'grid' : 'list';
  const wantedMode = pickedMode ?? homeMode;
  const mode = ((wantedMode === 'versions' || wantedMode === 'details') && !draft.id) || (wantedMode === 'curve' && !narrow) ? homeMode : wantedMode;
  const leader = draft.leader ? byId.get(draft.leader) : undefined;
  /** Prévia do Importar lista, refeita a cada tecla: o Líder, quantas cartas e as linhas que ficariam de fora. */
  const previewList = useCallback(
    (text: string): ListPreview => {
      const parsed = parseDeckList(text, byId);
      return {
        leader: parsed.leader ? (byId.get(parsed.leader) ?? null) : null,
        total: parsed.cards.reduce((s, c) => s + c.count, 0),
        errors: parsed.errorDetails.map((e) => tryT(e.code, e.params) ?? e.message),
      };
    },
    [byId, tryT],
  );
  /** A carta com a arte escolhida neste deck (Líder e lista do deck; o catálogo mostra a arte normal). */
  const shown = (card: CardData) => withArt(card, draft.arts.get(card.id));

  const refreshDecks = useCallback(() => api.decks().then(setDecks), []);

  useEffect(() => {
    Promise.all([api.cards(), api.decks()])
      .then(([cards, list]) => {
        setAllCards(cards);
        setDecks(list);
        if (link) applyLink(link, new Map(cards.map((c) => [c.id, c])));
        else if (linkInvalid) setNotice(t('deck.linkInvalid'));
        else if (openId) void openDeck(openId);
        else if (startYonko) setNotice(t('deck.yonkoStart'));
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Lista de um deep link: vira um deck novo, não salvo, com os avisos do parser (como o Importar lista). */
  const applyLink = (l: DeckLink, cards: Map<string, CardData>) => {
    const parsed = parseDeckList(l.text, cards);
    const total = parsed.cards.reduce((n, c) => n + c.count, 0);
    const errors = parsed.errorDetails.map((e) => tryT(e.code, e.params) ?? e.message);
    if (!parsed.leader && !total) {
      setNotice(t('deck.linkInvalid'));
      setError(errors.length ? errors.join('\n') : null);
      return;
    }
    setDraft({ id: null, name: l.name ?? t('deck.newDeckName'), leader: parsed.leader ?? '', cards: new Map(parsed.cards.map((c) => [c.id, c.count])), arts: new Map(), kind: 'user' });
    setDirty(true);
    if (l.format === 'allblue') setAllBlue(true);
    setYonko(total > DECK_SIZE);
    setNotice(l.format ? t('deck.linkImportedFormat', { format: formatLabel(l.format) }) : t('deck.linkImported'));
    setError(errors.length ? errors.join('\n') : null);
  };

  useEffect(() => setLimit(PAGE), [query, colors, category, cost, rarity, set, onlyCompatible, onlyAutomated, allBlue, yonko, draft.leader]);

  // Avisa antes de sair com alterações não salvas.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const confirmDiscard = () => !dirty || window.confirm(t('deck.confirmDiscard'));
  /** Admin/dev corrige o nome de um deck de outro jogador sem criar cópia (as cartas continuam somente leitura) ou o apaga. */
  const staff = isAdmin(auth.user?.role);
  const renaming = staff && draft.kind === 'community' && draft.id !== null;
  const canDelete = draft.id !== null && (draft.kind === 'user' || renaming);

  const sets = useMemo(() => [...new Set(allCards.map((c) => c.set ?? c.id.split('-')[0]))].sort(), [allCards]);
  /** Coleções que ainda têm cartas de spoiler (não lançadas na API oficial). */
  const spoilerSets = useMemo(() => new Set(allCards.filter((c) => c.spoiler).map((c) => c.set ?? c.id.split('-')[0])), [allCards]);

  /** Raridades que existem no catálogo (o seletor some na escolha do Líder: todo Líder é "L"). */
  const rarities = useMemo(() => cardRarities(allCards), [allCards]);

  /** Sem Líder escolhido, a lista mostra só Líderes. */
  const choosingLeader = !draft.leader;

  /** Nomes das cores e das categorias no idioma em vigor também valem como atalho da busca ("rouge", "eventos"). */
  const searchAliases = useMemo(() => {
    const aliases: Record<string, string> = {};
    for (const c of COLORS) aliases[t(c.label)] = c.id;
    for (const cat of ['leader', 'character', 'event', 'stage'] as const) aliases[t(CATEGORY_LABEL[cat])] = cat;
    return aliases;
  }, [t]);

  const filtered = useMemo(() => {
    const q = parseCardQuery(query, searchAliases);
    const ctx = { inDeck: (id: string) => id === draft.leader || draft.cards.has(id) };
    return allCards
      .filter((c) => {
        if (choosingLeader && c.category !== 'leader') return false;
        if (!choosingLeader && category && c.category !== category) return false;
        if (!choosingLeader && !category && c.category === 'leader' && !q.wantsLeaders) return false;
        if (colors.length && !c.colors.some((col) => colors.includes(col))) return false;
        if (cost !== '' && (cost === '10' ? (c.cost ?? -1) < 10 : c.cost !== Number(cost))) return false;
        if (!choosingLeader && rarity && rarityCode(c.rarity) !== rarity) return false;
        if (set === SPOILERS ? !c.spoiler : set && (c.set ?? c.id.split('-')[0]) !== set) return false;
        if (onlyCompatible && leader && c.category !== 'leader' && (!isColorCompatible(leader, c) || !leaderAllows(leader, c))) return false;
        if (onlyAutomated && needsManual(c)) return false;
        if (allBlue && cardLegality(c.id, 'allblue', undefined, c) !== 'legal') return false;
        return matchesCardQuery(c, q, ctx);
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [allCards, query, searchAliases, colors, category, cost, rarity, set, onlyCompatible, onlyAutomated, allBlue, leader, choosingLeader, draft.leader, draft.cards]);

  const deckList = useMemo(
    () => ({
      id: draft.id ?? 'rascunho',
      name: draft.name,
      leader: draft.leader,
      cards: [...draft.cards].map(([id, count]) => ({ id, count })),
      arts: Object.fromEntries(draft.arts),
    }),
    [draft],
  );
  /** Cartas do deck que têm arte alternativa, e se todas já estão com uma. */
  const artCards = useMemo(() => cardsWithArts(deckList, byId), [deckList, byId]);
  const allArts = artCards.length > 0 && artCards.length === Object.keys(cleanArts(deckList, byId) ?? {}).length;
  const report = useMemo(() => (yonko ? validateYonkoDeck(deckList, byId) : validateDeck(deckList, byId)), [deckList, byId, yonko]);
  /** Em quais formatos o deck pode ser usado, e por que não nos outros. */
  const legality = useMemo(
    () =>
      FORMATS.map((f) => {
        const issues = formatIssues(deckList, f.id, undefined, byId);
        return { ...f, issues, texts: issues.map((i) => tryT(i.code, i.params) ?? i.message) };
      }),
    [deckList, byId, tryT],
  );
  /** Cartas de spoiler (ainda não lançadas): o deck não vale na ranqueada nem em torneio sem spoilers. */
  const spoilers = useMemo(() => spoilerCards(deckList, byId), [deckList, byId]);
  const formatProblems = useMemo(
    // Montando para o All Blue, só os avisos dele (banidas e rotação da Bandai não valem lá); fora
    // disso, só os dos formatos oficiais: num deck comum, cada SR viraria um aviso (o selo do
    // formato continua dizendo o motivo).
    // No Yonko não há lista de banidas nem ranqueada: só as regras do deck (em `report`).
    () =>
      yonko ? [] : [...new Set([...legality.filter((f) => (f.id === 'allblue') === allBlue).flatMap((f) => f.texts), ...(spoilers.length ? [spoilerText(spoilers)] : [])])],
    [legality, spoilers, allBlue, yonko],
  );

  // ------------------------------------------------------------------ edição

  /**
   * Decks prontos são somente leitura: a primeira alteração cria uma cópia. Cada mudança de
   * Líder, cartas ou artes entra no desfazer (`record: false` para o nome); `label` vira o aviso rápido.
   */
  const edit = (fn: (d: Draft) => Draft, { label, record = true }: { label?: string; record?: boolean } = {}) => {
    if (draft.kind !== 'user') {
      setNotice(
        draft.kind === 'builtin' ? t('deck.noticeBuiltinEditing') : t('deck.noticeCommunityEditing'),
      );
    }
    if (record) {
      setPast((p) => [...p.slice(-(HISTORY_MAX - 1)), { leader: draft.leader, cards: draft.cards, arts: draft.arts }]);
      setFuture([]);
    }
    setDupe(null);
    setDraft((d) => {
      const base = d.kind !== 'user' ? { ...d, id: null, kind: 'user' as const, name: t('deck.copyName', { name: d.name }) } : d;
      return fn({ ...base, cards: new Map(base.cards), arts: new Map(base.arts) });
    });
    setDirty(true);
    if (label) setToast({ text: label, key: Date.now() });
  };

  const snapshot = (): Snapshot => ({ leader: draft.leader, cards: draft.cards, arts: draft.arts });
  const undo = () => {
    const prev = past[past.length - 1];
    if (!prev) return;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [snapshot(), ...f]);
    setDraft((d) => ({ ...d, ...prev }));
    setDirty(true);
    setDupe(null);
    setToast(null);
  };
  const redo = () => {
    const next = future[0];
    if (!next) return;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, snapshot()]);
    setDraft((d) => ({ ...d, ...next }));
    setDirty(true);
    setDupe(null);
    setToast(null);
  };
  const resetHistory = () => {
    setPast([]);
    setFuture([]);
    setToast(null);
    setDupe(null);
  };

  // Ctrl+Z / Ctrl+Shift+Z (ou Ctrl+Y) no editor, fora dos campos de texto.
  useEffect(() => {
    if (view !== 'editor') return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).closest('input, textarea, select')) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // O aviso rápido some sozinho.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const switchTab = (tab: 'catalog' | 'deck') => {
    if (tab === mobileTab) return;
    tabScroll.current[mobileTab] = pageScroller(rootRef.current).scrollTop;
    setMobileTab(tab);
  };
  // Cada aba volta para onde estava rolada (o deck abre no topo na primeira vez).
  useLayoutEffect(() => {
    if (view === 'editor' && narrow) pageScroller(rootRef.current).scrollTop = tabScroll.current[mobileTab];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileTab]);
  // Outro deck no editor: as duas abas começam do topo.
  useEffect(() => {
    tabScroll.current = { catalog: 0, deck: 0 };
  }, [view]);

  const add = (card: CardData) => {
    if (card.category === 'leader') {
      edit((d) => ({ ...d, leader: card.id }), { label: t('decks.builder.leaderSet', { name: card.name }) });
      // O convite do deck novo ("Escolha um Líder para começar") já foi atendido.
      if (notice === t('deck.pickLeaderToStart')) setNotice(null);
      return;
    }
    const current = draft.cards.get(card.id) ?? 0;
    if (atMax(card, current)) {
      const text = t('deck.maxCopies', { n: copiesMax, name: card.name });
      setNotice(text);
      // Na tela estreita o aviso do deck está na outra aba: quem tocou na carta vê por que nada entrou.
      if (narrow) setToast({ text, key: Date.now(), plain: true });
      return;
    }
    edit(
      (d) => {
        d.cards.set(card.id, current + 1);
        return d;
      },
      { label: t('decks.builder.added', { name: card.name }) },
    );
    setTotalTick((n) => n + 1);
  };

  const remove = (id: string) => {
    if (!draft.cards.has(id)) return;
    edit(
      (d) => {
        const n = (d.cards.get(id) ?? 0) - 1;
        if (n > 0) d.cards.set(id, n);
        else d.cards.delete(id);
        return d;
      },
      { label: t('decks.builder.removed', { name: byId.get(id)?.name ?? id }) },
    );
    setTotalTick((n) => n + 1);
  };

  /** Abre um deck salvo no editor; `copy`: já como cópia minha, não salva (o "Duplicar" da biblioteca). */
  const openDeck = async (id: string, { copy = false } = {}) => {
    try {
      const { deck } = await api.deck(id);
      const cards = new Map(deck.cards.map((c) => [c.id, c.count]));
      const arts = new Map(Object.entries(deck.arts ?? {}));
      // Lista de mais de 50 cartas: é um deck do Yonko.
      setYonko(deck.cards.reduce((n, c) => n + c.count, 0) > DECK_SIZE);
      if (copy) {
        setDraft({ id: null, name: t('deck.copyName', { name: deck.name }), leader: deck.leader, cards, arts, kind: 'user' });
        setDirty(true);
        setNotice(t('deck.copyCreated'));
      } else {
        setDraft({ id: deck.id, name: deck.name, leader: deck.leader, cards, arts, kind: deck.kind === 'builtin' ? 'builtin' : deck.mine ? 'user' : 'community' });
        setDirty(false);
        setNotice(
          deck.kind === 'builtin'
            ? t('deck.noticeBuiltinOpened')
            : deck.mine
              ? null
              : staff
                ? t('deck.noticeCommunityOpenedAdmin')
                : t('deck.noticeCommunityOpened'),
        );
      }
      resetHistory();
      setError(null);
      setMobileTab('catalog');
      setView('editor');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const load = (id: string) => {
    if (confirmDiscard()) void openDeck(id);
  };

  /** Sem nome (vazio ou o "Novo deck" de partida), o deck leva o nome do Líder. */
  const nameToSave = () => {
    const name = draft.name.trim();
    return name && name !== t('deck.newDeckName') ? name : (leader?.name ?? t('deck.unnamed'));
  };

  /** `allowDuplicate`: salva mesmo que já exista um deck com a mesma lista (depois do aviso). */
  const save = async ({ allowDuplicate = false } = {}) => {
    if (!renaming && !draft.leader) {
      setError(t('decks.builder.needLeader'));
      return;
    }
    if (renaming) {
      try {
        const saved = await api.renameDeck(draft.id!, nameToSave());
        setDraft((d) => ({ ...d, name: saved.name }));
        setDirty(false);
        setNotice(t('deck.renamed'));
        setError(null);
        await refreshDecks();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
      return;
    }
    // Só as artes das cartas que ainda estão no deck.
    const input = { name: nameToSave(), leader: draft.leader, cards: deckList.cards, arts: cleanArts(deckList, byId) ?? {} };
    try {
      const saved =
        draft.id && draft.kind === 'user' ? await api.updateDeck(draft.id, input) : await api.createDeck(input, { checkDuplicate: !allowDuplicate });
      setDraft((d) => ({ ...d, id: saved.id, kind: 'user', name: saved.name }));
      setDirty(false);
      setDupe(null);
      setNotice(yonko ? (saved.yonko?.length === 0 ? t('deck.savedReadyYonko') : t('deck.savedDraft')) : saved.valid ? t('deck.savedReady') : t('deck.savedDraft'));
      setError(null);
      if (!yonko) checkForTour(saved);
      await refreshDecks();
    } catch (e) {
      if (e instanceof ApiError && e.errorCode === 'deckDuplicate' && e.data.duplicate) {
        setDupe(e.data.duplicate as DeckDuplicate);
        return;
      }
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /** A lista já existe num deck de outro (ou pronto): favorita esse deck e abre-o; mudar as cartas depois cria um deck novo. */
  const favoriteDupe = async (d: DeckDuplicate) => {
    try {
      await api.favoriteDeck(d.id, true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return;
    }
    setDecks((ds) => ds.map((x) => (x.id === d.id ? { ...x, favorite: true } : x)));
    checkForTour(decks.find((x) => x.id === d.id));
    await openDeck(d.id);
    setNotice(t('decks.builder.dupFavorited', { name: d.name }));
  };

  const del = async () => {
    if (!draft.id || !canDelete) return;
    if (!window.confirm(t(draft.kind === 'user' ? 'deck.confirmDelete' : 'deck.confirmDeleteOther', { name: draft.name }))) return;
    try {
      await api.deleteDeck(draft.id);
      setDraft(emptyDraft(t('deck.newDeckName')));
      setDirty(false);
      resetHistory();
      setNotice(null);
      setError(null);
      await refreshDecks();
      setView('library');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /** Apagar pela biblioteca: o meu, ou (admin/dev) o de outro jogador. */
  const deleteFromLibrary = async (d: DeckSummary) => {
    if (!window.confirm(t(d.mine ? 'deck.confirmDelete' : 'deck.confirmDeleteOther', { name: d.name }))) return;
    try {
      await api.deleteDeck(d.id);
      setError(null);
      await refreshDecks();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /** Volta para a biblioteca (avisa antes de perder alterações). */
  const toLibrary = () => {
    if (!confirmDiscard()) return;
    setDraft(emptyDraft(t('deck.newDeckName')));
    setDirty(false);
    resetHistory();
    setNotice(null);
    setError(null);
    setView('library');
  };

  const duplicate = () => {
    setDraft((d) => ({ ...d, id: null, kind: 'user', name: t('deck.copyName', { name: d.name }), cards: new Map(d.cards), arts: canAltArt ? new Map(d.arts) : new Map() }));
    setDirty(true);
    setNotice(t('deck.copyCreated'));
  };

  const newDeck = () => {
    if (!confirmDiscard()) return;
    setYonko(false);
    setDraft(emptyDraft(t('deck.newDeckName')));
    setDirty(false);
    resetHistory();
    setError(null);
    setNotice(t('deck.pickLeaderToStart'));
    setMobileTab('catalog');
    setView('editor');
  };

  /** Botão das artes: aplica a primeira arte alternativa em todas as cartas que têm uma; com todas aplicadas, volta às normais. */
  const toggleArts = () => {
    if (allArts) {
      edit((d) => ({ ...d, arts: new Map() }));
      setNotice(t('deck.artsRemoved'));
      return;
    }
    if (!canAltArt) {
      setAaLocked(true);
      return;
    }
    const arts = applyFirstArts(deckList, byId);
    edit((d) => ({ ...d, arts: new Map(Object.entries(arts)) }));
    setNotice(t('deck.artsApplied', { n: Object.keys(arts).length }));
  };

  /** Escolha manual de uma arte (`null` = a arte normal). */
  const chooseArt = (cardId: string, artId: string | null) => {
    edit((d) => {
      if (artId) d.arts.set(cardId, artId);
      else d.arts.delete(cardId);
      return d;
    });
  };

  // ------------------------------------------------------------------ resumo

  const entries = useMemo(
    () =>
      [...draft.cards]
        .map(([id, count]) => ({ id, count, card: byId.get(id) }))
        .sort((a, b) => {
          const ca = a.card ? CATEGORY_ORDER[a.card.category] : 9;
          const cb = b.card ? CATEGORY_ORDER[b.card.category] : 9;
          return ca - cb || (a.card?.cost ?? 0) - (b.card?.cost ?? 0) || a.id.localeCompare(b.id);
        }),
    [draft.cards, byId],
  );

  /** A grade do deck por tipo de carta, como no visualizador. */
  const groups = useMemo(
    () =>
      DECK_CATEGORIES.map((cat) => {
        const list = entries.filter((e) => e.card?.category === cat);
        return { cat, entries: list, count: list.reduce((n, e) => n + e.count, 0) };
      }).filter((g) => g.entries.length),
    [entries],
  );

  const errorIds = new Set(report.issues.filter((i) => i.level === 'error' && i.cardId).map((i) => i.cardId));
  /** Montando para o All Blue: a carta do deck que não vale nele (SR, SEC ou sem raridade conhecida). */
  const notAllBlue = (id: string) => allBlue && cardLegality(id, 'allblue', undefined, byId.get(id)) !== 'legal';
  const numbers = useMemo(() => deckNumbers(deckList.cards, byId), [deckList, byId]);
  const toggleFavorite = useFavoriteToggle(setDecks, setError);
  const storageHint = auth.user ? t('deck.storageAccount') : `${t('deck.storageBrowser')}${auth.clientId ? ` ${t('deck.storageSignIn')}` : ''}`;
  const viewerOf = (id: string) => {
    const d = decks.find((x) => x.id === id);
    const mine = d?.kind === 'user' && d.mine;
    // Admin/Dev abre o deck de outro jogador como ele é, para corrigir o nome; mudar as cartas cria uma cópia.
    const rename = !mine && staff && d?.kind === 'user';
    return (
      <DeckViewer
        deckId={id}
        onClose={() => setViewing(null)}
        onEdit={() => {
          setViewing(null);
          void openDeck(id, { copy: !mine && !rename });
        }}
        editLabel={mine ? t('decks.edit') : rename ? t('decks.editName') : t('decks.duplicate')}
      />
    );
  };

  // ------------------------------------------------------------------ render

  /** Deck sem cartas: o convite para o catálogo (na tela estreita ele está na outra aba, e o botão leva até lá). */
  const deckEmpty = (
    <div className="dk-deck-empty muted small">
      <span>{canHover ? t('deck.emptyMouse') : t('deck.emptyTouch')}</span>
      {narrow && (
        <button type="button" className="btn small" onClick={() => switchTab('catalog')}>
          <Icon name="grid" size={16} /> {t('decks.builder.tabCatalog')}
        </button>
      )}
    </div>
  );

  if (view === 'library') {
    return (
      <div className="builder library">
        {tour && <TourGoal tour={tour} check={tourCheck} onBack={onExit} />}
        <DeckLibrary
          decks={decks}
          staff={staff}
          hint={storageHint}
          error={error}
          onMenu={onExit}
          onNew={newDeck}
          onImport={() => {
            newDeck();
            setTextModal('import');
          }}
          onOpen={(id) => void openDeck(id)}
          onView={(id) => setViewing(id)}
          onDuplicate={(id) => void openDeck(id, { copy: true })}
          onDelete={deleteFromLibrary}
          onFavorite={toggleFavorite}
        />
        {viewing && viewing !== 'draft' && viewerOf(viewing)}
      </div>
    );
  }

  return (
    <div ref={rootRef} className={['builder', `anim-${animations}`, narrow ? `tab-${mobileTab}` : ''].join(' ')}>
      <header className="builder-header">
        <button className="btn small" onClick={toLibrary}>
          {t('decks.builder.back')}
        </button>
        <h2>{t('deck.title')}</h2>
        <div className="builder-tools">
          <button type="button" className="btn small icon" onClick={undo} disabled={!past.length} aria-label={t('decks.builder.undo')} title={t('decks.builder.undoTitle')}>
            <Icon name="undo" size={18} />
          </button>
          <button type="button" className="btn small icon" onClick={redo} disabled={!future.length} aria-label={t('decks.builder.redo')} title={t('decks.builder.redoTitle')}>
            <Icon name="redo" size={18} />
          </button>
          <button type="button" className="btn small" onClick={() => setViewing('draft')} disabled={!draft.leader && !entries.length}>
            <Icon name="eye" size={16} /> <span className="wide">{t('decks.builder.view')}</span>
          </button>
          <button
            className="btn small primary"
            onClick={() => void save()}
            disabled={(!dirty && draft.id !== null) || (!renaming && !draft.leader)}
            title={!renaming && !draft.leader ? t('decks.builder.needLeader') : undefined}
          >
            {renaming ? t('deck.saveName') : draft.id && draft.kind === 'user' ? t('common.save') : t('deck.saveDeck')}
          </button>
        </div>
        <PageMenu confirmLeave={confirmDiscard} />
      </header>

      {error && (
        <div className="error" onClick={() => setError(null)}>
          {error}
        </div>
      )}
      {dupe && (
        <div className="dk-dupe" role="alert">
          <span>{dupe.mine ? t('decks.builder.dupMine', { name: dupe.name }) : t('decks.builder.dupOther', { name: dupe.name })}</span>
          <div className="btn-row">
            {!dupe.mine && (
              <button className="btn small primary" onClick={() => void favoriteDupe(dupe)}>
                <Icon name="star" size={16} /> {t('decks.builder.dupFavorite', { name: dupe.name })}
              </button>
            )}
            <button className={['btn small', dupe.mine ? 'primary' : ''].join(' ')} onClick={() => (dupe.mine ? load(dupe.id) : setViewing(dupe.id))}>
              {t('decks.builder.dupOpen', { name: dupe.name })}
            </button>
            <button className="btn small" onClick={() => void save({ allowDuplicate: true })}>
              {t('decks.builder.dupSave')}
            </button>
          </div>
        </div>
      )}

      <div className="builder-body">
        {/* ------------------------------------------------ catálogo */}
        <section className="builder-catalog">
          <div className="catalog-top">
          <CardFilterBar
            value={{ query, colors, category, cost, rarity: choosingLeader ? '' : rarity, set }}
            onChange={(p) => {
              if (p.query !== undefined) setQuery(p.query);
              if (p.colors !== undefined) setColors(p.colors);
              if (p.category !== undefined) setCategory(p.category);
              if (p.cost !== undefined) setCost(p.cost);
              if (p.rarity !== undefined) setRarity(p.rarity);
              if (p.set !== undefined) setSet(p.set);
            }}
            narrow={narrow}
            categories={choosingLeader ? [] : ['character', 'event', 'stage', 'leader']}
            rarities={choosingLeader ? [] : rarities}
            sets={sets}
            spoilerSets={spoilerSets}
            extraActive={[!onlyCompatible, onlyAutomated, allBlue, yonko].filter(Boolean).length}
          >
            {leader && (
              <label className="check">
                <input type="checkbox" checked={onlyCompatible} onChange={(e) => setOnlyCompatible(e.target.checked)} />
                {t('deck.onlyLeaderColors')}
              </label>
            )}
            <label className="check">
              <input type="checkbox" checked={onlyAutomated} onChange={(e) => setOnlyAutomated(e.target.checked)} />
              {t('deck.onlyAutomated')}
            </label>
            <label className="check" title={t('deck.onlyAllBlueTitle')}>
              <input
                type="checkbox"
                checked={allBlue}
                onChange={(e) => {
                  setAllBlue(e.target.checked);
                  if (e.target.checked) setYonko(false);
                }}
              />
              {t('deck.onlyAllBlue')}
            </label>
            <label className="check" title={t('deck.buildYonkoTitle')}>
              <input
                type="checkbox"
                checked={yonko}
                onChange={(e) => {
                  setYonko(e.target.checked);
                  if (e.target.checked) setAllBlue(false);
                }}
              />
              {t('deck.buildYonko')}
            </label>
          </CardFilterBar>

          <div className="catalog-hint muted small">
            {choosingLeader
              ? canHover
                ? t('deck.hintPickLeaderMouse')
                : t('deck.hintPickLeaderTouch')
              : canHover
                ? t('deck.hintCatalogMouse')
                : t('deck.hintCatalogTouch')}{' '}
            {t('deck.cardsCount', { n: filtered.length })}
          </div>
          </div>

          <div className="card-grid">
            {filtered.slice(0, limit).map((c) => {
              const n = draft.cards.get(c.id) ?? 0;
              const incompatible = leader && c.category !== 'leader' && (!isColorCompatible(leader, c) || !leaderAllows(leader, c));
              return (
                <div key={c.id} className="grid-cell">
                  {quickRemove && n > 0 && (
                    <button type="button" className="dk-cell-remove" onClick={() => remove(c.id)} aria-label={t('deck.removeOne')} title={t('deck.removeOne')}>
                      −
                    </button>
                  )}
                  <StaticCard
                    card={c}
                    highlight={c.id === draft.leader ? 'selected' : n > 0 ? 'playable' : null}
                    dimmed={Boolean(incompatible) || (c.category !== 'leader' && atMax(c, n))}
                    onClick={() => add(c)}
                    onContextMenu={() => remove(c.id)}
                    onHover={setHovered}
                    onLongPress={setZoom}
                    badge={
                      <>
                        {n > 0 && <span className="copies">{n}/{copiesMax}</span>}
                        {needsManual(c) && (
                          <span className="manual-badge" title={t('deck.manualTitle')}>
                            ⚙
                          </span>
                        )}
                        {!allBlue && !yonko && <LegalityBadge id={c.id} />}
                      </>
                    }
                  />
                  <div className="grid-caption" title={c.name}>
                    {c.id}
                  </div>
                </div>
              );
            })}
          </div>
          {filtered.length > limit && (
            <button className="btn more" onClick={() => setLimit((l) => l + PAGE)}>
              {t('deck.showMore', { n: filtered.length - limit })}
            </button>
          )}
          {allCards.length === 0 && !error && <div className="muted">{t('deck.loadingCards')}</div>}
        </section>

        {/* ------------------------------------------------ deck atual */}
        <aside className="builder-deck">
          {/* Topo do painel (não rola): nome, total e o quanto falta para fechar o deck. */}
          <div className="dk-deck-head">
            <div className="dk-deck-title">
              <input
                className="deck-name"
                value={draft.name}
                maxLength={60}
                onChange={(e) => {
                  const name = e.target.value;
                  if (!renaming) return edit((d) => ({ ...d, name }), { record: false });
                  setDraft((d) => ({ ...d, name }));
                  setDirty(true);
                }}
                aria-label={t('deck.nameLabel')}
              />
              <div className={['deck-total', report.total === target ? 'ok' : ''].join(' ')}>
                <b>{report.total}</b>/{target}
              </div>
            </div>
            <div className={['dk-deck-progress', report.total === target ? 'ok' : report.total > target ? 'over' : ''].join(' ')} aria-hidden="true">
              <span style={{ width: `${Math.min(100, (report.total / target) * 100)}%` }} />
            </div>
            {tour && <TourGoal tour={tour} check={tourCheck} onBack={onExit} />}
            {notice && <div className="notice">{notice}</div>}
          </div>

          <div className="dk-deck-cols">
            {/* Resumo do deck, no jeito do visualizador: Líder, formatos, curva e os números. Na tela larga é a coluna da esquerda. */}
            <div className="dk-deck-side">
              <div className="leader-slot">
                {leader ? (
                  <>
                    <StaticCard card={shown(leader)} onHover={setHovered} onLongPress={setZoom} />
                    <div className="leader-info">
                      <div className="dk-label">{t('deck.leader')}</div>
                      <b>{leader.name}</b>
                      <div className="small muted">
                        {t('deck.leaderLine', {
                          colors: leader.colors
                            .map((c) => {
                              const label = COLORS.find((x) => x.id === c)?.label;
                              return label ? t(label) : undefined;
                            })
                            .join(' / '),
                          life: leader.life,
                        })}
                      </div>
                      <div className="btn-row leader-actions">
                        <button className="btn small" onClick={() => edit((d) => ({ ...d, leader: '' }), { label: t('decks.builder.leaderCleared') })}>
                          {t('deck.changeLeader')}
                        </button>
                        {leader.arts?.length ? (
                          <button className="btn small" onClick={() => openArtPicker(leader)} title={t('deck.artChooseTitle')}>
                            <Icon name="palette" size={16} /> {t('deck.artChoose')}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="leader-empty" aria-hidden="true">
                      <Icon name="crown" size={28} />
                    </div>
                    <div className="leader-info muted small">{t('deck.noLeader')}</div>
                  </>
                )}
              </div>

              {(draft.leader || entries.length > 0) && (
                <div className="dk-chips">
                  {yonko && (
                    <span className={['dk-chip', report.valid ? 'ok' : 'bad'].join(' ')} title={report.valid ? t('deck.yonkoReady') : t('deck.yonkoNotReady')}>
                      {report.valid ? '✓' : '🚫'} {t('yonko.title')}
                    </span>
                  )}
                  {!yonko &&
                    legality.map((f) => (
                      <span key={f.id} className={['dk-chip', f.issues.length ? 'bad' : 'ok'].join(' ')} title={f.texts.join('\n') || t('deck.allowedIn', { format: f.label })}>
                        {f.issues.length ? '🚫' : '✓'} {f.label}
                      </span>
                    ))}
                  {!yonko && spoilers.length > 0 && (
                    <span className="dk-chip bad" title={spoilerText(spoilers)}>
                      🚫 {t('deck.rankedChip')}
                    </span>
                  )}
                </div>
              )}

              <div className="dk-deck-curve">
                <div className="dk-label">{t('deck.costCurve')}</div>
                <CostCurve curve={numbers.curve} tall />
                {/* Na tela estreita os números viram esta linha (os quadros ficam só na larga). */}
                <div className="small muted dk-deck-counters">{t('deck.counters', { c1: numbers.counter1000, c2: numbers.counter2000 })}</div>
              </div>

              <div className="dk-stat-grid dk-deck-stats">
                {DECK_CATEGORIES.map((cat) => (
                  <div key={cat} className="dk-stat">
                    <span>{t(CATEGORY_LABEL[cat])}</span>
                    <b>{numbers.byCategory[cat]}</b>
                  </div>
                ))}
                <div className="dk-stat">
                  <span>{t('decks.viewer.counter1000')}</span>
                  <b>{numbers.counter1000}</b>
                </div>
                <div className="dk-stat">
                  <span>{t('decks.viewer.counter2000')}</span>
                  <b>{numbers.counter2000}</b>
                </div>
              </div>
            </div>

            <div className="dk-deck-main">
              <div className="seg small dk-modes" role="group" aria-label={t('decks.builder.modeLabel')}>
                {(['grid', 'list', ...(narrow ? (['curve'] as const) : []), 'hand', 'tips', ...(draft.id ? (['versions', 'details'] as const) : [])] as const).map((m) => (
                  <button key={m} type="button" className={mode === m ? 'on' : ''} aria-pressed={mode === m} onClick={() => setMode(m)}>
                    <Icon name={m === 'list' ? 'list' : m === 'grid' ? 'grid' : m === 'curve' ? 'bars' : m === 'hand' ? 'flask' : m === 'tips' ? 'bulb' : m === 'details' ? 'chart' : 'history'} size={14} />{' '}
                    {t(`decks.builder.mode.${m}`)}
                  </button>
                ))}
              </div>

              {/* Só o conteúdo do modo rola; o topo, o resumo e as ações ficam à vista. */}
              <div className="dk-deck-body">
                {mode === 'grid' && (
                  <div className="dk-deck-groups">
                    {entries.length === 0 && deckEmpty}
                    {groups.map((g) => (
                      <section key={g.cat} className="dk-deck-group">
                        <h4>
                          {t(CATEGORY_LABEL[g.cat])} · {g.count}
                        </h4>
                        <div className="dk-deck-grid">
                          {g.entries.map((e) =>
                            e.card ? (
                              <div key={e.id} className={['dk-deck-cell', errorIds.has(e.id) || notAllBlue(e.id) ? 'bad' : ''].join(' ')}>
                                <StaticCard card={shown(e.card)} onHover={setHovered} onLongPress={setZoom} onContextMenu={() => remove(e.id)} />
                                <div className="dk-qty">
                                  <button type="button" onClick={() => remove(e.id)} aria-label={t('deck.removeOne')}>
                                    −
                                  </button>
                                  <b>{e.count}</b>
                                  <button type="button" onClick={() => e.card && add(e.card)} disabled={atMax(e.card, e.count)} aria-label={t('deck.addOne')}>
                                    +
                                  </button>
                                  {e.card.arts?.length ? (
                                    <button
                                      type="button"
                                      className={['dk-qty-art', draft.arts.has(e.id) ? 'on' : ''].join(' ')}
                                      onClick={() => e.card && openArtPicker(e.card)}
                                      title={t('deck.artChooseTitle')}
                                      aria-label={t('deck.artChooseTitle')}
                                    >
                                      <Icon name="palette" size={15} />
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            ) : null,
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                )}

                {mode === 'details' && draft.id && <DeckDetailsPanel deckId={draft.id} refreshKey={`${draft.id}:${dirty}`} byId={byId} />}

                {mode === 'versions' && draft.id && (
                  <DeckVersionsPanel
                    deckId={draft.id}
                    refreshKey={`${draft.id}:${dirty}`}
                    byId={byId}
                    dirty={dirty}
                    onRestore={(v) =>
                      edit(
                        (d) => {
                          const cards = new Map<string, number>();
                          for (const c of v.cards) cards.set(c.id, (cards.get(c.id) ?? 0) + c.count);
                          return { ...d, leader: v.leader, cards };
                        },
                        {
                          label: t('decks.versions.restored', { n: v.number }),
                        },
                      )
                    }
                  />
                )}

                {mode === 'hand' && <HandTestPanel cards={deckList.cards} byId={byId} shown={shown} onHover={setHovered} onLongPress={setZoom} />}

                {mode === 'tips' && (
                  <DeckSuggestionsPanel
                    leader={draft.leader || undefined}
                    cards={deckList.cards}
                    byId={byId}
                    shown={shown}
                    defaultFormat={legality.find((f) => f.id === 'standard')?.issues.length ? 'egb' : 'standard'}
                    onHover={setHovered}
                    onLongPress={setZoom}
                    onAdd={add}
                    onRemove={remove}
                    canAdd={(card, current) => !atMax(card, current)}
                  />
                )}

                {mode === 'curve' && (
                  <div className="dk-deck-curve-mode">
                    <CostCurve curve={numbers.curve} tall />
                    <div className="small">{t('decks.builder.types', { c: numbers.byCategory.character, e: numbers.byCategory.event, s: numbers.byCategory.stage })}</div>
                    <div className="small muted">{t('decks.counters', { c1: numbers.counter1000, c2: numbers.counter2000 })}</div>
                  </div>
                )}

                {mode === 'list' && (
                  <div
                    className="deck-entries"
                    {...entryPress.handlers}
                    onClickCapture={(e) => {
                      // O clique que o navegador manda depois do toque longo não mexe nas quantidades.
                      if (entryPress.consume()) {
                        e.stopPropagation();
                        e.preventDefault();
                      }
                    }}
                  >
                    {entries.length === 0 && deckEmpty}
                    {entries.map((e, i) => {
                      const prev = entries[i - 1]?.card?.category;
                      return (
                        <Fragment key={e.id}>
                          {e.card && e.card.category !== prev && (
                            <div className="entry-group">
                              {t(CATEGORY_LABEL[e.card.category])}
                              {e.card.category !== 'leader' && ` · ${numbers.byCategory[e.card.category]}`}
                            </div>
                          )}
                          <div
                            className={['entry', errorIds.has(e.id) || (yonko ? false : allBlue ? notAllBlue(e.id) : cardLegality(e.id, 'egb') === 'banned') ? 'bad' : ''].join(' ')}
                            data-card={e.id}
                            onMouseEnter={(ev) => e.card && setHovered(shown(e.card), ev.currentTarget)}
                            onMouseLeave={() => setHovered(null)}
                          >
                            <span className={`entry-cost c-${e.card?.colors[0] ?? 'red'}`}>{e.card?.cost ?? '?'}</span>
                            <span className="entry-name">
                              {e.card?.name ?? e.id}
                              <small>
                                {e.id}
                                {e.card && needsManual(e.card) ? ` · ${t('deck.entryManual')}` : ''}
                                {yonko ? '' : allBlue ? (notAllBlue(e.id) ? ` · ${t('deck.entryNotAllBlue')}` : '') : legalityNote(cardLegality(e.id, 'standard'), t)}
                              </small>
                            </span>
                            {e.card?.arts?.length ? (
                              <button
                                className={['art-btn', draft.arts.has(e.id) ? 'on' : ''].join(' ')}
                                onClick={() => e.card && openArtPicker(e.card)}
                                title={t('deck.artChooseTitle')}
                                aria-label={t('deck.artChooseTitle')}
                              >
                                <Icon name="palette" size={15} />
                              </button>
                            ) : null}
                            <button className="qty" onClick={() => remove(e.id)} aria-label={t('deck.removeOne')}>
                              −
                            </button>
                            <b className="entry-count">{e.count}</b>
                            <button className="qty" onClick={() => e.card && add(e.card)} disabled={atMax(e.card, e.count)} aria-label={t('deck.addOne')}>
                              +
                            </button>
                          </div>
                        </Fragment>
                      );
                    })}
                  </div>
                )}

                {formatProblems.length > 0 && (
                  <ul className="issues">
                    {formatProblems.map((m) => (
                      <li key={m} className="warning">
                        {m}
                      </li>
                    ))}
                  </ul>
                )}

                {report.issues.length > 0 && (
                  <ul className="issues">
                    {report.issues.map((i, k) => (
                      <li key={k} className={i.level}>
                        {tryT(i.code, i.params) ?? i.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Pé do painel: de um lado o que mexe no deck, do outro o que entra e sai dele (lista em texto e imagem). */}
          <div className="deck-actions">
            <div className="deck-actions-group">
              {draft.id && (
                <button className="btn small" onClick={duplicate}>
                  {t('deck.duplicate')}
                </button>
              )}
              {canDelete && (
                <button className="btn small danger" onClick={del}>
                  {t('deck.delete')}
                </button>
              )}
              <button
                className="btn small"
                onClick={toggleArts}
                disabled={artCards.length === 0 || renaming}
                title={artCards.length ? t('deck.artsApplyTitle', { n: artCards.length }) : t('deck.artsNone')}
              >
                <Icon name="palette" size={16} /> {allArts ? t('deck.artsRemove') : t('deck.artsApply')}
              </button>
            </div>
            <div className="deck-actions-group">
              <button className="btn small" onClick={() => setTextModal('import')}>
                {t('deck.importList')}
              </button>
              <button className="btn small" onClick={() => setTextModal('export')} disabled={!draft.leader && !entries.length}>
                {t('deck.exportList')}
              </button>
              <button className="btn small" onClick={() => setImageOpen(true)} disabled={!draft.leader} title={draft.leader ? t('deck.exportImageTitle') : t('deck.noLeader')}>
                <Icon name="camera" size={16} /> {t('deck.exportImage')}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {canHover && hovered && !textModal && !zoom && !artPicker && <CardHoverPreview card={hovered.card} anchor={hovered.anchor} />}
      {zoom && <StaticCardZoom card={zoom} onClose={closeZoom} />}
      {imageOpen && draft.leader && (
        <Suspense fallback={null}>
          <MatchDeck data={savedDeckData(deckList, byId, { images: showImages })} onClose={() => setImageOpen(false)} />
        </Suspense>
      )}
      {aaLocked && <AltArtLockedModal onClose={() => setAaLocked(false)} />}
      {artPicker && (
        <ArtPicker
          card={artPicker}
          current={findArt(artPicker, draft.arts.get(artPicker.id))?.id ?? null}
          onChoose={(artId) => {
            chooseArt(artPicker.id, artId);
            setArtPicker(null);
          }}
          onClose={() => setArtPicker(null)}
        />
      )}

      {textModal && (
        <TextModal
          mode={textModal}
          initial={textModal === 'export' ? formatDeckList(deckList) : ''}
          onClose={() => setTextModal(null)}
          preview={previewList}
          onImport={(text) => {
            const parsed = parseDeckList(text, byId);
            const total = parsed.cards.reduce((s, c) => s + c.count, 0);
            const skipped = parsed.errorDetails.length;
            if (!parsed.leader && !total) return;
            edit((d) => ({
              ...d,
              leader: parsed.leader ?? d.leader,
              cards: new Map(parsed.cards.map((c) => [c.id, c.count])),
            }));
            if (total > DECK_SIZE) setYonko(true);
            setNotice(skipped ? t('deck.importedSkipped', { n: total, skipped }) : t('deck.imported', { n: total }));
          }}
        />
      )}

      {toast && (
        <div className={['dk-toast', toast.plain ? 'plain' : ''].join(' ')} role="status" key={toast.key}>
          <span>{toast.text}</span>
          {!toast.plain && past.length > 0 && (
            <button type="button" onClick={undo}>
              {t('decks.builder.undo')}
            </button>
          )}
        </div>
      )}

      {narrow && (
        <nav className="dk-builder-tabs" aria-label={t('decks.builder.sections')}>
          <button type="button" className={mobileTab === 'catalog' ? 'on' : ''} aria-current={mobileTab === 'catalog' ? 'page' : undefined} onClick={() => switchTab('catalog')}>
            <Icon name="grid" size={18} />
            {t('decks.builder.tabCatalog')}
          </button>
          <button type="button" className={mobileTab === 'deck' ? 'on' : ''} aria-current={mobileTab === 'deck' ? 'page' : undefined} onClick={() => switchTab('deck')}>
            <Icon name="cards" size={18} />
            {t('decks.builder.tabDeck')}
            {/* A contagem troca de `key` a cada carta que entra ou sai: é o que refaz o pulso (ver styles.css). */}
            <b key={totalTick} className={[report.total === target ? 'ok' : report.total > target ? 'over' : '', totalTick ? 'bump' : ''].join(' ')}>
              {report.total}/{target}
            </b>
          </button>
        </nav>
      )}

      {viewing === 'draft' && (
        <DeckViewer
          data={{ deck: deckList, cards: [draft.leader, ...draft.cards.keys()].map((id) => byId.get(id)).filter((c): c is ApiCard => Boolean(c)) }}
          onClose={() => setViewing(null)}
        />
      )}
      {viewing && viewing !== 'draft' && viewerOf(viewing)}
    </div>
  );
}

/** Quem rola a tela do construtor na tela estreita: o ancestral com rolagem própria ou, sem um, a página. */
function pageScroller(from: HTMLElement | null): Element {
  for (let el = from?.parentElement; el; el = el.parentElement) {
    const overflow = getComputedStyle(el).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight) return el;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** Nota na linha do deck atual para carta rotacionada ou banida (no Standard). */
function legalityNote(legality: ReturnType<typeof cardLegality>, t: Translate): string {
  return legality === 'rotated' ? ` · ${t('deck.entryRotated')}` : legality === 'banned' ? ` · ${t('deck.entryBanned')}` : '';
}

/** Selo no catálogo para cartas banidas ou rotacionadas (bloco ①). */
export function LegalityBadge({ id }: { id: string }) {
  const t = useT();
  const legality = cardLegality(id, 'standard');
  if (legality === 'legal') return null;
  return legality === 'banned' ? (
    <span className="legality-badge banned" title={t('deck.bannedTitle')}>
      🚫
    </span>
  ) : (
    <span className="legality-badge rotated" title={t('deck.rotatedTitle')}>
      ①
    </span>
  );
}

/** Convite para quem tenta usar uma arte alternativa (AA) sem o plano Grumete ou acima. */
function AltArtLockedModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { config } = useAuth();
  const [support, setSupport] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (support) return <SupportModal onClose={onClose} />;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-label={t('support.aaLockedTitle')} onClick={(e) => e.stopPropagation()}>
        <h3>{t('support.aaLockedTitle')}</h3>
        <p>{t('support.aaLockedBody')}</p>
        <div className="btn-row">
          {config?.support && (
            <button className="btn primary" onClick={() => setSupport(true)}>
              {t('support.aaLockedCta')}
            </button>
          )}
          <button className="btn" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Escolha da arte de uma carta: a normal e as alternativas, com a versão de cada uma. */
function ArtPicker({
  card,
  current,
  onChoose,
  onClose,
}: {
  card: CardData;
  current: string | null;
  onChoose: (artId: string | null) => void;
  onClose: () => void;
}) {
  const t = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const options = [
    { id: null, imageUrl: card.imageUrl, label: t('deck.artOriginal') },
    ...(card.arts ?? []).map((a) => ({ id: a.id as string | null, imageUrl: a.imageUrl, label: a.label ?? t('deck.artAlternate') })),
  ];
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card art-picker" role="dialog" aria-label={t('deck.artPickerTitle', { name: card.name })} onClick={(e) => e.stopPropagation()}>
        <h3>{t('deck.artPickerTitle', { name: card.name })}</h3>
        <p className="muted small">{t('deck.artPickerHint')}</p>
        <div className="art-options">
          {options.map((o) => (
            <ArtOption key={o.id ?? ''} name={card.name} imageUrl={o.imageUrl} label={o.label} selected={o.id === current} onClick={() => onChoose(o.id)} />
          ))}
        </div>
        <div className="btn-row center">
          <button className="btn" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Uma arte no seletor; some se a imagem não carrega (promo sem imagem na fonte). */
function ArtOption({ name, imageUrl, label, selected, onClick }: { name: string; imageUrl?: string; label: string; selected: boolean; onClick: () => void }) {
  const [failed, setFailed] = useState(false);
  if (failed || !imageUrl) return null;
  return (
    <button className={['art-option', selected ? 'selected' : ''].join(' ')} onClick={onClick} aria-pressed={selected} title={label}>
      <img src={imageUrl} alt={name} loading="lazy" referrerPolicy="no-referrer" draggable={false} onError={() => setFailed(true)} />
      <span>{label}</span>
    </button>
  );
}

interface ListPreview {
  leader: CardData | null;
  total: number;
  errors: string[];
}

const LIST_PLACEHOLDER = '1xOP01-001\n4xOP01-016\n4 OP01-013 Sanji\n4 OP14-013_v1 Monkey.D.Luffy\n…';

/** Importar (colar uma lista, com prévia ao vivo do que será lido) ou exportar (copiar) a lista em texto. */
function TextModal({
  mode,
  initial,
  onClose,
  preview,
  onImport,
}: {
  mode: 'import' | 'export';
  initial: string;
  onClose: () => void;
  preview: (text: string) => ListPreview;
  onImport: (text: string) => void;
}) {
  const t = useT();
  const [text, setText] = useState(initial);
  const [copied, setCopied] = useState(false);
  const importing = mode === 'import';
  const result = useMemo(() => (importing && text.trim() ? preview(text) : null), [importing, text, preview]);
  const canImport = !!result && (!!result.leader || result.total > 0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const paste = () => {
    navigator.clipboard
      ?.readText()
      .then((clip) => clip && setText(clip))
      .catch(() => undefined);
  };
  const title = importing ? t('deck.importList') : t('deck.exportList');
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={['modal-card', 'text-modal', importing ? 'importing' : ''].join(' ')} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p className="muted small">{importing ? t('deck.importHint') : t('deck.exportHint')}</p>
        <div className="text-modal-body">
          <div className="text-modal-input">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              readOnly={!importing}
              placeholder={importing ? LIST_PLACEHOLDER : undefined}
              spellCheck={false}
              autoFocus={importing}
              onFocus={importing ? undefined : (e) => e.currentTarget.select()}
              aria-label={title}
            />
            <p className="muted small">
              {fillSlots(t('deck.listFormatHint'), { example: <code>4xOP01-016</code>, leaderExample: <code>1xST01-001</code> })}
            </p>
          </div>
          {importing && (
            <aside className="text-modal-preview" aria-live="polite">
              <h4>{t('deck.importPreview')}</h4>
              {!result ? (
                <p className="muted small">{t('deck.previewEmpty')}</p>
              ) : (
                <>
                  <dl>
                    <dt>{t('deck.leader')}</dt>
                    <dd className={result.leader ? '' : 'missing'}>{result.leader ? `${result.leader.name} · ${result.leader.id}` : t('deck.previewNoLeader')}</dd>
                    <dt>{t('deck.previewCards')}</dt>
                    <dd className={result.total === DECK_SIZE ? 'ok' : 'missing'}>
                      <b>{result.total}</b>/{DECK_SIZE}
                    </dd>
                  </dl>
                  {result.errors.length > 0 && (
                    <>
                      <p className="small text-modal-skipped">{t('deck.previewSkipped', { n: result.errors.length })}</p>
                      <ul className="issues">
                        {result.errors.map((p, i) => (
                          <li key={i} className="warning">
                            {p}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </>
              )}
            </aside>
          )}
        </div>
        <div className="btn-row">
          {importing ? (
            <>
              <button
                className="btn primary"
                disabled={!canImport}
                onClick={() => {
                  onImport(text);
                  onClose();
                }}
              >
                {canImport ? t('deck.importCount', { n: result.total }) : t('deck.import')}
              </button>
              {typeof navigator.clipboard?.readText === 'function' && (
                <button className="btn" onClick={paste}>
                  {t('deck.paste')}
                </button>
              )}
            </>
          ) : (
            <button
              className="btn primary"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(text)
                  .then(() => setCopied(true))
                  .catch(() => setCopied(false));
              }}
            >
              {copied ? t('deck.copied') : t('deck.copy')}
            </button>
          )}
          <button className="btn" onClick={onClose}>
            {importing ? t('common.cancel') : t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Aviso de quem veio de uma inscrição de torneio: para que é o deck, se o último salvo já vale nele e o
 * caminho de volta (a página do torneio, com o deck já escolhido, para confirmar a inscrição).
 */
function TourGoal({
  tour,
  check,
  onBack,
}: {
  tour: PendingTour;
  check: { ok: true; name: string } | { ok: false; why: string | null } | null;
  onBack: () => void;
}) {
  const t = useT();
  const format = modeLabel({ format: tour.format, spoilers: tour.spoilers !== 'none', spoilerSet: tour.spoilerSet });
  return (
    <div className={['tour-goal', check?.ok ? 'ok' : ''].join(' ')} role="status">
      <span className="tour-goal-icon" aria-hidden="true">
        <Icon name={check?.ok ? 'check' : 'crown'} size={18} />
      </span>
      <div className="tour-goal-text">
        <strong>{t('tour.goal.title', { name: tour.name })}</strong>
        <span>
          {check?.ok
            ? t('tour.goal.ready', { deck: check.name })
            : check
              ? t('tour.goal.notYet', { format, why: check.why ?? '' })
              : t('tour.goal.hint', { format })}
        </span>
      </div>
      <button type="button" className={['btn', 'small', check?.ok ? 'primary' : ''].join(' ')} onClick={onBack}>
        {t(check?.ok ? 'tour.goal.confirm' : 'tour.goal.back')}
      </button>
    </div>
  );
}
