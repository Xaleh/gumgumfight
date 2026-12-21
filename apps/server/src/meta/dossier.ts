// Dossiê de um Líder (docs/plano-rotina-do-meta.md): o resumo, em texto, de como os jogadores humanos jogaram o
// Líder numa amostra de partidas, a partir dos registros do extrator de decisões (`decisions/extract.ts`). É o
// insumo do guia escrito: curva por DON!!, habilidade do Líder, alvo dos ataques por Vida do oponente, defesa do
// Líder por Vida e por margem, cartas usadas de Counter, Personagens protegidos, bloqueios e escolhas de alvo.
//
// Nada aqui identifica jogador: quem jogou aparece só pela colocação no torneio (ou por um número na amostra).

import type { CardData } from '@gumgum/engine';
import type { DecisionRecord, TurnRecord } from '../decisions/extract';

/** Quem jogou torneio: a colocação, o placar e a lista. A chave do mapa é a conta (`DecisionRecord.user`). */
export interface DossierPlayer {
  rank: number;
  wins: number;
  losses: number;
  cards: Array<{ id: string; count: number }>;
}

export interface DossierInput {
  leader: string;
  /** Todas as decisões das partidas da amostra (os dois lados: quem começou sai do turno 1 de qualquer lado). */
  records: DecisionRecord[];
  turns: TurnRecord[];
  cards: Map<string, CardData>;
  /** Colocação e lista de quem jogou torneio; vazio na amostra da ranqueada. */
  players?: Map<string, DossierPlayer>;
  /** A curva repete a contagem só para quem ficou até esta colocação (padrão 16). */
  topN?: number;
}

export interface Dossier {
  leader: string;
  /** Partidas (lado do Líder) e decisões na amostra. */
  games: number;
  wins: number;
  decisions: number;
  text: string;
}

class Counter<K> extends Map<K, number> {
  add(k: K, n = 1) {
    this.set(k, (this.get(k) ?? 0) + n);
  }
  top(n: number): Array<[K, number]> {
    return [...this].sort((a, b) => b[1] - a[1]).slice(0, n);
  }
  total() {
    let t = 0;
    for (const v of this.values()) t += v;
    return t;
  }
}

const groupOf = <K, V>(m: Map<K, V>, k: K, make: () => V): V => {
  let v = m.get(k);
  if (v === undefined) m.set(k, (v = make()));
  return v;
};

const obj = (c: Map<unknown, number>, order: (a: [unknown, number], b: [unknown, number]) => number = () => 0) =>
  '{' + [...c].sort(order).map(([k, v]) => `${String(k)}: ${v}`).join(', ') + '}';

/** Um batalha de defesa: as respostas de Counter e de bloqueio do mesmo ataque. */
interface Battle {
  key: string;
  first: DecisionRecord;
  used: Array<{ card: string; value: number | undefined }>;
  blocked: string | null;
  closed: boolean;
  need: number;
  able: boolean | null;
}

export function buildDossier({ leader, records, turns, cards, players = new Map(), topN = 16 }: DossierInput): Dossier {
  const out: string[] = [];
  const nm = (id: string | undefined): string => {
    if (!id) return '?';
    const c = cards.get(id);
    if (!c) return id;
    const extra = c.category === 'leader' ? 'L' : `${c.cost ?? ''}c`;
    return `${c.name}[${id} ${extra}${c.counter ? ` +${c.counter}` : ''}]`;
  };
  const isLeaderCard = (id: string | undefined) => (id ? cards.get(id)?.category === 'leader' : false);
  const name = (id: string) => cards.get(id)?.name ?? id;

  const mine = records.filter((r) => r.leader === leader);
  const seatKey = (r: { match: number; seat: number }) => `${r.match}:${r.seat}`;
  /** Um registro por partida do lado do Líder (o resultado e o adversário são os mesmos em todos). */
  const games = new Map<string, DecisionRecord>();
  for (const r of mine) if (!games.has(seatKey(r))) games.set(seatKey(r), r);
  const who = (r: DecisionRecord) => r.user ?? r.player ?? `partida ${r.match}`;
  const rankOf = (u: string) => players.get(u)?.rank ?? 9999;
  const users = [...new Set(mine.map(who))].sort((a, b) => rankOf(a) - rankOf(b) || a.localeCompare(b));

  out.push(`#### LÍDER ${nm(leader)}`, cards.get(leader)?.text ?? '', '');

  out.push('## Jogadores');
  users.forEach((u, i) => {
    const g = [...games.values()].filter((r) => who(r) === u);
    const p = players.get(u);
    const head = p ? `#${p.rank} ${p.wins}-${p.losses}` : `jogador ${i + 1}`;
    out.push(`  ${head} | jogos na amostra ${g.length} vit ${g.filter((x) => x.won).length} | opp: ` + g.map((x) => `${name(x.oppLeader)}${x.won ? '✔' : '✘'}`).join(', '));
  });

  const withList = users.filter((u) => players.get(u)?.cards.length);
  if (withList.length) {
    out.push('', '## Listas (cópias por jogador, ordem de colocação)');
    const all = new Map<string, Map<string, number>>();
    for (const u of withList) for (const c of players.get(u)!.cards) groupOf(all, c.id, () => new Map<string, number>()).set(u, c.count);
    const sortKey = (id: string) => `${cards.get(id)?.category ?? ''}|${String(cards.get(id)?.cost ?? 0).padStart(2, '0')}|${id}`;
    for (const id of [...all.keys()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)))) {
      const row = withList.map((u) => String(all.get(id)!.get(u) ?? '.')).join(' ');
      const c = cards.get(id);
      out.push(`  ${row} | ${nm(id)} ${c?.category ?? ''} P${c?.power ?? ''} | ${(c?.text ?? '').slice(0, 230)}`);
    }
  }

  out.push('', '## Matchups na amostra (jogos)');
  const mu = new Map<string, { g: number; w: number }>();
  for (const r of games.values()) {
    const x = groupOf(mu, r.oppLeader, () => ({ g: 0, w: 0 }));
    x.g++;
    if (r.won) x.w++;
  }
  for (const [o, x] of [...mu].sort((a, b) => b[1].g - a[1].g)) out.push(`  vs ${nm(o)}: ${x.w}-${x.g - x.w}`);

  out.push('', '## Primeiro/segundo');
  const first = new Map<number, number>();
  for (const r of records) if (r.kind === 'main' && r.turn === 1) first.set(r.match, r.seat);
  const fs = { first: { g: 0, w: 0 }, second: { g: 0, w: 0 } };
  for (const r of games.values()) {
    const x = first.get(r.match) === r.seat ? fs.first : fs.second;
    x.g++;
    if (r.won) x.w++;
  }
  out.push(`  começando ${fs.first.w}-${fs.first.g - fs.first.w} | em segundo ${fs.second.w}-${fs.second.g - fs.second.w}`);
  const cf = mine.filter((r) => r.kind === 'chooseFirst');
  out.push(`  chooseFirst: escolheu começar ${cf.filter((r) => r.chosen.yes).length} de ${cf.length}`);

  out.push('', '## Mulligan (mão inicial por faixa de custo)');
  for (const r of mine) {
    if (r.kind !== 'mulligan') continue;
    const place = r.placement !== undefined ? `#${r.placement} ` : '';
    out.push(`  ${r.chosen.redraw ? 'TROCOU' : 'manteve'} ${JSON.stringify(r.opening ?? {})} ${place}${r.won ? 'V' : 'D'} vs ${name(r.oppLeader)}`);
  }

  out.push('', `## Curva: cartas jogadas por DON do turno (todos | só top ${topN})`);
  const myTurns = turns.filter((t) => games.has(seatKey(t)));
  const placement = (t: TurnRecord) => games.get(seatKey(t))?.placement;
  const byDon = new Map<number, { n: number; all: Counter<string>; nTop: number; top: Counter<string>; ts: TurnRecord[] }>();
  for (const t of myTurns) {
    const b = groupOf(byDon, t.don, () => ({ n: 0, all: new Counter<string>(), nTop: 0, top: new Counter<string>(), ts: [] }));
    b.n++;
    b.ts.push(t);
    const played = new Set(t.human.played);
    for (const c of played) b.all.add(c);
    const p = placement(t);
    if (p !== undefined && p <= topN) {
      b.nTop++;
      for (const c of played) b.top.add(c);
    }
  }
  for (const d of [...byDon.keys()].sort((a, b) => a - b)) {
    const b = byDon.get(d)!;
    out.push(`  DON ${d} (${b.n} turnos, top ${b.nTop}): ` + b.all.top(9).map(([c, k]) => `${nm(c)} ${k}/${b.top.get(c) ?? 0}`).join(', '));
    const attacks = b.ts.reduce((n, t) => n + t.human.attacks.length, 0);
    const onLeader = b.ts.reduce((n, t) => n + t.human.attacks.filter((a) => isLeaderCard(a.target)).length, 0);
    const avg = (f: (t: TurnRecord) => number) => (b.ts.reduce((n, t) => n + f(t), 0) / b.ts.length).toFixed(1);
    out.push(
      `      ataques/turno ${avg((t) => t.human.attacks.length)}, no Líder ${onLeader}/${attacks}; DON anexado médio ${avg((t) => t.human.donAttached)}; ` +
        `DON sobrando ${avg((t) => t.human.donLeft)}; jogou nada em ${b.ts.filter((t) => !t.human.played.length).length}`,
    );
  }

  out.push('', '## Ataques: alvo por Vida do oponente');
  const attacksMade = mine.filter((r) => r.chosen.type === 'attack');
  const at = new Map<number, { lider: number; personagem: number }>();
  for (const r of attacksMade) groupOf(at, r.oppLife, () => ({ lider: 0, personagem: 0 }))[isLeaderCard(r.chosen.target) ? 'lider' : 'personagem']++;
  for (const l of [...at.keys()].sort((a, b) => a - b)) out.push(`  oppVida ${l}: Líder ${at.get(l)!.lider}, Personagem ${at.get(l)!.personagem}`);
  const count = (rs: DecisionRecord[], f: (r: DecisionRecord) => string | undefined) => {
    const c = new Counter<string>();
    for (const r of rs) {
      const k = f(r);
      if (k) c.add(k);
    }
    return c;
  };
  const line = (c: Counter<string>, n: number) => c.top(n).map(([k, v]) => `${nm(k)} ${v}`).join(', ');
  out.push(` atacantes: ${line(count(attacksMade, (r) => r.chosen.card), 12)}`);
  out.push(` alvos personagem: ${line(count(attacksMade.filter((r) => !isLeaderCard(r.chosen.target)), (r) => r.chosen.target), 12)}`);

  out.push('', '## Ativações');
  const activations = mine.filter((r) => r.chosen.type === 'activate');
  out.push(`  ${line(count(activations, (r) => r.chosen.card), 15)}`);
  const leaderAct = new Counter<number>();
  for (const r of activations) if (r.chosen.card === leader) leaderAct.add(r.turn);
  const turnCount = new Counter<number>();
  for (const t of myTurns) turnCount.add(t.turn);
  out.push('  habilidade do Líder por turno (ativações/turnos): ' + [...turnCount.keys()].sort((a, b) => a - b).map((k) => `T${k} ${leaderAct.get(k) ?? 0}/${turnCount.get(k)}`).join(', '));
  out.push(`  DON anexado em: ${line(count(mine.filter((r) => r.chosen.type === 'attachDon'), (r) => r.chosen.target), 10)}`);

  // Defesa: as decisões de bloqueio e de Counter do mesmo ataque viram uma batalha.
  const battles: Battle[] = [];
  let cur: Battle | null = null;
  for (const r of mine) {
    if ((r.kind === 'counter' || r.kind === 'block') && r.battle) {
      const key = [r.match, r.seat, r.turn, r.battle.attacker, r.battle.target].join('|');
      if (!cur || cur.key !== key || cur.closed) {
        cur = { key, first: r, used: [], blocked: null, closed: false, need: r.battle.need, able: null };
        battles.push(cur);
      }
      if (r.kind === 'block') {
        if (r.chosen.cards?.length) cur.blocked = r.chosen.cards[0];
      } else {
        if (cur.able === null) cur.able = (r.counters ?? 0) >= r.battle.need;
        if (r.chosen.type === 'counter' && r.chosen.card) cur.used.push({ card: r.chosen.card, value: r.chosenValue });
        else cur.closed = true;
      }
    } else if (cur) cur.closed = true;
  }
  out.push('', '## Defesa do Líder (por batalha)');
  const onLeader = battles.filter((b) => b.first.battle!.targetIsLeader && b.need > 0);
  const byLife = new Map<number, Counter<string>>();
  for (const b of onLeader) {
    const x = groupOf(byLife, b.first.life, () => new Counter<string>());
    x.add('n');
    if (b.used.length) x.add('counter');
    if (b.blocked) x.add('block');
    if (b.able) x.add('podia');
    if (b.able && b.used.length) x.add('podia_e_usou');
    if (!b.used.length && !b.blocked) x.add('tomou');
  }
  for (const l of [...byLife.keys()].sort((a, b) => b - a)) out.push(`  Vida ${l} ${obj(byLife.get(l)!)}`);
  const byNeed = new Map<number, { n: number; counter: number }>();
  for (const b of onLeader) {
    const x = groupOf(byNeed, b.need, () => ({ n: 0, counter: 0 }));
    x.n++;
    if (b.used.length) x.counter++;
  }
  out.push('  por margem pedida: ' + [...byNeed].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}: ${v.counter}/${v.n}`).join(', '));
  out.push('  cartas usadas de Counter (Líder), por Vida:');
  const used = new Map<string, Counter<number>>();
  for (const b of onLeader) for (const u of b.used) groupOf(used, u.card, () => new Counter<number>()).add(b.first.life);
  for (const [c, v] of [...used].sort((a, b) => b[1].total() - a[1].total())) out.push(`    ${nm(c)} total ${v.total()} | por Vida ${obj(v, (a, b) => Number(b[0]) - Number(a[0]))}`);
  const onChars = battles.filter((b) => !b.first.battle!.targetIsLeader);
  out.push(`  ataques a Personagens: ${onChars.length}, com Counter ${onChars.filter((b) => b.used.length).length}, bloqueados ${onChars.filter((b) => b.blocked).length}`);
  const attacked = new Counter<string>();
  const protectedWith = new Counter<string>();
  for (const b of onChars) {
    attacked.add(b.first.battle!.target);
    if (b.used.length) protectedWith.add(b.first.battle!.target);
  }
  out.push('   alvo (atacado/protegido com Counter): ' + attacked.top(10).map(([c, k]) => `${nm(c)} ${k}/${protectedWith.get(c) ?? 0}`).join(', '));
  const blockers = new Counter<string>();
  for (const b of battles) if (b.blocked) blockers.add(b.blocked);
  out.push(`  blockers usados: ${line(blockers, 8)}`);

  const lifeCard = mine.filter((r) => r.kind === 'lifeCard');
  out.push('', `## Carta da Vida (lifeCard): sim ${lifeCard.filter((r) => r.chosen.yes).length} de ${lifeCard.length}`);
  const confirms = mine.filter((r) => r.kind === 'confirm');
  out.push(`## confirm: sim ${confirms.filter((r) => r.chosen.yes).length} de ${confirms.length}`);

  // Escolhas de alvo: o contexto é a ação anterior que as abriu (a do próprio lado, ou a do oponente). Quando a
  // escolha vem do efeito de outra carta (o On Play da carta que a busca trouxe, o [When Attacking] do Líder), o
  // contexto diz de qual. A ordem das cartas que voltam para o fundo do deck numa busca (ou ficam no topo, ou na
  // Vida) também é uma escolha de alvo, mas não é carta escolhida: fica numa linha à parte.
  out.push('', '## Escolhas (selectTargets) por ação anterior');
  const byIndex = new Map<number, Map<number, DecisionRecord>>();
  for (const r of records) groupOf(byIndex, r.match, () => new Map<number, DecisionRecord>()).set(r.index, r);
  const context = new Map<string, Counter<string>>();
  const ordered = new Counter<string>();
  for (const r of mine) {
    if (r.kind !== 'selectTargets') continue;
    if (r.arrange) {
      ordered.add(r.source ?? '?');
      continue;
    }
    const m = byIndex.get(r.match)!;
    let prev: DecisionRecord | null = null;
    for (let i = r.index - 1; i >= 0; i--) {
      const p = m.get(i);
      if (!p) continue;
      const t = p.chosen.type;
      if (p.seat === r.seat && (p.kind === 'main' || p.kind === 'counter') && (t === 'playCard' || t === 'activate' || t === 'attack' || t === 'counter')) prev = p;
      else if (p.seat !== r.seat && (t === 'attack' || t === 'playCard' || t === 'activate')) prev = p;
      if (prev) break;
    }
    const from = r.source && r.source !== prev?.chosen.card ? ` → efeito de ${nm(r.source)}` : '';
    const k = prev ? `${prev.seat !== r.seat ? 'opp:' : ''}${prev.chosen.type} ${nm(prev.chosen.card)}${from}` : `?${from}`;
    const c = groupOf(context, k, () => new Counter<string>());
    for (const card of r.chosen.cards?.length ? r.chosen.cards : ['(nada)']) c.add(card);
  }
  for (const [k, v] of [...context].sort((a, b) => b[1].total() - a[1].total()).slice(0, 22)) {
    out.push(`  após ${k} (${v.total()}): ` + v.top(8).map(([c, n]) => `${c === '(nada)' ? c : nm(c)} ${n}`).join(', '));
  }
  if (ordered.size) {
    out.push(
      '  só a ordem das cartas (fundo ou topo do deck, Vida), não contadas acima, por efeito: ' +
        ordered.top(8).map(([c, n]) => `${c === '?' ? c : nm(c)} ${n}`).join(', '),
    );
  }

  const g = [...games.values()];
  return { leader, games: g.length, wins: g.filter((r) => r.won).length, decisions: mine.length, text: out.join('\n') + '\n' };
}
