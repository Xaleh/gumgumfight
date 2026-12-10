// Markdown dos guias (docs/plano-secao-sala-do-tempo.md): títulos, parágrafos, listas (com um nível de recuo),
// citações, tabelas, linha e os destaques de texto (negrito, itálico, código, link). O texto vira elementos do React,
// nunca HTML cru: o que não é reconhecido aparece como texto.
//
// Três formas do guia ganham desenho próprio: a citação que abre com um título em negrito vira um aviso em destaque
// ("> **Ordem das jogadas:** ..."), a lista numerada com um título em negrito por item vira um passo a passo
// ("1. **Achar a Bonney**: ...") e, dentro de um `MentionProvider`, o nome de uma carta conhecida mostra a carta.

import { createContext, Fragment, type ReactNode, useContext } from 'react';
import { Icon } from './Icons';

/** Desenha as cartas citadas num trecho de texto (ver `CardMentions.tsx`); null = o texto como está. */
export type MentionRenderer = (text: string, key: string) => ReactNode;
export const MentionContext = createContext<MentionRenderer | null>(null);

export type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: ListItem[] }
  | { kind: 'quote'; text: string }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'rule' };

export interface ListItem {
  text: string;
  children: ListItem[];
}

const LIST = /^(\s*)([-*]|\d+[.)])\s+(.*)$/;
const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
const isTableRule = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

/** O markdown em blocos (a ordem do texto). */
export function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) {
      out.push({ kind: 'heading', level: heading[1].length, text: heading[2] });
      i++;
      continue;
    }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      out.push({ kind: 'rule' });
      i++;
      continue;
    }
    if (line.trimStart().startsWith('>')) {
      const parts: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) parts.push(lines[i++].trimStart().replace(/^>\s?/, ''));
      out.push({ kind: 'quote', text: parts.join(' ').trim() });
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length && isTableRule(lines[i + 1])) {
      const head = cells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) rows.push(cells(lines[i++]));
      out.push({ kind: 'table', head, rows });
      continue;
    }
    const first = LIST.exec(line);
    if (first) {
      const ordered = /\d/.test(first[2]);
      const items: ListItem[] = [];
      const base = first[1].length;
      while (i < lines.length) {
        const m = LIST.exec(lines[i]);
        if (m) {
          const item: ListItem = { text: m[3], children: [] };
          // Recuo maior que o do primeiro item: filho do item anterior.
          if (m[1].length > base && items.length) items[items.length - 1].children.push(item);
          else items.push(item);
          i++;
          continue;
        }
        // Linha recuada depois de um item: continuação do texto dele.
        if (lines[i].trim() && /^\s+/.test(lines[i]) && items.length) {
          const last = items[items.length - 1];
          const target = last.children.length ? last.children[last.children.length - 1] : last;
          target.text += ` ${lines[i].trim()}`;
          i++;
          continue;
        }
        break;
      }
      out.push({ kind: 'list', ordered, items });
      continue;
    }
    const parts: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,6}\s/.test(lines[i]) &&
      !lines[i].trimStart().startsWith('>') &&
      !LIST.test(lines[i]) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableRule(lines[i + 1]))
    ) {
      parts.push(lines[i++].trim());
    }
    out.push({ kind: 'paragraph', text: parts.join(' ') });
  }
  return out;
}

export interface GuideSection {
  title: string;
  body: string;
}

/** O guia em capítulos: o título (`#`), a abertura (o que vem antes do primeiro `##`) e uma seção por `##`. */
export function splitGuide(md: string): { title: string | null; intro: string; sections: GuideSection[] } {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  let title: string | null = null;
  const intro: string[] = [];
  const sections: Array<{ title: string; lines: string[] }> = [];
  for (const line of lines) {
    const h2 = /^##\s+(.*?)\s*$/.exec(line);
    const h1 = /^#\s+(.*?)\s*$/.exec(line);
    if (h2) sections.push({ title: h2[1], lines: [] });
    else if (h1 && title === null && !sections.length) title = h1[1];
    else if (sections.length) sections[sections.length - 1].lines.push(line);
    else intro.push(line);
  }
  return { title, intro: intro.join('\n').trim(), sections: sections.map((s) => ({ title: s.title, body: s.lines.join('\n').trim() })) };
}

const INLINE = /(\*\*([^*]+)\*\*|`([^`]+)`|\*([^*\s][^*]*)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/;

/** Negrito, itálico, código e link (só http/https; os outros endereços ficam como texto). Com `mention`, as cartas citadas. */
export function inline(text: string, mention?: MentionRenderer | null): ReactNode {
  const out: ReactNode[] = [];
  let rest = text;
  let key = 0;
  const plain = (s: string) => out.push(mention ? <Fragment key={key++}>{mention(s, `m${key}`)}</Fragment> : s);
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) {
      plain(rest);
      break;
    }
    if (m.index > 0) plain(rest.slice(0, m.index));
    if (m[2] !== undefined) out.push(<strong key={key++}>{inline(m[2], mention)}</strong>);
    else if (m[3] !== undefined) out.push(<code key={key++}>{m[3]}</code>);
    else if (m[4] !== undefined) out.push(<em key={key++}>{inline(m[4], mention)}</em>);
    else
      out.push(
        <a key={key++} href={m[6]} target="_blank" rel="noreferrer noopener">
          {m[5]}
        </a>,
      );
    rest = rest.slice(m.index + m[0].length);
  }
  return out.length === 1 ? out[0] : out;
}

/** "**Título**: texto" ou "**Título.** texto" (o título em negrito abrindo o trecho, com a pontuação), ou null. */
export function titled(text: string): { title: string; text: string } | null {
  const m = /^\*\*([^*]+?)([:.])?\*\*\s*([:.])?\s*(.*)$/s.exec(text.trim());
  if (!m || !(m[2] || m[3]) || !m[1].trim()) return null;
  return { title: m[1].trim(), text: m[4].trim() };
}

/** A lista numerada é um passo a passo: dois itens ou mais, todos com título em negrito e texto. */
export function stepsOf(block: Block): Array<{ title: string; text: string; children: ListItem[] }> | null {
  if (block.kind !== 'list' || !block.ordered || block.items.length < 2) return null;
  const steps = block.items.map((it) => {
    const t = titled(it.text);
    return t && (t.text || it.children.length) ? { ...t, children: it.children } : null;
  });
  return steps.every((s) => s !== null) ? (steps as Array<{ title: string; text: string; children: ListItem[] }>) : null;
}

function Items({ items, ordered, mention }: { items: ListItem[]; ordered: boolean; mention: MentionRenderer | null }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag>
      {items.map((it, i) => (
        <li key={i}>
          {inline(it.text, mention)}
          {it.children.length > 0 && <Items items={it.children} ordered={false} mention={mention} />}
        </li>
      ))}
    </Tag>
  );
}

/**
 * O markdown renderizado. `shift` rebaixa os títulos (um guia dentro de uma página que já tem h1 e h2). Com
 * `tableSummary`, cada tabela fica recolhida atrás desse rótulo (a lista em tabela, que repete as cartas da tela).
 */
export function Markdown({ text, shift = 0, tableSummary }: { text: string; shift?: number; tableSummary?: string }) {
  const mention = useContext(MentionContext);
  return (
    <div className="md">
      {parseBlocks(text).map((b, i) => {
        if (b.kind === 'heading') {
          const Tag = `h${Math.min(6, b.level + shift)}` as 'h1';
          return <Tag key={i}>{inline(b.text, mention)}</Tag>;
        }
        if (b.kind === 'paragraph') return <p key={i}>{inline(b.text, mention)}</p>;
        if (b.kind === 'quote') {
          const call = titled(b.text);
          if (!call || !call.text) return <blockquote key={i}>{inline(b.text, mention)}</blockquote>;
          return (
            <aside key={i} className="md-callout">
              <b className="md-callout-title">
                <Icon name="bulb" size={18} />
                <span>{inline(call.title, mention)}</span>
              </b>
              <p>{inline(call.text, mention)}</p>
            </aside>
          );
        }
        if (b.kind === 'rule') return <hr key={i} />;
        if (b.kind === 'list') {
          const steps = stepsOf(b);
          if (!steps) return <Items key={i} items={b.items} ordered={b.ordered} mention={mention} />;
          return (
            <ol key={i} className="md-steps">
              {steps.map((s, j) => (
                <li key={j}>
                  <span className="md-step-n" aria-hidden="true">
                    {j + 1}
                  </span>
                  <div>
                    <b className="md-step-title">{inline(s.title, mention)}</b>
                    {s.text && <p>{inline(s.text, mention)}</p>}
                    {s.children.length > 0 && <Items items={s.children} ordered={false} mention={mention} />}
                  </div>
                </li>
              ))}
            </ol>
          );
        }
        const table = (
          <div key={i} className="md-table">
            <table>
              <thead>
                <tr>
                  {b.head.map((h, j) => (
                    <th key={j}>{inline(h, mention)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, j) => (
                  <tr key={j}>
                    {b.head.map((_, k) => (
                      <td key={k}>{r[k] ? inline(r[k], mention) : <Fragment />}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        return tableSummary ? (
          <details key={i} className="md-fold">
            <summary>{tableSummary}</summary>
            {table}
          </details>
        ) : (
          table
        );
      })}
    </div>
  );
}
