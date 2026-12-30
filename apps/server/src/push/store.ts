// SQL das notificações: inscrições dos navegadores e o par de chaves VAPID do servidor.

import type { DB } from '../db';
import { generateVapidKeys, type PushTarget, type VapidKeys } from './webpush';

/** Tipos de aviso que a pessoa pode ligar ou desligar. */
export type PushCategory = 'matches' | 'tournaments' | 'friends' | 'league' | 'queue';

export interface PushSubscriptionRow extends PushTarget {
  ownerHash: string;
  userId: string | null;
  locale: string;
  matches: boolean;
  tournaments: boolean;
  /** Amigos: pedido de amizade, aceite e convite para partida. */
  friends: boolean;
  /** Liga por pontos: começo, última semana, ultrapassagens e o resultado final. */
  league: boolean;
  /** Alguém entrou na fila e procura oponente. */
  queue: boolean;
  /** Fuso do aparelho (nome IANA); null = o app ainda não informou. */
  tz: string | null;
}

type Row = {
  endpoint: string;
  p256dh: string;
  auth: string;
  owner_hash: string;
  user_id: string | null;
  locale: string;
  matches: number;
  tournaments: number;
  friends: number;
  league: number;
  queue: number;
  tz: string | null;
};

const toSub = (r: Row): PushSubscriptionRow => ({
  endpoint: r.endpoint,
  p256dh: r.p256dh,
  auth: r.auth,
  ownerHash: r.owner_hash,
  userId: r.user_id,
  locale: r.locale,
  matches: Boolean(r.matches),
  tournaments: Boolean(r.tournaments),
  friends: Boolean(r.friends),
  league: Boolean(r.league),
  queue: Boolean(r.queue),
  tz: r.tz,
});

/** Grava (ou atualiza) a inscrição de um navegador: dono, conta, idioma e avisos escolhidos. */
export function savePushSubscription(db: DB, s: PushSubscriptionRow) {
  db.prepare(
    `INSERT INTO push_subscriptions (endpoint, p256dh, auth, owner_hash, user_id, locale, matches, tournaments, friends, league, queue, tz)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, owner_hash = excluded.owner_hash,
       user_id = excluded.user_id, locale = excluded.locale, matches = excluded.matches, tournaments = excluded.tournaments, friends = excluded.friends,
       league = excluded.league, queue = excluded.queue, tz = COALESCE(excluded.tz, tz), updated_at = datetime('now')`,
  ).run(s.endpoint, s.p256dh, s.auth, s.ownerHash, s.userId, s.locale, s.matches ? 1 : 0, s.tournaments ? 1 : 0, s.friends ? 1 : 0, s.league ? 1 : 0, s.queue ? 1 : 0, s.tz);
}

export function deletePushSubscription(db: DB, endpoint: string) {
  db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(endpoint);
}

/**
 * Inscrições de um navegador ou de uma conta que querem este tipo de aviso. `null`: todas
 * (um aviso que a pessoa pediu na hora, como o da correção de um bug que ela relatou).
 */
export function pushSubscriptionsFor(
  db: DB,
  who: { ownerHash?: string | null; userIds?: string[]; everyone?: boolean },
  category: PushCategory | null,
): PushSubscriptionRow[] {
  // Aviso para todos (o começo de uma liga): só com uma categoria, que a pessoa pode desligar.
  if (who.everyone) return category ? (db.prepare(`SELECT * FROM push_subscriptions WHERE ${category} = 1`).all() as Row[]).map(toSub) : [];
  const users = [...new Set(who.userIds ?? [])];
  const where = [
    ...(who.ownerHash ? ['owner_hash = ?'] : []),
    ...(users.length ? [`user_id IN (${users.map(() => '?').join(', ')})`] : []),
  ];
  if (!where.length) return [];
  const params = [...(who.ownerHash ? [who.ownerHash] : []), ...users];
  return (
    db.prepare(`SELECT * FROM push_subscriptions WHERE (${where.join(' OR ')})${category ? ` AND ${category} = 1` : ''}`).all(...params) as Row[]
  ).map(toSub);
}

/** Intervalo mínimo entre dois avisos de gente na fila no mesmo aparelho. */
export const QUEUE_NOTICE_GAP_MS = 60 * 60_000;

/** Horário de silêncio do aviso da fila, na hora local de cada aparelho: das 22h às 8h. */
const QUIET_FROM = 22;
const QUIET_UNTIL = 8;
/** Fuso de quem ainda não informou o seu (a maior parte dos jogadores é do Brasil). */
const DEFAULT_TZ = 'America/Sao_Paulo';

/** Nome de fuso que o servidor conhece, ou null. */
export function validTimeZone(v: unknown): string | null {
  if (typeof v !== 'string' || !v || v.length > 64) return null;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: v });
    return v;
  } catch {
    return null;
  }
}

/** É horário de silêncio neste fuso? */
export function isQuietHour(now: number, tz: string | null): boolean {
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: tz ?? DEFAULT_TZ, hour: 'numeric', hourCycle: 'h23' }).format(now));
  return hour >= QUIET_FROM || hour < QUIET_UNTIL;
}

/**
 * Quem recebe agora o aviso de gente na fila: as inscrições que querem esse aviso, fora do horário de silêncio e sem
 * outro na última hora, menos as que `skip` tira (quem entrou na fila, quem já joga). As escolhidas já saem marcadas com a hora.
 */
export function takeQueueNoticeTargets(db: DB, now: number, skip: (s: PushSubscriptionRow) => boolean): PushSubscriptionRow[] {
  const rows = db.prepare('SELECT * FROM push_subscriptions WHERE queue = 1 AND queue_sent_at <= ?').all(now - QUEUE_NOTICE_GAP_MS) as Row[];
  const quiet = new Map<string | null, boolean>();
  const isQuiet = (tz: string | null) => {
    if (!quiet.has(tz)) quiet.set(tz, isQuietHour(now, tz));
    return quiet.get(tz)!;
  };
  const picked = rows.map(toSub).filter((s) => !isQuiet(s.tz) && !skip(s));
  const mark = db.prepare('UPDATE push_subscriptions SET queue_sent_at = ? WHERE endpoint = ?');
  for (const s of picked) mark.run(now, s.endpoint);
  return picked;
}

/** Par de chaves VAPID: o das variáveis de ambiente ou, sem elas, um gerado na primeira vez e guardado no banco. */
export function vapidKeys(db: DB, env: { publicKey?: string | null; privateKey?: string | null } = {}): VapidKeys {
  if (env.publicKey && env.privateKey) return { publicKey: env.publicKey, privateKey: env.privateKey };
  const row = db.prepare("SELECT value FROM server_keys WHERE name = 'vapid'").get() as { value: string } | undefined;
  if (row) return JSON.parse(row.value) as VapidKeys;
  const keys = generateVapidKeys();
  db.prepare("INSERT INTO server_keys (name, value) VALUES ('vapid', ?)").run(JSON.stringify(keys));
  return keys;
}
