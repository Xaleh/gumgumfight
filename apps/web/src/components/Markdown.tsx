// Markdown dos guias (docs/plano-secao-sala-do-tempo.md): títulos, parágrafos, listas (com um nível de recuo),
// citações, tabelas, linha e os destaques de texto (negrito, itálico, código, link). O texto vira elementos do React,
// nunca HTML cru: o que não é reconhecido aparece como texto.

import { Fragment, type ReactNode } from 'react';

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

/** Negrito, itálico, código e link (só http/https; os outros endereços ficam como texto). */
export function inline(text: string): ReactNode {
  const out: ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) {
      out.push(rest);
      break;
    }
    if (m.index > 0) out.push(rest.slice(0, m.index));
    if (m[2] !== undefined) out.push(<strong key={key++}>{inline(m[2])}</strong>);
    else if (m[3] !== undefined) out.push(<code key={key++}>{m[3]}</code>);
    else if (m[4] !== undefined) out.push(<em key={key++}>{inline(m[4])}</em>);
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

function Items({ items, ordered }: { items: ListItem[]; ordered: boolean }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag>
      {items.map((it, i) => (
        <li key={i}>
          {inline(it.text)}
          {it.children.length > 0 && <Items items={it.children} ordered={false} />}
        </li>
      ))}
    </Tag>
  );
}

/** O markdown renderizado. `shift` rebaixa os títulos (um guia dentro de uma página que já tem h1 e h2). */
export function Markdown({ text, shift = 0 }: { text: string; shift?: number }) {
  return (
    <div className="md">
      {parseBlocks(text).map((b, i) => {
        if (b.kind === 'heading') {
          const Tag = `h${Math.min(6, b.level + shift)}` as 'h1';
          return <Tag key={i}>{inline(b.text)}</Tag>;
        }
        if (b.kind === 'paragraph') return <p key={i}>{inline(b.text)}</p>;
        if (b.kind === 'quote') return <blockquote key={i}>{inline(b.text)}</blockquote>;
        if (b.kind === 'rule') return <hr key={i} />;
        if (b.kind === 'list') return <Items key={i} items={b.items} ordered={b.ordered} />;
        return (
          <div key={i} className="md-table">
            <table>
              <thead>
                <tr>
                  {b.head.map((h, j) => (
                    <th key={j}>{inline(h)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, j) => (
                  <tr key={j}>
                    {b.head.map((_, k) => (
                      <td key={k}>{r[k] ? inline(r[k]) : <Fragment />}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
