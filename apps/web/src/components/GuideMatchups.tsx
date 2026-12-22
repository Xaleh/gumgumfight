// Os confrontos de um guia do meta, em cartões (docs/plano-secao-sala-do-tempo.md): a tabela "Confronto | Vitórias |
// Leitura" do capítulo de matchups vira um cartão por Líder (a arte, a porcentagem e a cor do resultado, do verde do
// favorável ao vermelho do desfavorável), e a lista "Como jogar cada um" vira um trilho de cartões lado a lado, um por
// Líder, com rolagem na horizontal: o cartão escolhido abre embaixo o banner nas cores do Líder e o texto de como
// jogar contra ele. O texto do guia não muda: o que não for a tabela nem essa lista aparece como markdown.

import { type CSSProperties, type ReactNode, useContext, useId, useRef, useState } from 'react';
import type { GuideLeader } from '../api';
import { type MessageKey, useLocale, useT } from '../i18n';
import { useSettings } from '../settings';
import { LeaderArt } from './LeaderArt';
import { type Block, type ListItem, Markdown, MentionContext, inline, parseBlocks } from './Markdown';

/** O lado do confronto: favorável, levemente favorável, equilibrado, levemente desfavorável, desfavorável. */
export type Verdict = 'good' | 'goodSoft' | 'even' | 'badSoft' | 'bad';

export interface MatchupRow {
  /** O nome como o guia escreve, sem o número da carta. */
  name: string;
  /** O número do Líder adversário (no espelho, o do próprio deck); null se o guia não diz. */
  id: string | null;
  mirror: boolean;
  /** Vitórias do deck no confronto (0 a 100) e os jogos da amostra. */
  pct: number | null;
  games: number | null;
  verdict: Verdict;
}

export interface MatchupHowTo {
  /** O nome do item, sem a leitura entre parênteses ("Xebec", "Law vermelho"). */
  name: string;
  text: string;
  /** As linhas da tabela de que o item fala (às vezes dois Líderes num item). */
  rows: MatchupRow[];
  verdict: Verdict | null;
  /** Interpretação do rascunho, ainda não conferida na revisão. */
  reading: boolean;
  /** As linhas fixas do plano do confronto ("Ele quer", "Começo"...), na ordem do guia; vazio no formato antigo. */
  plan: Array<{ label: PlanLabel; text: string }>;
}

/**
 * As linhas fixas de cada confronto em "Como jogar cada um" (`data/decks/meta/README.md`): subitens que começam pelo
 * rótulo em negrito (`- **Começo:** corrida. ...`). "Começo", "Meio" e "Fim" abrem com um dos `PLAN_WORDS`, e
 * "Atacar" com um dos `ATTACK_WORDS`: é o que a rotina passa para o campo `plan` do perfil do bot.
 */
export const PLAN_LABELS = ['Ele quer', 'Começo', 'Meio', 'Fim', 'Atacar', 'Guardar', 'Trocar de plano'] as const;
export type PlanLabel = (typeof PLAN_LABELS)[number];
/** As palavras do plano de cada fase, com o valor do perfil (`GamePlan` do motor). */
export const PLAN_WORDS = {
  corrida: 'race',
  'controle de campo': 'control',
  'secar a mão': 'starve',
  segurar: 'stall',
  'jogo longo': 'long',
  midrange: 'midrange',
} as const;
export const ATTACK_WORDS = { vida: 'life', personagens: 'board', 'os dois': 'both' } as const;
const PLAN_LINE = new RegExp(`^\\*\\*(${PLAN_LABELS.join('|')}):\\*\\*\\s*(.*)$`, 's');

/** A palavra do plano (ou do alvo do ataque) no começo de uma linha fixa, ou null se ela não abre com uma. */
export function planWord<T extends Record<string, string>>(text: string, words: T): T[keyof T] | null {
  const s = text.trim().toLowerCase();
  const hit = Object.keys(words)
    .sort((a, b) => b.length - a.length)
    .find((w) => s.startsWith(w) && !/[\p{L}]/u.test(s.charAt(w.length)));
  return hit ? (words[hit] as T[keyof T]) : null;
}

export interface ParsedMatchups {
  rows: MatchupRow[];
  howTo: MatchupHowTo[];
  /** Os blocos do capítulo na ordem, com a tabela e a lista "como jogar" marcadas. */
  blocks: Array<Block | { kind: 'matchups' } | { kind: 'howTo' }>;
}

const CARD_ID = /\b([A-Z]{1,4}\d{2}-\d{3})\b/;
const MIRROR = /\b(espelho|mirror)\b/i;

/** O lado pelo texto da leitura ("levemente favorável") ou, sem texto, pela porcentagem. */
export function verdictOf(text: string, pct: number | null): Verdict | null {
  const s = text.toLowerCase();
  const slight = /levemente|slightly/.test(s);
  if (/desfavor|unfavor/.test(s)) return slight ? 'badSoft' : 'bad';
  if (/favor/.test(s)) return slight ? 'goodSoft' : 'good';
  if (/equilibr|\beven\b|espelho|mirror/.test(s)) return 'even';
  if (pct === null) return null;
  if (pct >= 57) return 'good';
  if (pct >= 53) return 'goodSoft';
  if (pct > 47) return 'even';
  if (pct > 43) return 'badSoft';
  return 'bad';
}

const number = (s: string) => Number(s.replace(/[.,\s](?=\d{3}\b)/g, '').replace(',', '.'));

/** Uma linha da tabela de confrontos, ou null se ela não tem a porcentagem. */
function parseRow(cells: string[], ownLeader: string | null): MatchupRow | null {
  const [label = '', wins = '', reading = ''] = cells.map((c) => c.replace(/\*\*/g, '').trim());
  const pctMatch = /(\d+(?:[.,]\d+)?)\s*%/.exec(wins);
  if (!pctMatch) return null;
  const pct = number(pctMatch[1]);
  const gamesMatch = /\(([\d.,\s]+)\)/.exec(wins);
  const id = CARD_ID.exec(label)?.[1] ?? null;
  const mirror = !id && MIRROR.test(label);
  return {
    name: label.replace(CARD_ID, '').replace(/\s{2,}/g, ' ').trim(),
    id: id ?? (mirror ? ownLeader : null),
    mirror,
    pct,
    games: gamesMatch ? number(gamesMatch[1]) : null,
    verdict: verdictOf(reading, pct) ?? 'even',
  };
}

const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[\s.&,/()]+/)
    .filter((w) => w.length >= 3);

/** As linhas da tabela de que um item da lista fala: pelo número da carta, pelo "espelho" ou pela palavra do nome que só um Líder tem. */
function rowsFor(label: string, rows: MatchupRow[]): MatchupRow[] {
  const ids = [...label.matchAll(new RegExp(CARD_ID, 'g'))].map((m) => m[1]);
  if (ids.length) return rows.filter((r) => !r.mirror && r.id && ids.includes(r.id));
  if (MIRROR.test(label)) return rows.filter((r) => r.mirror);
  const count = new Map<string, number>();
  for (const r of rows) for (const w of new Set(words(r.name))) count.set(w, (count.get(w) ?? 0) + 1);
  const said = new Set(words(label));
  return rows.filter((r) => !r.mirror && words(r.name).some((w) => count.get(w) === 1 && said.has(w)));
}

const READING = /^\s*\*\*\((leitura|reading)[^)]*\)\*\*\s*:?\s*/i;

function parseHowTo(item: ListItem, rows: MatchupRow[]): MatchupHowTo | null {
  const m = /^\*\*(.+?)\*\*\s*(.*)$/.exec(item.text.trim());
  if (!m) return null;
  let rest = m[2];
  let reading = false;
  if (READING.test(rest)) {
    reading = true;
    rest = rest.replace(READING, '');
  }
  rest = rest.replace(/^:\s*/, '');
  const label = m[1].replace(/:\s*$/, '');
  const paren = /\(([^)]*)\)\s*$/.exec(label);
  const name = (paren ? label.slice(0, paren.index) : label).trim();
  const matched = rowsFor(name, rows);
  const plan: MatchupHowTo['plan'] = [];
  const loose: string[] = [];
  for (const c of item.children) {
    const line = PLAN_LINE.exec(c.text.trim());
    const text = [line ? line[2] : c.text, ...c.children.map((g) => g.text)].join(' ').trim();
    if (line) plan.push({ label: line[1] as PlanLabel, text });
    else loose.push(text);
  }
  const children = loose.join(' ');
  return {
    name,
    text: children ? `${rest} ${children}` : rest,
    rows: matched,
    verdict: (paren ? verdictOf(paren[1], null) : null) ?? matched[0]?.verdict ?? null,
    reading,
    plan,
  };
}

/**
 * O capítulo de matchups em partes: a tabela de confrontos (a primeira que tem porcentagem) e a lista "como jogar"
 * (a primeira lista depois dela com os itens em negrito). Null se o capítulo não tem a tabela.
 */
export function parseMatchups(body: string, ownLeader: string | null): ParsedMatchups | null {
  const source = parseBlocks(body);
  const blocks: ParsedMatchups['blocks'] = [];
  let rows: MatchupRow[] | null = null;
  let howTo: MatchupHowTo[] | null = null;
  for (const b of source) {
    if (!rows && b.kind === 'table') {
      const parsed = b.rows.map((r) => parseRow(r, ownLeader)).filter((r): r is MatchupRow => r !== null);
      if (parsed.length) {
        rows = parsed;
        blocks.push({ kind: 'matchups' });
        continue;
      }
    }
    if (rows && !howTo && b.kind === 'list' && !b.ordered) {
      const items = b.items.map((it) => parseHowTo(it, rows!));
      if (items.length && items.every((it) => it !== null)) {
        howTo = items as MatchupHowTo[];
        blocks.push({ kind: 'howTo' });
        continue;
      }
    }
    blocks.push(b);
  }
  return rows ? { rows, howTo: howTo ?? [], blocks } : null;
}

export const VERDICT_KEY: Record<Verdict, MessageKey> = {
  good: 'timeroom.guide.verdict.good',
  goodSoft: 'timeroom.guide.verdict.goodSoft',
  even: 'timeroom.guide.verdict.even',
  badSoft: 'timeroom.guide.verdict.badSoft',
  bad: 'timeroom.guide.verdict.bad',
};

/** O texto de um bloco do markdown, de volta (para o Markdown desenhar o que não é a tabela nem a lista). */
function blockText(b: Block): string {
  if (b.kind === 'heading') return `${'#'.repeat(b.level)} ${b.text}`;
  if (b.kind === 'paragraph') return b.text;
  if (b.kind === 'quote') return `> ${b.text}`;
  if (b.kind === 'rule') return '---';
  if (b.kind === 'list') {
    const lines = (items: ListItem[], depth: number): string[] =>
      items.flatMap((it, i) => [`${'  '.repeat(depth)}${b.ordered && !depth ? `${i + 1}.` : '-'} ${it.text}`, ...lines(it.children, depth + 1)]);
    return lines(b.items, 0).join('\n');
  }
  return [`| ${b.head.join(' | ')} |`, `|${b.head.map(() => '---').join('|')}|`, ...b.rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}

function Avatar({ row, leaders, fallback }: { row: MatchupRow | null; leaders: Record<string, GuideLeader>; fallback: string }) {
  const info = row?.id ? leaders[row.id] : undefined;
  return <LeaderArt name={info?.name ?? row?.name ?? fallback} image={info?.imageUrl} colors={info?.colors} size="small" />;
}

const cssColor = (c: string) => `var(--${c === 'blue' ? 'blue-card' : c})`;

/**
 * O fundo do banner: as cores dos Líderes do item, da esquerda para a direita (uma cor só escurece até o fim). Sem a
 * cor do Líder (carta que o servidor não conhece), a cor do lado do confronto.
 */
function bannerBackground(colors: string[]): string {
  const dark = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, #000)`;
  const cs = colors.map(cssColor);
  const stops = cs.length === 0 ? [dark('var(--mu)', 62), dark('var(--mu)', 34)] : cs.length === 1 ? [dark(cs[0], 88), dark(cs[0], 52)] : cs.map((c) => dark(c, 82));
  return `linear-gradient(115deg, ${stops.join(', ')})`;
}

/** A arte de um Líder no banner: a faixa do rosto da carta; sem imagens (ou se a imagem falha), nada. */
function BannerArt({ image }: { image?: string }) {
  const { showImages } = useSettings();
  const [failed, setFailed] = useState(false);
  if (!showImages || !image || failed) return null;
  return (
    <span className="tr-mu-banner-slice">
      <img src={image} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    </span>
  );
}

/**
 * "Como jogar cada um": os Líderes lado a lado num trilho que rola na horizontal. O cartão escolhido abre embaixo o
 * banner nas cores do Líder e o texto do guia contra ele; escolher de novo o mesmo cartão fecha.
 */
function HowToRail({ howTo, leaders }: { howTo: MatchupHowTo[]; leaders: Record<string, GuideLeader> }) {
  const t = useT();
  const locale = useLocale();
  const mention = useContext(MentionContext);
  const { animations } = useSettings();
  const [open, setOpen] = useState<number | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const stats = (h: MatchupHowTo) =>
    h.rows.length === 1 && h.rows[0].pct !== null
      ? `${Math.round(h.rows[0].pct)}%${h.rows[0].games !== null ? ` · ${t('timeroom.guide.games', { n: h.rows[0].games.toLocaleString(locale) })}` : ''}`
      : null;
  const pick = (i: number, card: HTMLElement) => {
    setOpen((cur) => (cur === i ? null : i));
    // O cartão escolhido fica inteiro à vista no trilho (a página não rola junto).
    const box = rail.current;
    if (!box) return;
    const left = card.offsetLeft - box.offsetLeft;
    const target = left < box.scrollLeft ? left - 8 : left + card.offsetWidth > box.scrollLeft + box.clientWidth ? left + card.offsetWidth - box.clientWidth + 8 : null;
    if (target !== null) box.scrollTo({ left: target, behavior: animations === 'off' ? 'auto' : 'smooth' });
  };
  const chosen = open !== null ? howTo[open] : null;
  const chosenLeaders = chosen ? chosen.rows.map((r) => (r.id ? leaders[r.id] : undefined)) : [];
  const chosenStats = chosen ? stats(chosen) : null;
  // O número da carta desfaz a dúvida entre dois Líderes de mesmo nome; se o nome do item já o traz, não repete.
  const ids = chosen ? [...new Set(chosen.rows.map((r) => r.id).filter((id): id is string => !!id && !chosen.name.includes(id)))] : [];
  return (
    <div className="tr-mu-howto">
      <div className="tr-mu-rail" ref={rail}>
        {howTo.map((h, i) => (
          <button
            key={i}
            type="button"
            className={`tr-mu-card v-${h.verdict ?? 'none'}${open === i ? ' on' : ''}`}
            aria-expanded={open === i}
            aria-controls={panelId}
            onClick={(e) => pick(i, e.currentTarget)}
          >
            <span className="tr-mu-avatars">
              {(h.rows.length ? h.rows : [null]).map((r, j) => (
                <Avatar key={j} row={r} leaders={leaders} fallback={h.name} />
              ))}
            </span>
            <b className="tr-mu-card-name">{h.name}</b>
            {h.verdict && <span className="tr-mu-chip">{t(VERDICT_KEY[h.verdict])}</span>}
            {stats(h) && <span className="tr-mu-card-stats muted small">{stats(h)}</span>}
          </button>
        ))}
      </div>
      <div id={panelId} className="tr-mu-panel">
        {chosen ? (
          <section key={open} className={`tr-mu-open v-${chosen.verdict ?? 'none'}`}>
            <header
              className="tr-mu-banner"
              style={{ '--banner': bannerBackground([...new Set(chosenLeaders.flatMap((l) => l?.colors ?? []))]) } as CSSProperties}
            >
              <div className="tr-mu-banner-art" aria-hidden="true">
                {chosenLeaders.slice(0, 4).map((l, j) => (
                  <BannerArt key={j} image={l?.imageUrl} />
                ))}
              </div>
              <div className="tr-mu-banner-text">
                {ids.length > 0 && <span className="tr-mu-banner-ids">{ids.join(' · ')}</span>}
                <h6 className="tr-mu-banner-name">{chosen.name}</h6>
                <div className="tr-mu-banner-meta">
                  {chosen.verdict && <span className="tr-mu-chip">{t(VERDICT_KEY[chosen.verdict])}</span>}
                  {chosenStats && <span className="tr-mu-banner-stats">{chosenStats}</span>}
                  {chosen.reading && (
                    <span className="tr-mu-reading" title={t('timeroom.guide.readingHelp')}>
                      {t('timeroom.guide.reading')}
                    </span>
                  )}
                </div>
              </div>
            </header>
            {chosen.text && <p className="tr-mu-how-text">{inline(capital(chosen.text), mention)}</p>}
            {chosen.plan.length > 0 && (
              <dl className="tr-mu-plan">
                {chosen.plan.map((p, j) => (
                  <div key={j} className="tr-mu-plan-line">
                    <dt>{p.label}</dt>
                    <dd>{inline(capital(p.text), mention)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        ) : (
          <p className="tr-mu-hint muted small">{t('timeroom.guide.pickLeader')}</p>
        )}
      </div>
    </div>
  );
}

/** O capítulo de matchups desenhado: os cartões dos confrontos e o trilho "como jogar", um cartão por Líder. */
export function GuideMatchups({ parsed, leaders }: { parsed: ParsedMatchups; leaders: Record<string, GuideLeader> }) {
  const t = useT();
  const locale = useLocale();
  const mention = useContext(MentionContext);
  const { rows, howTo } = parsed;
  const sums = (['good', 'even', 'bad'] as const).map((side) => ({
    side,
    n: rows.filter((r) => (side === 'good' ? r.verdict === 'good' || r.verdict === 'goodSoft' : side === 'bad' ? r.verdict === 'bad' || r.verdict === 'badSoft' : r.verdict === 'even')).length,
  }));
  // O nome que o guia escreve ("Luffy", "Saint Gunko"); o número da carta embaixo desfaz a dúvida entre dois Luffy.
  const nameOf = (r: MatchupRow) => (r.mirror ? t('timeroom.guide.mirror') : r.name || (r.id && leaders[r.id]?.name) || '');
  const parts: ReactNode[] = [];
  let text: string[] = [];
  const flush = () => {
    if (text.length) parts.push(<Markdown key={`md-${parts.length}`} text={text.join('\n\n')} shift={3} />);
    text = [];
  };
  parsed.blocks.forEach((b, i) => {
    const next = parsed.blocks[i + 1]?.kind;
    // O parágrafo que abre a lista "como jogar" vira o subtítulo dela; o que abre a tabela, a legenda.
    if (b.kind === 'paragraph' && (next === 'howTo' || next === 'matchups')) {
      flush();
      const Tag = next === 'howTo' ? 'h5' : 'p';
      parts.push(
        <Tag key={`lead-${i}`} className={next === 'howTo' ? 'tr-mu-subhead' : 'tr-mu-caption muted small'}>
          {inline(next === 'howTo' ? b.text.replace(/[:.]\s*$/, '') : b.text, mention)}
        </Tag>,
      );
      return;
    }
    if (b.kind === 'matchups') {
      flush();
      parts.push(
        <div key="matchups" className="tr-mu">
          <div className="tr-mu-sums">
            {sums.map(({ side, n }) =>
              n ? (
                <span key={side} className={`tr-mu-sum v-${side}`}>
                  {t(`timeroom.guide.sum.${side}` as MessageKey)} <b>{n}</b>
                </span>
              ) : null,
            )}
          </div>
          <div className="tr-mu-grid">
            {rows.map((r, i) => (
              <div key={i} className={`tr-mu-tile v-${r.verdict}`}>
                <div className="tr-mu-who">
                  <Avatar row={r} leaders={leaders} fallback={r.name} />
                  <div className="tr-mu-name">
                    <b>{nameOf(r)}</b>
                    {r.id && <span className="muted small">{r.id}</span>}
                  </div>
                  <span className="tr-mu-pct">{r.pct !== null ? `${Math.round(r.pct)}%` : '—'}</span>
                </div>
                <div className="tr-mu-bar" role="img" aria-label={`${t('timeroom.guide.winRate')}: ${r.pct ?? '—'}%`}>
                  <span style={{ width: `${Math.max(0, Math.min(100, r.pct ?? 50))}%` }} />
                </div>
                <div className="tr-mu-foot">
                  <span className="tr-mu-chip">{t(VERDICT_KEY[r.verdict])}</span>
                  {r.games !== null && <span className="muted small">{t('timeroom.guide.games', { n: r.games.toLocaleString(locale) })}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>,
      );
    } else if (b.kind === 'howTo') {
      flush();
      parts.push(<HowToRail key="howto" howTo={howTo} leaders={leaders} />);
    } else text.push(blockText(b));
  });
  flush();
  return <div className="tr-mu-chapter">{parts}</div>;
}
