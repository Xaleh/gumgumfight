// Os confrontos de um guia do meta, em cartões (docs/plano-secao-sala-do-tempo.md): a tabela "Confronto | Vitórias |
// Leitura" do capítulo de matchups vira um cartão por Líder (a arte, a porcentagem e a cor do resultado, do verde do
// favorável ao vermelho do desfavorável), e a lista "Como jogar cada um" ganha a foto do Líder na frente de cada item.
// O texto do guia não muda: o que não for a tabela nem essa lista aparece como markdown.

import { type ReactNode, useContext } from 'react';
import type { GuideLeader } from '../api';
import { type MessageKey, useLocale, useT } from '../i18n';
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
  const children = item.children.map((c) => c.text).join(' ');
  return {
    name,
    text: children ? `${rest} ${children}` : rest,
    rows: matched,
    verdict: (paren ? verdictOf(paren[1], null) : null) ?? matched[0]?.verdict ?? null,
    reading,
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

/** O capítulo de matchups desenhado: os cartões dos confrontos e a lista "como jogar" com a foto de cada Líder. */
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
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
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
      parts.push(
        <ul key="howto" className="tr-mu-howto">
          {howTo.map((h, i) => (
            <li key={i} className={`tr-mu-how v-${h.verdict ?? 'none'}`}>
              <div className="tr-mu-avatars">
                {(h.rows.length ? h.rows : [null]).map((r, j) => (
                  <Avatar key={j} row={r} leaders={leaders} fallback={h.name} />
                ))}
              </div>
              <div className="tr-mu-how-body">
                <div className="tr-mu-how-head">
                  <b>{h.name}</b>
                  {h.verdict && <span className="tr-mu-chip">{t(VERDICT_KEY[h.verdict])}</span>}
                  {h.rows.length === 1 && h.rows[0].pct !== null && (
                    <span className="muted small">
                      {Math.round(h.rows[0].pct)}%{h.rows[0].games !== null && ` · ${t('timeroom.guide.games', { n: h.rows[0].games.toLocaleString(locale) })}`}
                    </span>
                  )}
                  {h.reading && (
                    <span className="tr-mu-reading" title={t('timeroom.guide.readingHelp')}>
                      {t('timeroom.guide.reading')}
                    </span>
                  )}
                </div>
                {h.text && <p>{inline(capital(h.text), mention)}</p>}
              </div>
            </li>
          ))}
        </ul>,
      );
    } else text.push(blockText(b));
  });
  flush();
  return <div className="tr-mu-chapter">{parts}</div>;
}
