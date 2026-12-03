// Rotina semanal do pacote do meta (docs/plano-rotina-do-meta.md): no dia e na hora marcados (fuso configurável),
// o servidor gera o pacote num processo à parte, para refazer os replays sem travar as partidas em andamento.

import { spawn } from 'node:child_process';
import type { DB } from '../db';
import { cliPath } from '../paths';
import { hasMetaPack } from './store';

export interface MetaPackSchedule {
  /** Dia da semana no fuso (0 = domingo ... 6 = sábado). */
  weekday: number;
  /** Hora local do início (0..23). */
  hour: number;
  timeZone: string;
}

/** Por quantas horas depois da hora marcada a rotina ainda roda (servidor reiniciado no meio da madrugada). */
export const RUN_WINDOW_HOURS = 5;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** O dia (AAAA-MM-DD), o dia da semana e a hora de `now` no fuso dado. */
export function localParts(now: Date, timeZone: string): { date: string; weekday: number; hour: number } {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, weekday: WEEKDAYS.indexOf(get('weekday')), hour: Number(get('hour')) };
}

/** O id do pacote que está na hora de gerar, ou null fora da janela. */
export function duePackId(now: Date, s: MetaPackSchedule): string | null {
  const local = localParts(now, s.timeZone);
  return local.weekday === s.weekday && local.hour >= s.hour && local.hour < s.hour + RUN_WINDOW_HOURS ? local.date : null;
}

/** Roda o CLI do pacote num processo filho (o mesmo Node e os mesmos argumentos do servidor). Resolve com o código de saída. */
export function spawnMetaPackCli(args: string[], log: (msg: string) => void): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [...process.execArgv, cliPath('meta-pack-cli'), ...args], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    const relay = (chunk: Buffer) => {
      for (const line of String(chunk).split('\n')) if (line.trim()) log(line.trim());
    };
    child.stdout.on('data', relay);
    child.stderr.on('data', relay);
    child.on('error', (err) => {
      log(`Pacote do meta: não foi possível iniciar o processo: ${err.message}`);
      resolve(1);
    });
    child.on('close', (code) => resolve(code ?? 1));
  });
}

export interface MetaPackRunner {
  /** Há uma geração em andamento. */
  readonly running: boolean;
  /** Gera o pacote de `id` agora, se nenhum está sendo gerado. false = já havia uma geração em andamento. */
  start(id: string): boolean;
}

/** Um gerador por processo: a tarefa agendada e o botão do Dev passam pelo mesmo, e nunca rodam dois juntos. */
export function metaPackRunner(log: (msg: string) => void, run: (id: string) => Promise<number> = (id) => spawnMetaPackCli(['--id', id], log)): MetaPackRunner {
  let running = false;
  return {
    get running() {
      return running;
    },
    start(id) {
      if (running) return false;
      running = true;
      log(`Pacote do meta: gerando ${id}.`);
      void run(id)
        .then((code) => log(code === 0 ? `Pacote do meta: ${id} pronto.` : `Pacote do meta: ${id} falhou (código ${code}).`))
        .catch((err: unknown) => log(`Pacote do meta: ${id} falhou: ${err instanceof Error ? err.message : String(err)}`))
        .finally(() => {
          running = false;
        });
      return true;
    },
  };
}

/** Há um torneio público do Standard em andamento (o que entra no pacote quando encerra). */
export function tournamentRunning(db: DB): boolean {
  return Boolean(db.prepare("SELECT 1 FROM tournaments WHERE status = 'running' AND format = 'standard' AND spoilers = 0 AND chamber IS NULL AND private = 0 LIMIT 1").get());
}

/**
 * Confere de tempos em tempos se chegou a hora e o pacote do dia ainda não existe. Com um torneio ainda em andamento
 * (`busy`), espera ele encerrar; na última hora da janela gera assim mesmo. Devolve o timer (para os testes pararem).
 */
export function scheduleMetaPack(db: DB, opts: { schedule: MetaPackSchedule; runner: MetaPackRunner; now?: () => Date; tickMs?: number; busy?: () => boolean }) {
  const { schedule, runner, now = () => new Date(), tickMs = 10 * 60_000, busy = () => tournamentRunning(db) } = opts;
  /** Um pacote que falhou não é tentado de novo a cada 10 minutos: uma tentativa por dia. */
  let tried: string | null = null;
  const tick = () => {
    const at = now();
    const id = duePackId(at, schedule);
    if (!id || id === tried || hasMetaPack(db, id)) return;
    const lastHour = localParts(at, schedule.timeZone).hour >= schedule.hour + RUN_WINDOW_HOURS - 1;
    if (!lastHour && busy()) return;
    if (runner.start(id)) tried = id;
  };
  const timer = setInterval(tick, tickMs);
  timer.unref();
  return { timer, tick };
}
