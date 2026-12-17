// O relatório do diagnóstico (core.ts) em markdown: o resumo das partidas, os turnos decisivos e, por partida, a
// chance do bot turno a turno e a tabela das linhas de cada turno dele.

import type { CardData } from '@gumgum/engine';
import { type DiagnoseOptions, type GameReport, LOST, type LineReport, type TurnReport, type Verdict } from './core';

export const VERDICTS: Record<Verdict, string> = {
  igual: 'nenhuma linha ganha com folga',
  versao: 'a busca de hoje já acha a melhor (o bot da partida jogou outra)',
  olhar: 'faltou olhar à frente (só os dois turnos acham)',
  mao: 'faltou saber a mão (só o oráculo acha)',
  avaliacao: 'avaliação ou plano longo (nenhuma lente acha)',
};

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);
const num = (x: number | null) => (x === null ? '—' : x <= -LOST ? 'derrota' : x >= LOST ? 'vitória' : x.toLocaleString('pt-BR'));
/** A média dos mundos; com mundos em que o oponente vence, quantos (a média aí é dominada por eles). */
const worlds = (l: LineReport, n: number) => (l.twoTurns === null ? '—' : l.twoTurnsLost ? `derrota em ${l.twoTurnsLost} de ${n}` : num(l.twoTurns));
const cell = (s: string) => s.replace(/\|/g, '/');

export function leaderName(cards: CardData[], id: string): string {
  const c = cards.find((x) => x.id === id) ?? cards.find((x) => x.id === id.split('_')[0]);
  return c ? `${c.name} (${c.id})` : id;
}

function lineRow(t: TurnReport, l: LineReport, i: number, opts: DiagnoseOptions): string {
  const marks = [l.played ? '▶ jogada' : '', i === t.picks.search ? 'busca' : '', i === t.picks.twoTurns ? '2T' : '', i === t.picks.oracle ? 'oráculo' : '', i === t.picks.rollouts ? '★ ganha mais' : '']
    .filter(Boolean)
    .join(', ');
  return `| ${marks} | ${cell(l.text)}${l.diverged ? ' (*)' : ''} | ${num(l.search)} | ${num(l.turnEnd)} | ${worlds(l, opts.worlds)} | ${num(l.oracle)} | ${pct(l.win)} |`;
}

function gameSection(g: GameReport, cards: CardData[], n: number, opts: DiagnoseOptions): string {
  const out: string[] = [];
  const bot = g.botSeat;
  const you = bot === 0 ? 1 : 0;
  const winner = g.winner === null ? 'sem vencedor' : g.winner === bot ? 'o bot venceu' : 'você venceu';
  out.push(`## Partida ${n}: ${g.file}`, '');
  out.push(`Bot (${g.names[bot]}): ${leaderName(cards, g.leaders[bot])} · Você (${g.names[you]}): ${leaderName(cards, g.leaders[you])} · ${winner}, turno ${g.turns}.`);
  if (g.error) {
    out.push('', `**Não deu para diagnosticar:** ${g.error}.`, '');
    return out.join('\n');
  }
  out.push(`Perfil do bot: ${g.profile ?? 'nenhum'} · deck provável do seu Líder: ${g.guessSource ?? 'nenhum'}.`, '');
  if (g.bot.some((t) => t.start !== null)) out.push(`Chance do bot no começo de cada turno dele: ${g.bot.map((t) => `T${t.turn} ${pct(t.start)}`).join(' → ')}`, '');
  for (const t of g.bot) {
    out.push(`### Turno ${t.turn}: ${VERDICTS[t.verdict]}${t.verdict === 'igual' ? '' : ` (+${pct(t.gap)} de chance)`}`, '');
    out.push('| | Linha do bot | Busca | Fim do turno | Dois turnos | Oráculo | Vitória |', '|---|---|---|---|---|---|---|');
    t.lines.forEach((l, i) => out.push(lineRow(t, l, i, opts)));
    out.push('');
  }
  return out.join('\n');
}

export function renderReport(games: GameReport[], cards: CardData[], opts: DiagnoseOptions, date: string): string {
  const ok = games.filter((g) => !g.error);
  const turns = ok.flatMap((g) => g.bot.map((t) => ({ g, t })));
  const count = (v: Verdict) => turns.filter((x) => x.t.verdict === v).length;
  const botWins = ok.filter((g) => g.winner === g.botSeat).length;
  const youWin = ok.filter((g) => g.winner !== null && g.winner !== g.botSeat).length;
  const out: string[] = [];
  out.push('# Diagnóstico do Bot do Time', '');
  out.push(
    `${date} · ${games.length} partida(s), ${ok.length} diagnosticada(s) · o bot venceu ${botWins}, você venceu ${youWin} · ${turns.length} turnos do bot`,
    '',
    `Em cada turno do bot, as ${opts.lines} melhores linhas da busca do turno (e a que ele jogou) passam por quatro lentes:`,
    '',
    '- **Busca**: a nota da busca do turno do Bot do Time de hoje (a linha marcada "busca" é a que ele escolheria).',
    '- **Fim do turno**: a avaliação da posição no fim do turno do bot, na visão dele.',
    `- **Dois turnos**: a média em ${opts.worlds} mundos sorteados do deck provável do seu Líder, depois do seu turno simulado (a busca do D19, sem ler a sua mão).`,
    `- **Dois turnos** usa o bot heurístico dos dois lados, como o D19; "derrota em k de ${opts.worlds}" diz em quantos mundos você vence no seu turno.`,
    `- **Oráculo**: depois do seu turno simulado com as suas cartas de verdade, pelo bot \`${opts.rolloutLevel}\` dos dois lados (só o diagnóstico sabe; o bot nunca espia).`,
    `- **Vitória**: a chance do bot em ${opts.rollouts} partidas jogadas até o fim a partir da linha, pelo bot \`${opts.rolloutLevel}\` dos dois lados, com as cartas reais na ordem real. É o que decide qual linha era a melhor ("★ ganha mais").`,
    '',
    `Um turno é **decisivo** quando a linha que mais ganha passa a jogada feita por ${pct(opts.gap)} ou mais. Com ${opts.rollouts} partidas por linha a chance de uma linha pode errar até uns ${pct(1 / Math.sqrt(opts.rollouts))} para cada lado (95%): um turno decisivo é um lugar para olhar, e o que conta é o veredito que se repete nas partidas. As suas respostas dentro do turno do bot (Counter, bloqueio) são as do bot de simulação em todas as linhas, a jogada feita incluída, para as linhas ficarem comparáveis. (*): uma jogada da linha não valia na partida real; o resto do turno é do bot de simulação.`,
    '',
    '## Resumo',
    '',
    '| Veredito | Turnos |',
    '|---|---|',
    ...(['igual', 'versao', 'olhar', 'mao', 'avaliacao'] as Verdict[]).map((v) => `| ${VERDICTS[v]} | ${count(v)} |`),
    '',
  );
  const decisive = turns.filter((x) => x.t.verdict !== 'igual');
  if (decisive.length) {
    out.push('### Turnos decisivos', '', '| Partida | Turno | Veredito | Jogada feita | Melhor linha | Chance |', '|---|---|---|---|---|---|');
    for (const { g, t } of decisive) {
      const played = t.lines.find((l) => l.played)!;
      const best = t.lines[t.picks.rollouts!];
      out.push(`| ${cell(g.file)} | ${t.turn} | ${VERDICTS[t.verdict]} | ${cell(played.text)} | ${cell(best.text)} | ${pct(played.win)} → ${pct(best.win)} |`);
    }
    out.push('');
  }
  for (const g of games.filter((x) => x.error)) out.push(`- ${g.file}: não deu para diagnosticar (${g.error}).`);
  if (games.some((x) => x.error)) out.push('');
  games.forEach((g, i) => out.push(gameSection(g, cards, i + 1, opts)));
  return out.join('\n');
}
