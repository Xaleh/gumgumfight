// Relógio dos torneios com hora marcada (`check_in`): o check-in abre 30 minutos antes
// do início; com `auto_start`, na hora marcada o torneio começa sozinho (rodada 1 sorteada
// entre todos os inscritos e iniciada na hora; sem a opção, o organizador dá o start, mesmo
// com a hora atingida) e, assim que todas as partidas de uma rodada têm resultado, a rodada
// seguinte (ou o top cut, a próxima fase ou o encerramento) é gerada e iniciada sozinha. Nada
// além do próprio organizador desligar o início automático (`PUT /auto`) faz o torneio parar:
// relatos não resolvidos, chamados de Judge abertos e warnings à espera da decisão do
// organizador não seguram a rodada, só entram no aviso ao organizador e aos Judges de que a
// rodada saiu com pendências (o organizador pode estar jogando ou ter saído). E em
// cada rodada iniciada (`round_started_at`)
// cada jogador tem alguns minutos para entrar na sala. Quem não entra perde a partida por W.O.;
// na segunda derrota por ausência no torneio, sai dele (`NO_SHOW_LIMIT`). Se nenhum dos dois
// entra, os dois perdem (W.O. duplo). Na rodada 1, o check-in feito antes também vale como
// presença para o relógio (o Judge e o organizador podem dar o W.O. à mão a quem fez check-in
// e não entrou na sala: ver `absentSides`). Os 5 minutos são o padrão: o organizador escolhe a
// tolerância (`tolerance_min`).
//
// `tournamentTick` roda a cada poucos segundos no servidor (ver routes.ts) e é
// idempotente: cada rodada é varrida uma vez (`round_wo`) e o aviso de check-in sai uma
// vez por hora de início (`checkin_notice`).

import { type CardData, type DeckList, type FormatIssue, formatIssues, spoilerIssues, spoilerRule } from '@gumgum/engine';
import { randomInt } from 'node:crypto';
import { type DB, getCards } from '../db';
import { listReports } from '../reports/store';
import { tournamentSpoilerSet } from '../spoiler-set';
import {
  bracketOrder,
  bracketTablesOf,
  elimBestOf,
  fitBracket,
  manualFirstRound,
  type Pairing,
  sideSeed,
  singleFirstRound,
  singleNextRound,
  singleRounds,
  standings,
  swissPairings,
  swissRounds,
  type TPlayer,
} from './pairing';
import {
  allowsManualBracket,
  finishTournament,
  getTournament,
  insertRound,
  listAutomatic,
  listCalls,
  listMatches,
  listPlayers,
  listWarnings,
  markCheckInNotice,
  markRoundSwept,
  noShow,
  type RoundSpec,
  setBracket,
  startRound,
  startTournament,
  type Tournament,
  type TournamentMatch,
  type TournamentPlayer,
  unregisterPlayer,
  warningStatus,
} from './store';

/** O check-in abre este tempo antes do início. */
export const CHECK_IN_MS = 30 * 60_000;
/** Tolerância para entrar na sala em cada rodada: minutos escolhidos pelo organizador (padrão e limites). */
export const DEFAULT_TOLERANCE_MIN = 5;
export const MIN_TOLERANCE_MIN = 1;
export const MAX_TOLERANCE_MIN = 60;
export const toleranceMs = (t: Pick<Tournament, 'toleranceMin'>) => t.toleranceMin * 60_000;
/**
 * Relógio de cada jogador em cada jogo das partidas do torneio, em minutos (17.5 = 17min30s). O padrão é o
 * mesmo das filas (`TIME_BANK_MS`); o organizador pode dar um pouco mais, só entre estas opções.
 */
export const DEFAULT_CLOCK_MIN = 17.5;
export const CLOCK_OPTIONS_MIN: readonly number[] = [DEFAULT_CLOCK_MIN, 18, 19, 20];
export const clockMs = (t: Pick<Tournament, 'clockMin'>) => Math.round(t.clockMin * 60_000);
/** Passado isto da hora marcada sem começar (servidor fora do ar, por exemplo), o organizador começa à mão. */
export const AUTO_START_GRACE_MS = 60 * 60_000;

const ms = (iso: string | null) => (iso ? new Date(iso).getTime() : NaN);

/** Quando o check-in abre (ISO), ou null sem hora marcada. */
export const checkInOpensAt = (t: Pick<Tournament, 'checkIn' | 'startsAt'>): string | null =>
  t.checkIn && t.startsAt ? new Date(ms(t.startsAt) - CHECK_IN_MS).toISOString() : null;

/** O check-in está aberto agora (inscrições abertas e já passou a hora de abrir). */
export const checkInOpen = (t: Pick<Tournament, 'checkIn' | 'startsAt' | 'status'>, now: number): boolean =>
  t.checkIn && t.status === 'registration' && Boolean(t.startsAt) && now >= ms(t.startsAt) - CHECK_IN_MS;

/** Prazo para entrar na sala na rodada atual (ISO), ou null quando não há tolerância correndo (rodada ainda não iniciada). */
export const roundDeadline = (t: Pick<Tournament, 'checkIn' | 'status' | 'roundStartedAt' | 'roundSwept' | 'toleranceMin'>): string | null =>
  t.checkIn && t.status === 'running' && t.roundStartedAt && !t.roundSwept ? new Date(ms(t.roundStartedAt) + toleranceMs(t)).toISOString() : null;

/** Rodada da eliminatória: melhor de N pelo tamanho da fase (a disputa de 3º lugar segue a final e não conta como mesa da fase). */
export const elimRound = (t: Tournament, round: number, pairings: Pairing[]): RoundSpec => ({
  round,
  stage: 'elim',
  bestOf: elimBestOf(bracketTablesOf(pairings).length * 2, t),
  pairings,
});

/**
 * O número do cabeça de chave de cada jogador na eliminatória (o 1 é o mais alto); vazio antes de ela
 * começar. Eliminação simples: a vaga na chave (sorteada, ou a que o organizador montou; com `bracketSides`,
 * cada metade da chave tem a sua numeração). Top cut: a colocação no suíço entre os classificados.
 */
export function elimSeeds(t: Pick<Tournament, 'structure' | 'bracketSides'>, players: TPlayer[], matches: TournamentMatch[]): Map<string, number> {
  const first = matches.find((m) => m.stage === 'elim');
  if (!first) return new Map();
  const tables = matches.filter((m) => m.stage === 'elim' && m.round === first.round && !m.third);
  if (t.structure === 'single') return new Map(players.map((p) => [p.userId, sideSeed(p.seed, tables.length * 2, t.bracketSides)]));
  const cut = new Set(tables.flatMap((m) => [m.p1, m.p2]));
  const ranked = standings(players, matches.filter((m) => m.stage === 'swiss')).filter((s) => cut.has(s.userId));
  return new Map(ranked.map((s, i) => [s.userId, i + 1]));
}

/**
 * O que impede a lista congelada de valer no torneio em `at` (formato e spoilers); null = vale.
 * Spoilers: sem a opção, nenhum; com ela, só os da próxima coleção a ser lançada (`tournamentSpoilerSet`).
 */
export function deckIssue(
  db: DB,
  deck: DeckList,
  t: Pick<Tournament, 'format' | 'spoilers'> & Partial<Pick<Tournament, 'spoilerSet' | 'status'>>,
  at: Date,
): FormatIssue | null {
  const ids = [deck.leader, ...deck.cards.map((c) => c.id)];
  const cards = new Map(getCards(db, ids).map((c) => [c.id, c as CardData]));
  const issue = formatIssues(deck, t.format, at, cards)[0];
  const rule = spoilerRule(t);
  if (issue || rule === 'all') return issue ?? null;
  return spoilerIssues(deck, cards, rule, tournamentSpoilerSet(db, t))[0] ?? null;
}

/**
 * Inscritos cujo deck (a lista congelada na inscrição) não vale mais no torneio em `at`: uma
 * carta banida com data marcada (ou incluída na lista depois da inscrição), ou um spoiler de
 * outra coleção que não a próxima a ser lançada (inscrições de antes da regra).
 */
export function staleDecks(db: DB, t: Pick<Tournament, 'format' | 'spoilers'> & Partial<Pick<Tournament, 'spoilerSet' | 'status'>>, players: TournamentPlayer[], at: Date): TournamentPlayer[] {
  return players.filter((p) => deckIssue(db, p.deck, t, at) !== null);
}

/**
 * Fecha as inscrições, sorteia a ordem e gera a primeira rodada. Exige pelo menos 2 inscritos.
 * Com spoilers, grava a coleção aceita (a próxima a ser lançada agora): ela fica no histórico.
 * Com a chave montada pelo organizador (torneio privado em eliminação simples), não há sorteio: vale a
 * chave, ajustada a quem está inscrito agora (ver `fitBracket`), e cada jogador fica com o número de cabeça de
 * chave da vaga que ocupa (o da numeração única de `bracketOrder`, como na chave sorteada).
 */
export function beginTournament(db: DB, t: Tournament, players: TournamentPlayer[], at: string) {
  const spoilerSet = tournamentSpoilerSet(db, t);
  if (t.bracket && allowsManualBracket(t)) {
    const slots = fitBracket(t.bracket, players.map((p) => p.userId));
    // A chave que valeu fica gravada (os inscritos podem ter mudado depois de o organizador salvar).
    setBracket(db, t.id, slots);
    const numbers = bracketOrder(slots.length);
    const seeds: Array<string | null> = slots.map(() => null);
    slots.forEach((id, i) => (seeds[numbers[i] - 1] = id));
    startTournament(db, t.id, seeds, singleRounds(players.length), elimRound(t, 1, manualFirstRound(slots)), at, spoilerSet);
    return;
  }
  // Embaralha (Fisher-Yates) para sortear a ordem dos cabeças de chave e da 1ª rodada.
  const order = players.map((p) => p.userId);
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const seeded = players.map((p) => ({ ...p, seed: order.indexOf(p.userId) + 1 }));
  if (t.structure === 'swiss') {
    const rounds = t.rounds ?? swissRounds(players.length);
    startTournament(db, t.id, order, rounds, { round: 1, stage: 'swiss', bestOf: t.swissBestOf, pairings: swissPairings(seeded, []) }, at, spoilerSet);
  } else {
    startTournament(db, t.id, order, singleRounds(players.length), elimRound(t, 1, singleFirstRound(seeded)), at, spoilerSet);
  }
}

/** Todas as partidas da rodada atual têm resultado. */
export const roundComplete = (t: Pick<Tournament, 'round'>, matches: TournamentMatch[]) => matches.filter((m) => m.round === t.round).every((m) => m.result);

/** Próximo passo depois da rodada atual: outra rodada do suíço, o top cut, a próxima fase ou o fim. */
export function nextStep(t: Tournament, players: TournamentPlayer[], matches: TournamentMatch[]): 'swiss' | 'cut' | 'elim' | 'finish' {
  // A disputa de 3º lugar fica na rodada da final e não é mesa da chave.
  const current = bracketTablesOf(matches.filter((m) => m.round === t.round));
  const active = players.filter((p) => !p.dropped).length;
  if (current[0]?.stage === 'elim') return current.length <= 1 ? 'finish' : 'elim';
  if (t.round < (t.rounds ?? 0) && active >= 2) return 'swiss';
  return t.topCut && active >= 2 ? 'cut' : 'finish';
}

/** Jogadores com decisão de warnings pendente (atingiram o limite e o organizador ainda não decidiu manter ou eliminar). */
export function pendingWarnings(db: DB, t: Tournament, players: TournamentPlayer[]): TournamentPlayer[] {
  if (t.maxWarnings === null) return [];
  const all = listWarnings(db, t.id);
  return players.filter((p) => warningStatus(t, p, all.filter((w) => w.userId === p.userId)).pending);
}

/**
 * Com a rodada atual completa: gera a próxima rodada (do suíço, o top cut ou a próxima fase da chave) ou
 * encerra o torneio. Devolve o passo dado (`elim` sem ninguém para avançar, por W.O. duplo nas mesas que
 * restavam, também encerra). Não confere se a rodada está completa nem os warnings: ver `nextStep` e
 * `pendingWarnings`.
 */
export function advanceRound(db: DB, t: Tournament, players: TournamentPlayer[], matches: TournamentMatch[], at: string): 'swiss' | 'cut' | 'elim' | 'finish' {
  const step = nextStep(t, players, matches);
  const round = t.round + 1;
  if (step === 'swiss') {
    insertRound(db, t.id, { round, stage: 'swiss', bestOf: t.swissBestOf, pairings: swissPairings(players, matches) }, at);
  } else if (step === 'cut') {
    // Os melhores do suíço (quem desistiu fica de fora), semeados pela classificação.
    const ranked = standings(players, matches).filter((s) => !s.dropped);
    const cut = ranked.slice(0, Math.min(t.topCut!, ranked.length)).map((s, i) => ({ userId: s.userId, seed: i + 1, dropped: false }));
    insertRound(db, t.id, elimRound(t, round, singleFirstRound(cut)), at);
  } else if (step === 'elim') {
    const pairings = singleNextRound(players, matches.filter((m) => m.round === t.round), t.thirdPlace);
    // Sem ninguém para avançar (W.O. duplo nas mesas que restavam): acabou.
    if (pairings.length) insertRound(db, t.id, elimRound(t, round, pairings), at);
    else finishTournament(db, t.id);
  } else finishTournament(db, t.id);
  return step;
}

/** Pendências do torneio no início automático: relatos não resolvidos, chamados de Judge abertos e warnings à espera de decisão. */
export interface AutoPending {
  /** Relatos dos jogadores (e chamados de ajuste) deste torneio ainda não resolvidos. */
  reports: number;
  /** Chamados de Judge ainda abertos. */
  calls: number;
  /** Quem atingiu o limite de warnings e espera a decisão do organizador. */
  warnings: string[];
}

/**
 * O que o organizador tem a resolver no torneio (null = nada). Não segura a rodada seguinte do início
 * automático: só vai no aviso de que ela saiu com pendências. Os relatos e os chamados são conferidos no
 * torneio inteiro (um problema relatado numa rodada passada ainda pode mudar um resultado).
 */
export function autoPending(db: DB, t: Tournament, players: TournamentPlayer[]): AutoPending | null {
  const pending: AutoPending = {
    reports: listReports(db, { tournamentId: t.id, status: 'open' }).length,
    calls: listCalls(db, t.id).filter((c) => !c.resolvedAt).length,
    warnings: pendingWarnings(db, t, players).map((p) => p.name),
  };
  return pending.reports || pending.calls || pending.warnings.length ? pending : null;
}

/**
 * Lados ausentes de uma partida pendente da rodada atual (vazio = ninguém falta ou a série já começou).
 * `strict`: só conta quem entrou na sala; o check-in da rodada 1 não vale como presença (é a conta do
 * W.O. dado à mão pelo Judge ou pelo organizador, e do filtro "falta jogador" do lobby).
 */
export function absentSides(t: Tournament, m: TournamentMatch, players: TournamentPlayer[], strict = false): Array<'p1' | 'p2'> {
  if (!m.p2 || m.result || m.wins[0] + m.wins[1] > 0) return [];
  const checked = (userId: string) => !strict && t.round === 1 && Boolean(players.find((p) => p.userId === userId)?.checkedInAt);
  const out: Array<'p1' | 'p2'> = [];
  if (!m.entered[0] && !checked(m.p1)) out.push('p1');
  if (!m.entered[1] && !checked(m.p2)) out.push('p2');
  return out;
}

/** Quem vence a partida por W.O. dos lados `absent` (null = W.O. duplo). */
export const noShowWinner = (m: Pick<TournamentMatch, 'p1' | 'p2'>, absent: Array<'p1' | 'p2'>): string | null =>
  absent.length === 1 ? (absent[0] === 'p1' ? m.p2 : m.p1) : null;

export interface TickResult {
  started: string[];
  /** Inscrições canceladas no início automático porque o deck não valia mais no formato. */
  removed: Array<{ tournamentId: string; userIds: string[] }>;
  /** Torneios cujo check-in acabou de abrir (o aviso por notificação sai uma vez por hora de início). */
  checkIns: string[];
  /** Partidas decididas por W.O., por torneio (`removed`: quem saiu do torneio pela segunda ausência). */
  noShows: Array<{ tournamentId: string; matchId: number; absent: Array<'p1' | 'p2'>; removed: string[] }>;
  /**
   * Rodadas geradas e iniciadas sozinhas (`finished`: em vez de rodada nova, o torneio encerrou). `pending`: o que
   * ficou para o organizador resolver quando a rodada saiu (relatos, chamados, warnings), para o aviso.
   */
  advanced: Array<{ tournamentId: string; round: number; step: 'swiss' | 'cut' | 'elim' | 'finish'; finished: boolean; pending?: AutoPending }>;
}

/**
 * Um passo do relógio: começa os torneios com início automático cuja hora chegou (a rodada 1
 * já sai iniciada: `round_started_at`), gera e inicia a rodada seguinte dos torneios com início
 * automático cuja rodada terminou (mesmo com relatos, chamados ou warnings pendentes) e dá W.O. a
 * quem não entrou na sala dentro da tolerância da rodada iniciada. `closeRoom`: fecha a sala em
 * espera de uma partida decidida (`winner`: quem venceu por W.O.; null no W.O. duplo).
 */
export function tournamentTick(db: DB, now: number, closeRoom?: (roomId: string, winner: string | null) => void): TickResult {
  const result: TickResult = { started: [], removed: [], checkIns: [], noShows: [], advanced: [] };
  for (const t of listAutomatic(db)) {
    if (t.status === 'registration') {
      if (t.startsAt && checkInOpen(t, now) && t.checkInNotice !== t.startsAt && now < ms(t.startsAt)) {
        markCheckInNotice(db, t.id, t.startsAt);
        result.checkIns.push(t.id);
      }
      const start = ms(t.startsAt);
      if (!t.autoStart || Number.isNaN(start) || now < start || now - start > AUTO_START_GRACE_MS) continue;
      // Deck que deixou de valer (banimento com data, spoiler de outra coleção) não joga: a inscrição é cancelada.
      // No início à mão, o organizador é avisado antes e decide (ver a rota /start).
      const stale = staleDecks(db, t, listPlayers(db, t.id), new Date(now));
      for (const p of stale) unregisterPlayer(db, t.id, p.userId);
      if (stale.length) result.removed.push({ tournamentId: t.id, userIds: stale.map((p) => p.userId) });
      const players = listPlayers(db, t.id);
      if (players.length < 2) continue;
      const at = new Date(now).toISOString();
      beginTournament(db, t, players, at);
      // Sem o organizador para dar o start, a rodada 1 começa na hora.
      startRound(db, t.id, at);
      result.started.push(t.id);
      continue;
    }
    if (t.status !== 'running') continue;
    if (t.autoStart) {
      const matches = listMatches(db, t.id);
      if (roundComplete(t, matches)) {
        const players = listPlayers(db, t.id);
        // Pendências não seguram a rodada (só desligar o início automático faz isso): vão no aviso ao organizador.
        const pending = autoPending(db, t, players);
        const at = new Date(now).toISOString();
        const step = advanceRound(db, t, players, matches, at);
        const after = getTournament(db, t.id)!;
        // Sem o organizador para dar o start, a rodada gerada começa na hora.
        if (after.status === 'running') startRound(db, t.id, at);
        result.advanced.push({ tournamentId: t.id, round: after.round, step, finished: after.status === 'finished', ...(pending ? { pending } : {}) });
        continue;
      }
    }
    if (t.roundSwept || !t.roundStartedAt || now < ms(t.roundStartedAt) + toleranceMs(t)) continue;
    const players = listPlayers(db, t.id);
    for (const m of listMatches(db, t.id).filter((x) => x.round === t.round)) {
      const absent = absentSides(t, m, players);
      if (!absent.length) continue;
      if (m.roomId) closeRoom?.(m.roomId, noShowWinner(m, absent));
      const removed = noShow(db, t.id, m, absent);
      result.noShows.push({ tournamentId: t.id, matchId: m.id, absent, removed });
    }
    markRoundSwept(db, t.id);
  }
  return result;
}
