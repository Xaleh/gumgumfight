// O guia visual de um deck do meta (docs/plano-secao-sala-do-tempo.md), em formato de artigo: o cabeçalho com a carta
// do Líder, a "versão curta", o índice ("nesta página"), a abertura, a lista com as cartas (curva e Counter), os
// capítulos do guia numa coluna de leitura e, recolhidos no fim, os números da amostra e a revisão. As cartas citadas
// no texto mostram a carta ao passar o mouse (`CardMentions.tsx`).

import type { CardData, DeckProfile } from '@gumgum/engine';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { api, type GuideLeader, type MetaDeckInfo } from '../api';
import { type MessageKey, useT } from '../i18n';
import { CardMentionProvider, useGuidePeek } from './CardMentions';
import { StaticCard } from './CardView';
import { CostCurve } from './DeckTile';
import { GuideMatchups, parseMatchups, VERDICT_KEY, verdictOf } from './GuideMatchups';
import { Icon, type IconName } from './Icons';
import { LeaderArt } from './LeaderArt';
import { type GuideSection, Markdown, splitGuide } from './Markdown';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export interface GuideNumbers {
  /** Cartas por custo (0 a 10; a última casa soma 10 ou mais). */
  curve: number[];
  /** Cópias com Counter +2000, +1000, Personagens sem Counter, Eventos e Locais. */
  counter: { big: number; small: number; none: number; events: number; stages: number };
  total: number;
}

/** Os números da lista: a curva de custo e a composição de Counter. Carta desconhecida conta só no total. */
export function guideNumbers(list: Array<{ id: string; count: number }>, byId: ReadonlyMap<string, Pick<CardData, 'category' | 'cost' | 'counter'>>): GuideNumbers {
  const curve = Array.from({ length: 11 }, () => 0);
  const counter = { big: 0, small: 0, none: 0, events: 0, stages: 0 };
  let total = 0;
  for (const { id, count } of list) {
    total += count;
    const c = byId.get(id);
    if (!c) continue;
    curve[Math.min(10, Math.max(0, c.cost ?? 0))] += count;
    if (c.category === 'event') counter.events += count;
    else if (c.category === 'stage') counter.stages += count;
    else if ((c.counter ?? 0) >= 2000) counter.big += count;
    else if ((c.counter ?? 0) > 0) counter.small += count;
    else counter.none += count;
  }
  return { curve, counter, total };
}

/** O ícone de um capítulo, pelo assunto do título. */
export function sectionIcon(title: string): IconName {
  const s = title.toLowerCase();
  const has = (...words: string[]) => words.some((w) => s.includes(w));
  if (has('versão curta', 'short version')) return 'bulb';
  if (has('números', 'numbers')) return 'bars';
  if (has('lista', 'list')) return 'deck';
  if (has('plano', 'plan')) return 'flag';
  if (has('começa', 'começo', 'first', 'early')) return 'play';
  if (has('mulligan')) return 'refresh';
  if (has('curva', 'curve')) return 'bars';
  if (has('matchup', 'confronto')) return 'chart';
  if (has('counter', 'bloqueio', 'block')) return 'shield';
  if (has('ataque', 'attack')) return 'swords';
  if (has('trigger')) return 'bulb';
  if (has('descarte', 'discard')) return 'trash';
  if (has('líder', 'lider', 'leader', 'habilidade')) return 'crown';
  if (has('revis', 'review')) return 'check';
  return 'book';
}

const plainText = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export interface GuideLayout {
  /** As citações da abertura (de onde saiu a amostra, quem revisou): o "sobre este guia", no pé. */
  note: string;
  /** O resto da abertura: o parágrafo que apresenta o deck. */
  lead: string;
  /** O capítulo "Versão curta" (o guia em quatro ou cinco frases), no alto. */
  short: GuideSection | null;
  /** O capítulo da lista de referência: as notas dele ficam com as cartas da lista. */
  list: (GuideSection & { i: number }) | null;
  /** Os capítulos de leitura, na ordem do guia. */
  chapters: Array<GuideSection & { i: number }>;
  /** Os capítulos de consulta, recolhidos no fim: os números da amostra e a revisão. */
  folded: Array<GuideSection & { i: number }>;
}

/** O guia nas partes da página: o que vai para o alto, o que é leitura e o que fica recolhido no fim. */
export function guideLayout(parts: ReturnType<typeof splitGuide>): GuideLayout {
  const note: string[] = [];
  const lead: string[] = [];
  for (const line of parts.intro.split('\n')) (line.trimStart().startsWith('>') ? note : lead).push(line.trimStart().replace(/^>\s?/, ''));
  const out: GuideLayout = { note: note.join('\n').trim(), lead: lead.join('\n').trim(), short: null, list: null, chapters: [], folded: [] };
  parts.sections.forEach((s, i) => {
    const title = plainText(s.title);
    if (!out.short && /^(versao curta|a versao curta|the short version|short version)\b/.test(title)) out.short = s;
    else if (!out.list && !out.chapters.length && /\b(lista|decklist|list)\b/.test(title)) out.list = { ...s, i };
    else if (/^(os numeros|numeros d|revisao|the numbers|review)\b/.test(title)) out.folded.push({ ...s, i });
    else out.chapters.push({ ...s, i });
  });
  return out;
}

/** Minutos de leitura (200 palavras por minuto, no mínimo 1): a abertura, a versão curta e os capítulos de leitura. */
export function readMinutes(layout: GuideLayout): number {
  const text = [layout.lead, layout.short?.body ?? '', layout.list?.body ?? '', ...layout.chapters.map((c) => c.body)].join(' ');
  return Math.max(1, Math.round((text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) / 200));
}

const CATEGORIES: Array<[CardData['category'], MessageKey]> = [
  ['character', 'deck.cat.character'],
  ['event', 'deck.cat.event'],
  ['stage', 'deck.cat.stage'],
];

const COUNTER_PARTS: Array<[keyof GuideNumbers['counter'], MessageKey]> = [
  ['big', 'timeroom.guide.counterBig'],
  ['small', 'timeroom.guide.counterSmall'],
  ['none', 'timeroom.guide.counterNone'],
  ['events', 'timeroom.guide.counterEvents'],
  ['stages', 'timeroom.guide.counterStages'],
];

interface Loaded {
  info: MetaDeckInfo;
  guide: string | null;
  profile: DeckProfile | null;
  leaders: Record<string, GuideLeader>;
  list: Array<{ id: string; count: number }>;
  leader: CardData | null;
  byId: Map<string, CardData>;
  /** As cartas que o texto pode citar: as da lista e as que o guia cita pelo número. */
  known: CardData[];
}

export function TimeRoomGuide({ deckId, onBack, onTrain }: { deckId: string; onBack: () => void; /** Treinar contra este deck. */ onTrain?: (deckId: string) => void }) {
  const t = useT();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stop = false;
    setData(null);
    setError(null);
    Promise.all([api.bot.profile(deckId), api.deck(deckId)])
      .then(([p, d]) => {
        if (stop) return;
        const byId = new Map<string, CardData>(d.cards.map((c) => [c.id, c]));
        const { guide, profile, leaders, cards, ...info } = p;
        const known = [...d.cards, ...(cards ?? []).filter((c) => !byId.has(c.id))];
        setData({ info, guide, profile, leaders: leaders ?? {}, list: d.deck.cards, leader: byId.get(d.deck.leader) ?? null, byId, known });
      })
      .catch((e) => !stop && setError(errorText(e)));
    return () => {
      stop = true;
    };
  }, [deckId]);

  const numbers = useMemo(() => (data ? guideNumbers(data.list, data.byId) : null), [data]);
  const parts = useMemo(() => (data?.guide ? splitGuide(data.guide) : null), [data]);
  const layout = useMemo(() => (parts ? guideLayout(parts) : null), [parts]);
  const listIds = useMemo(() => data?.list.map((e) => e.id) ?? [], [data]);
  // O capítulo de matchups com a tabela de confrontos vira cartões; com ele, o bloco das notas do perfil sai (repetiria).
  const matchupChapters = useMemo(() => {
    const out = new Map<number, NonNullable<ReturnType<typeof parseMatchups>>>();
    parts?.sections.forEach((s, i) => {
      const parsed = sectionIcon(s.title) === 'chart' ? parseMatchups(s.body, data?.leader?.id ?? data?.info.leader ?? null) : null;
      if (parsed) out.set(i, parsed);
    });
    return out;
  }, [parts, data]);
  const groups = useMemo(() => {
    if (!data) return [];
    const entries = data.list.flatMap((e) => {
      const card = data.byId.get(e.id);
      return card ? [{ card, count: e.count }] : [];
    });
    return CATEGORIES.map(([cat, label]) => ({
      label,
      entries: entries.filter((e) => e.card.category === cat).sort((a, b) => (a.card.cost ?? 0) - (b.card.cost ?? 0) || a.card.name.localeCompare(b.card.name)),
    })).filter((g) => g.entries.length);
  }, [data]);

  if (error) {
    return (
      <section className="tr-panel">
        <BackButton onBack={onBack} />
        <div className="error">{error}</div>
      </section>
    );
  }
  if (!data || !numbers) {
    return (
      <section className="tr-panel">
        <BackButton onBack={onBack} />
        <p className="muted">{t('common.loading')}</p>
      </section>
    );
  }
  const { info, profile, leader } = data;
  const matchups = matchupChapters.size ? [] : Object.entries(profile?.matchups ?? {}).filter(([, m]) => m.note);
  const counterTotal = Math.max(1, numbers.total);
  const keep = profile?.mulligan?.keep ?? [];
  const plan = profile?.plan ?? [];
  const listTitle = t('timeroom.guide.list', { n: numbers.total });
  const toc: Array<{ href: string; title: string }> = [
    { href: '#tr-sec-list', title: listTitle },
    ...(matchups.length ? [{ href: '#tr-sec-matchups', title: t('timeroom.guide.matchups') }] : []),
    ...[...(layout?.chapters ?? []), ...(layout?.folded ?? [])].map((c) => ({ href: `#tr-sec-${c.i}`, title: c.title })),
  ];
  const chapterBody = (c: GuideSection & { i: number }) =>
    matchupChapters.has(c.i) ? <GuideMatchups parsed={matchupChapters.get(c.i)!} leaders={data.leaders} /> : <Markdown text={c.body} shift={3} />;
  return (
    <article className="tr-guide tr-article">
      <BackButton onBack={onBack} />
      <CardMentionProvider cards={data.known} ownLeader={leader?.id ?? info.leader} listIds={listIds}>
        <header className="tr-guide-hero">
          <div className="tr-guide-leader">{leader ? <GuideCard card={leader} /> : <LeaderArt name={info.name} />}</div>
          <div className="tr-guide-head">
            <span className="tr-kicker-row">
              <span className="tr-kicker tr-kicker-pill">{t('timeroom.guide.kicker')}</span>
              {layout && <span className="tr-kicker tr-kicker-plain">{t('timeroom.guide.readTime', { n: readMinutes(layout) })}</span>}
            </span>
            <h2>{info.name}</h2>
            {(info.summary ?? profile?.summary) && <p className="tr-guide-summary">{info.summary ?? profile?.summary}</p>}
            <div className="tr-chips">
              {info.archetype && <span className="tr-chip strong">{t(`teambot.archetype.${info.archetype}` as MessageKey)}</span>}
              <span className="tr-chip">{info.leader}</span>
              {profile?.goFirst !== undefined && <span className="tr-chip">{t(profile.goFirst ? 'timeroom.guide.goFirst' : 'timeroom.guide.goSecond')}</span>}
            </div>
            {onTrain && (
              <button className="btn primary tr-guide-train" onClick={() => onTrain(info.id)}>
                <Icon name="swords" size={18} />
                {t('timeroom.guide.train')}
              </button>
            )}
          </div>
        </header>

        <div className="tr-sheet">
          {layout?.short || keep.length || plan.length ? (
            <section className="tr-short">
              <h3>{t(layout?.short ? 'timeroom.guide.short' : 'timeroom.guide.quick')}</h3>
              {layout?.short && <Markdown text={layout.short.body} shift={3} />}
              {keep.length > 0 && (
                <div className="tr-quick">
                  <b>{t('timeroom.guide.keep')}</b>
                  <div className="tr-quick-cards">
                    {keep.map((id) => {
                      const card = data.byId.get(id);
                      return card ? (
                        <div key={id} className="tr-mini-card">
                          <GuideCard card={card} />
                        </div>
                      ) : (
                        <span key={id} className="tr-chip">
                          {id}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* O plano por DON!! do perfil: só sem a versão curta (o guia no formato novo traz o plano de turnos). */}
              {!layout?.short && plan.length > 0 && (
                <ol className="tr-plan">
                  {plan.map((step, i) => (
                    <li key={i}>
                      <span className="tr-plan-don">{t('timeroom.guide.don', { n: step.don })}</span>
                      <span className="tr-plan-play">
                        <b>
                          {step.play.map((id, j) => (
                            <span key={id}>
                              {j > 0 && ' / '}
                              <PlanCard card={data.byId.get(id)} id={id} />
                            </span>
                          ))}
                        </b>
                        {step.note && <span className="muted small">{step.note}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ) : null}

          {toc.length > 1 && (
            <nav className="tr-toc" aria-label={t('timeroom.guide.index')}>
              <h3>{t('timeroom.guide.toc')}</h3>
              <ul>
                {toc.map((item) => (
                  <li key={item.href}>
                    <a href={item.href}>{item.title}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {layout?.lead && (
            <div className="tr-lead">
              <Markdown text={layout.lead} shift={3} />
            </div>
          )}

          <section id="tr-sec-list" className="tr-sec">
            <h3>{listTitle}</h3>
            <div className="tr-figure">
              <div className="tr-guide-curve">
                <b className="small">{t('timeroom.guide.curve')}</b>
                <CostCurve curve={numbers.curve} tall />
              </div>
              <div className="tr-guide-counter">
                <b className="small">{t('timeroom.guide.counter')}</b>
                <div className="tr-counter-bar" role="img" aria-label={t('timeroom.guide.counter')}>
                  {COUNTER_PARTS.map(([k]) => (numbers.counter[k] ? <span key={k} className={`tr-counter-part ${k}`} style={{ flexGrow: numbers.counter[k] / counterTotal }} /> : null))}
                </div>
                <ul className="tr-counter-legend">
                  {COUNTER_PARTS.map(([k, label]) =>
                    numbers.counter[k] ? (
                      <li key={k}>
                        <span className={`tr-counter-dot ${k}`} />
                        {t(label)} <b>{numbers.counter[k]}</b>
                      </li>
                    ) : null,
                  )}
                </ul>
              </div>
            </div>
            {groups.map((g) => (
              <div key={g.label} className="tr-guide-group">
                <h4>
                  {t(g.label)} <span className="muted">{g.entries.reduce((n, e) => n + e.count, 0)}</span>
                </h4>
                <div className="tr-guide-cards">
                  {g.entries.map((e) => (
                    <div key={e.card.id} className="tr-guide-card">
                      <GuideCard card={e.card} badge={<span className="copies">{e.count}×</span>} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {layout?.list && (
              <div className="tr-list-notes">
                <Markdown text={layout.list.body} shift={3} tableSummary={t('timeroom.guide.listTable')} />
              </div>
            )}
          </section>

          {matchups.length > 0 && (
            <section id="tr-sec-matchups" className="tr-sec">
              <h3>{t('timeroom.guide.matchups')}</h3>
              <div className="tr-matchups">
                {matchups.map(([id, m]) => {
                  const opp = data.leaders[id];
                  // A nota do perfil começa pela leitura ("Xebec, desfavorável (38%): ...").
                  const verdict = verdictOf((m.note ?? '').split(':')[0], null);
                  return (
                    <div key={id} className={`tr-matchup v-${verdict ?? 'none'}`}>
                      <LeaderArt name={opp?.name ?? id} image={opp?.imageUrl} colors={opp?.colors} size="small" />
                      <div>
                        <b>{opp?.name ?? id}</b> {opp && <span className="muted small">{id}</span>}
                        {verdict && <span className="tr-mu-chip">{t(VERDICT_KEY[verdict])}</span>}
                        <p>{m.note}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {layout ? (
            <>
              {layout.chapters.map((c) => (
                <section key={c.i} id={`tr-sec-${c.i}`} className="tr-sec">
                  <h3>{c.title}</h3>
                  {chapterBody(c)}
                </section>
              ))}
              {layout.folded.map((c) => (
                <details key={c.i} id={`tr-sec-${c.i}`} className="tr-fold">
                  <summary>
                    <Icon name={sectionIcon(c.title)} size={18} />
                    <h3>{c.title}</h3>
                  </summary>
                  {chapterBody(c)}
                </details>
              ))}
              {layout.note && (
                <footer className="tr-about">
                  <b>{t('timeroom.guide.about')}</b>
                  <Markdown text={layout.note} shift={3} />
                </footer>
              )}
            </>
          ) : (
            <p className="muted">{t('teambot.noGuide')}</p>
          )}
        </div>
      </CardMentionProvider>
    </article>
  );
}

/** Uma carta do guia: com o mouse em cima, a carta ampliada ao lado; o clique abre o zoom. */
function GuideCard({ card, badge }: { card: CardData; badge?: ReactNode }) {
  const { hover, zoom } = useGuidePeek();
  return <StaticCard card={card} badge={badge} onClick={() => zoom(card)} onHover={(c, anchor) => hover(c, anchor)} />;
}

/** Uma carta do plano por DON!! do perfil: o nome, que mostra a carta. */
function PlanCard({ card, id }: { card: CardData | undefined; id: string }) {
  const { hover, zoom } = useGuidePeek();
  if (!card) return <>{id}</>;
  return (
    <span
      className="card-mention"
      role="button"
      tabIndex={0}
      data-card={card.id}
      onMouseEnter={(e) => hover(card, e.currentTarget, 'below')}
      onMouseLeave={() => hover(null)}
      onFocus={(e) => hover(card, e.currentTarget, 'below')}
      onBlur={() => hover(null)}
      onClick={() => zoom(card)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        zoom(card);
      }}
    >
      {card.name}
    </span>
  );
}

export function BackButton({ onBack }: { onBack: () => void }) {
  const t = useT();
  return (
    <button className="btn small tr-back" onClick={onBack}>
      {t('timeroom.back')}
    </button>
  );
}

/** O título de uma área da seção, com a explicação e, à direita, o botão dela. */
export function PanelHead({ icon, title, help, children }: { icon: IconName; title: string; help?: string; children?: ReactNode }) {
  return (
    <div className="tr-panel-head">
      <div>
        <h2>
          <Icon name={icon} size={20} /> {title}
        </h2>
        {help && <p className="muted small">{help}</p>}
      </div>
      {children}
    </div>
  );
}
