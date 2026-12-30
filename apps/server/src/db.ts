// Banco local SQLite (arquivo único, sem custo de serviço externo).
// Usa o SQLite embutido no Node (`node:sqlite`): nenhum módulo nativo para
// compilar ou baixar, então funciona igual no Windows, Linux e macOS.
// Toda a SQL fica aqui, em stats/store.ts (consultas das estatísticas), em
// auth/store.ts (contas e sessões), em tournaments/store.ts (torneios) e em
// push/store.ts (notificações); se um dia for preciso migrar para Postgres, só esses
// arquivos mudam.

import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { type CardArt, type CardData, type DeckList, fixCard, needsManual } from '@gumgum/engine';
import { DatabaseSync } from 'node:sqlite';
import { artId, baseCardId, imageOfOtherCard } from './optcgapi';
import { migrateDeckVersions, recordDeckVersion } from './decks/versions';
import { DB_PATH } from './paths';
import { migrateSealed } from './sealed/store';
import { migrateMetaPacks } from './meta/store';
import { migrateGuideReviews } from './meta/reviews';
import { migrateMonitor } from './monitor/store';
import { migrateCrews } from './crews/store';
import { migrateLeagues } from './leagues/store';

export type DB = DatabaseSync;

export function openDb(path = DB_PATH): DB {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  // busy_timeout: com outro processo escrevendo no mesmo arquivo (as ferramentas de linha de comando, os testes de
  // ponta a ponta), espera a vez em vez de falhar na hora com "database is locked".
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  migrate(db);
  return db;
}

/** Bancos com uma transação aberta: uma `transaction` dentro de outra só roda a função (vale a de fora). */
const inTransaction = new WeakSet<DB>();

export function transaction<T>(db: DB, fn: () => T): T {
  if (inTransaction.has(db)) return fn();
  db.exec('BEGIN');
  inTransaction.add(db);
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  } finally {
    inTransaction.delete(db);
  }
}

function migrate(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cards (
      id          TEXT PRIMARY KEY,
      set_code    TEXT,
      name        TEXT NOT NULL,
      category    TEXT NOT NULL,
      data        TEXT NOT NULL,          -- JSON no formato CardData
      provisional INTEGER NOT NULL DEFAULT 0,
      source      TEXT NOT NULL DEFAULT 'fixture',
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS cards_set ON cards(set_code);

    -- Imagens copiadas para a CDN própria (card-cdn/): endereço de origem -> objeto no bucket.
    CREATE TABLE IF NOT EXISTS card_images (
      source_url   TEXT PRIMARY KEY,
      object_key   TEXT NOT NULL,
      hash         TEXT NOT NULL,
      lang         TEXT NOT NULL,
      content_type TEXT NOT NULL,
      bytes        INTEGER NOT NULL,
      created_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Imagens que vieram por fora (card-cdn/local.ts, --images-from): objeto no bucket -> carta e arte.
    CREATE TABLE IF NOT EXISTS card_local_images (
      object_key   TEXT PRIMARY KEY,
      card_id      TEXT NOT NULL,
      art_id       TEXT NOT NULL,
      lang         TEXT NOT NULL,
      hash         TEXT NOT NULL,
      main         INTEGER NOT NULL DEFAULT 0,  -- 1 = impressão base (vira a imagem da carta sem imagem)
      label        TEXT,
      content_type TEXT NOT NULL,
      bytes        INTEGER NOT NULL,
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS card_local_images_card ON card_local_images(card_id);

    -- Impressões vistas nas listas oficiais da Bandai (card-cdn/official.ts) e quando cada coleção foi consultada.
    CREATE TABLE IF NOT EXISTS card_official_images (
      card_id   TEXT NOT NULL,
      variant   TEXT NOT NULL,
      region    TEXT NOT NULL,
      lang      TEXT NOT NULL,
      image_url TEXT NOT NULL,
      label     TEXT,
      PRIMARY KEY (card_id, variant, region)
    );
    CREATE TABLE IF NOT EXISTS card_official_checks (
      region     TEXT NOT NULL,
      series     TEXT NOT NULL,
      checked_at TEXT NOT NULL,
      PRIMARY KEY (region, series)
    );
    -- Coleções que viraram oficiais pela lista oficial da Bandai no dia do lançamento, antes de a
    -- optcgapi as publicar: a sincronização continua procurando na API e sai daqui quando acha.
    CREATE TABLE IF NOT EXISTS set_releases (
      set_code    TEXT PRIMARY KEY,
      source      TEXT NOT NULL,
      released_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS decks (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      leader     TEXT NOT NULL,
      cards      TEXT NOT NULL,           -- JSON: [{ id, count }]
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS matches (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      seed       INTEGER NOT NULL,
      mode       TEXT NOT NULL,
      deck0      TEXT NOT NULL,
      deck1      TEXT NOT NULL,
      winner     INTEGER,
      turns      INTEGER,
      reason     TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Traduções revisadas manualmente (têm prioridade sobre a tradução automática).
    CREATE TABLE IF NOT EXISTS card_translations (
      card_id    TEXT NOT NULL,
      lang       TEXT NOT NULL,
      text       TEXT NOT NULL,
      trigger    TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (card_id, lang)
    );
  `);
  // Colunas adicionadas depois da primeira versão.
  const cols = (db.prepare('PRAGMA table_info(cards)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  // raw: resposta original da API, para poder remapear sem baixar de novo.
  if (!cols.includes('raw')) db.exec('ALTER TABLE cards ADD COLUMN raw TEXT');
  // added_at: quando a carta entrou no banco pela primeira vez (as regravações não mexem nela). NULL = carta que já
  // estava aqui antes desta coluna, de data desconhecida. É por ela que se sabe qual spoiler é novo (`recentSpoilers`).
  if (!cols.includes('added_at')) db.exec('ALTER TABLE cards ADD COLUMN added_at TEXT');
  const deckCols = (db.prepare('PRAGMA table_info(decks)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!deckCols.includes('kind')) db.exec("ALTER TABLE decks ADD COLUMN kind TEXT NOT NULL DEFAULT 'builtin'");
  // arts: JSON { número da carta: arte alternativa } (fora de `cards`, para não mudar o deck nas estatísticas).
  if (!deckCols.includes('arts')) db.exec('ALTER TABLE decks ADD COLUMN arts TEXT');
  // Dono do deck: SHA-256 do código do navegador (nunca o código em si) ou
  // "user:<id>" quando o deck pertence a uma conta (ver auth/store.ts).
  if (!deckCols.includes('owner_hash')) db.exec('ALTER TABLE decks ADD COLUMN owner_hash TEXT');
  // deck_group: 'meta' para os decks prontos de data/decks/meta (os decks do meta global, com guia e perfil
  // para o Bot do Time); null para os Starter Decks e os decks de jogadores.
  if (!deckCols.includes('deck_group')) db.exec('ALTER TABLE decks ADD COLUMN deck_group TEXT');
  migrateStats(db);
  migrateAuth(db);
  migratePush(db);
  migrateFriends(db);
  migrateTournaments(db);
  migrateTickets(db);
  migrateCardIds(db);
  migrateSupport(db);
  migrateTutorial(db);
  migrateDaily(db);
  migrateSealed(db);
  migrateMetaPacks(db);
  migrateGuideReviews(db);
  migratePartners(db);
  migrateEngineTexts(db);
  migrateCardGaps(db);
  migrateDecks(db);
  migrateGlobalStats(db);
  migrateTeam(db);
  // Depois das estatísticas e do Bot do Time: as partidas antigas recuperam o nível do bot das notas e relatórios.
  migrateBotLevel(db);
  // Bandos e liga por pontos (roadmap E5): depois das contas, dos torneios e das estatísticas, que eles referenciam.
  migrateCrews(db);
  migrateLeagues(db);
}

/**
 * O nível do bot da partida (`matches.bot_level`: easy, normal, hard ou team; vazio nas partidas sem bot), para o
 * placar do Bot do Time contra o Time (D18). Antes dele o nível só ficava nas notas e nos relatórios da partida.
 * Ao criar a coluna, as partidas antigas recebem o nível de onde ele dá para saber sem adivinhar: as partidas de
 * torneio com bot (a Sala do Tempo, que sempre joga com o `team`) e as que receberam nota, marcação ou relatório
 * com o nível.
 */
function migrateBotLevel(db: DB) {
  const cols = (db.prepare('PRAGMA table_info(matches)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!cols.includes('bot_level')) {
    db.exec(`
      ALTER TABLE matches ADD COLUMN bot_level TEXT;
      UPDATE matches SET bot_level = 'team'
        WHERE queue = 'tournament' AND EXISTS (SELECT 1 FROM match_seats s WHERE s.match_id = matches.id AND s.controller = 'bot');
      UPDATE matches SET bot_level = COALESCE(
          (SELECT bot_level FROM bot_feedback f WHERE f.match_id = matches.id AND f.bot_level IS NOT NULL ORDER BY f.id DESC LIMIT 1),
          (SELECT bot_level FROM bot_reports r WHERE r.match_id = matches.id AND r.bot_level IS NOT NULL ORDER BY r.id DESC LIMIT 1))
        WHERE bot_level IS NULL AND id IN (SELECT match_id FROM bot_feedback UNION SELECT match_id FROM bot_reports);
    `);
  }
  db.exec('CREATE INDEX IF NOT EXISTS matches_bot_level ON matches(bot_level, created_at)');
}

/**
 * Meta global (stats/global.ts): o último JSON normalizado de cada fila do TCG Matchmaking e
 * um resumo diário dos Líderes, para a tendência. O sync regrava a fila inteira; o histórico
 * tem uma linha por fila e dia.
 */
/**
 * Bot do Time (docs/plano-bot-time.md): as correções que o Time envia sobre as jogadas do bot. Cada linha é
 * uma marcação ("nesta jogada ele deveria ter feito X") ou a nota da partida (1 a 5). A marcação guarda a
 * visão do bot na posição (refeita do replay), a jogada que ele fez e a esperada: é a matéria-prima de um
 * teste de posição (`packages/engine/test/bot-positions.test.ts`).
 */
function migrateTeam(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bot_feedback (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id     INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      user_id      TEXT NOT NULL REFERENCES users(id),
      kind         TEXT NOT NULL,                 -- mark | rating
      bot_level    TEXT,                          -- nível do bot na partida (team, hard…)
      bot_seat     INTEGER,                       -- assento do bot
      bot_deck     TEXT,                          -- deck do bot (decks.id, quando se sabe)
      leader       TEXT,                          -- Líder do bot (número da carta)
      opp_leader   TEXT,                          -- Líder do jogador
      action_index INTEGER,                       -- marcação: posição da jogada no replay
      turn         INTEGER,
      bot_action   TEXT,                          -- marcação: a jogada do bot (JSON, por números de carta)
      expected     TEXT,                          -- marcação: o que ele deveria ter feito (JSON Choice ou texto)
      position     TEXT,                          -- marcação: a visão do bot na posição (JSON, sem o histórico)
      rating       INTEGER,                       -- nota: 1 a 5
      comment      TEXT,
      status       TEXT NOT NULL DEFAULT 'open',  -- open | test | fixed | dismissed
      note         TEXT,                          -- resposta de quem tratou
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at  TEXT,
      resolved_by  TEXT
    );
    CREATE INDEX IF NOT EXISTS bot_feedback_status ON bot_feedback(status, created_at);
    CREATE INDEX IF NOT EXISTS bot_feedback_match ON bot_feedback(match_id);

    -- Guia e perfil de um deck do meta salvos pela tela "Bot do Time" (por cima dos arquivos de data/decks/meta,
    -- que são a semente e o que vai para o repositório). Sobrevivem ao deploy, que troca a pasta data/.
    CREATE TABLE IF NOT EXISTS meta_profiles (
      deck_id    TEXT PRIMARY KEY,
      guide      TEXT,
      profile    TEXT,
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Relatório de uma partida contra o Bot do Time: o texto que a mesa monta com as jogadas marcadas como erradas
    -- (e a nota e o comentário), pronto para ir num pacote com o guia, o perfil e o replay.
    CREATE TABLE IF NOT EXISTS bot_reports (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id   INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      user_id    TEXT NOT NULL REFERENCES users(id),
      bot_level  TEXT,
      bot_deck   TEXT,                    -- deck do bot (decks.id)
      leader     TEXT,                    -- Líder do bot
      opp_leader TEXT,                    -- Líder do jogador
      rating     INTEGER,                 -- 1 a 5 (opcional)
      marks      INTEGER NOT NULL,        -- jogadas marcadas como erradas
      report     TEXT NOT NULL,           -- o relatório (markdown)
      used_at    TEXT,                    -- já foi usado para melhorar o bot (enviado ao Claude)
      used_by    TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS bot_reports_created ON bot_reports(created_at);
  `);
  // step: qual passo da linha do bot foi marcado como errado (0 = o primeiro); a posição é a do começo da linha.
  const cols = (db.prepare('PRAGMA table_info(bot_feedback)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!cols.includes('step')) db.exec('ALTER TABLE bot_feedback ADD COLUMN step INTEGER');
}

function migrateGlobalStats(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS global_stats_queues (
      queue         TEXT PRIMARY KEY,         -- chave da fila na API (lw, lw_eastern...)
      name          TEXT NOT NULL,            -- nome da fila na API
      sort          INTEGER NOT NULL,         -- ordem na lista da API
      last_modified TEXT,                     -- lastModified do JSON na API
      fetched_at    TEXT NOT NULL,            -- quando foi baixado
      body          TEXT NOT NULL             -- JSON GlobalSnapshot (Líderes e matchups)
    );
    CREATE TABLE IF NOT EXISTS global_stats_history (
      queue TEXT NOT NULL,
      day   TEXT NOT NULL,                    -- AAAA-MM-DD (UTC)
      body  TEXT NOT NULL,                    -- JSON [[leader, games, wins], ...]
      PRIMARY KEY (queue, day)
    );
  `);
}

/**
 * Favoritos (por conta ou, sem login, por navegador) e limpeza: deck sem Líder não
 * fica salvo (o construtor não deixa mais salvar; os antigos são apagados aqui).
 */
function migrateDecks(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS deck_favorites (
      owner_hash TEXT NOT NULL,
      deck_id    TEXT NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (owner_hash, deck_id)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS seats_deck ON match_seats(deck_id);
  `);
  db.exec("DELETE FROM decks WHERE kind = 'user' AND trim(leader) = ''");
  migrateDeckVersions(db);
  migrateMonitor(db);
}

/**
 * Texto para o motor (card-engine-texts.ts): redação que o leitor entende, escrita pelo Dev, usada
 * no lugar do texto oficial só para montar as habilidades. `base_key` é o hash do texto oficial
 * quando foi escrito: se o oficial mudar (errata, fonte nova), o texto para o motor deixa de valer
 * até o Dev revisar. O histórico guarda cada gravação e remoção, com quem fez.
 */
function migrateEngineTexts(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS card_engine_texts (
      card_id     TEXT PRIMARY KEY,
      text        TEXT NOT NULL,
      trigger     TEXT,
      base_key    TEXT NOT NULL,
      author_id   TEXT,
      author_name TEXT,
      updated_at  TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS card_engine_text_history (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      card_id     TEXT NOT NULL,
      action      TEXT NOT NULL,        -- set | remove
      text        TEXT,
      trigger     TEXT,
      base_key    TEXT,
      author_id   TEXT,
      author_name TEXT,
      at          TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS card_engine_text_history_card ON card_engine_text_history(card_id, id);
  `);
}

export interface EngineTextRow {
  cardId: string;
  text: string;
  trigger: string | null;
  baseKey: string;
  authorName: string | null;
  updatedAt: string;
}

export interface EngineTextHistoryRow {
  action: 'set' | 'remove';
  text: string | null;
  trigger: string | null;
  authorName: string | null;
  at: string;
}

export function listEngineTexts(db: DB): EngineTextRow[] {
  const rows = db.prepare('SELECT card_id, text, trigger, base_key, author_name, updated_at FROM card_engine_texts ORDER BY card_id').all() as unknown as Array<{
    card_id: string;
    text: string;
    trigger: string | null;
    base_key: string;
    author_name: string | null;
    updated_at: string;
  }>;
  return rows.map((r) => ({ cardId: r.card_id, text: r.text, trigger: r.trigger, baseKey: r.base_key, authorName: r.author_name, updatedAt: r.updated_at }));
}

export function getEngineText(db: DB, cardId: string): EngineTextRow | null {
  return listEngineTexts(db).find((r) => r.cardId === cardId) ?? null;
}

/** Grava (ou troca) o texto para o motor de uma carta, com o hash do texto oficial de agora. */
export function setEngineText(
  db: DB,
  e: { cardId: string; text: string; trigger: string | null; baseKey: string; author: { id: string; name: string | null } },
  now = new Date(),
) {
  const at = now.toISOString();
  transaction(db, () => {
    db.prepare(`
      INSERT INTO card_engine_texts (card_id, text, trigger, base_key, author_id, author_name, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(card_id) DO UPDATE SET text = excluded.text, trigger = excluded.trigger, base_key = excluded.base_key,
        author_id = excluded.author_id, author_name = excluded.author_name, updated_at = excluded.updated_at
    `).run(e.cardId, e.text, e.trigger, e.baseKey, e.author.id, e.author.name, at);
    db.prepare(
      "INSERT INTO card_engine_text_history (card_id, action, text, trigger, base_key, author_id, author_name, at) VALUES (?, 'set', ?, ?, ?, ?, ?, ?)",
    ).run(e.cardId, e.text, e.trigger, e.baseKey, e.author.id, e.author.name, at);
  });
}

/** Apaga o texto para o motor (a carta volta a ser lida pelo texto oficial). false = não havia. */
export function removeEngineText(db: DB, cardId: string, author: { id: string; name: string | null }, now = new Date()): boolean {
  let removed = false;
  transaction(db, () => {
    removed = Number(db.prepare('DELETE FROM card_engine_texts WHERE card_id = ?').run(cardId).changes) > 0;
    if (removed) {
      db.prepare("INSERT INTO card_engine_text_history (card_id, action, author_id, author_name, at) VALUES (?, 'remove', ?, ?, ?)").run(
        cardId,
        author.id,
        author.name,
        now.toISOString(),
      );
    }
  });
  return removed;
}

export function engineTextHistory(db: DB, cardId: string, limit = 20): EngineTextHistoryRow[] {
  const rows = db
    .prepare('SELECT action, text, trigger, author_name, at FROM card_engine_text_history WHERE card_id = ? ORDER BY id DESC LIMIT ?')
    .all(cardId, limit) as unknown as Array<{ action: 'set' | 'remove'; text: string | null; trigger: string | null; author_name: string | null; at: string }>;
  return rows.map((r) => ({ action: r.action, text: r.text, trigger: r.trigger, authorName: r.author_name, at: r.at }));
}

/**
 * Cartas com efeito que o leitor não entende (⚙), para o aviso de "novas" ao Dev (card-gaps.ts):
 * `text_key` é o hash do texto quando a carta entrou na lista (texto novo = carta nova de novo) e
 * `reviewed_at`, quando o Dev marcou como vista. Num banco que já tinha cartas, as ⚙ de antes da
 * tabela entram como vistas: só as que chegarem depois são novas.
 */
function migrateCardGaps(db: DB) {
  const existed = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'card_gaps'").get();
  db.exec(`
    CREATE TABLE IF NOT EXISTS card_gaps (
      card_id     TEXT PRIMARY KEY,
      text_key    TEXT NOT NULL,
      first_seen  TEXT NOT NULL,
      reviewed_at TEXT
    );
  `);
  if (!existed) recordCardGaps(db, { reviewed: true });
}

/** Hash do texto oficial (texto e [Trigger], depois das correções e da errata). */
export const officialTextKey = (c: Pick<CardData, 'text' | 'trigger'>) =>
  createHash('sha1').update(`${c.text ?? ''}\u0000${c.trigger ?? ''}`).digest('hex').slice(0, 16);

/**
 * Atualiza a lista das cartas ⚙ com o banco atual: carta ⚙ que não estava (ou cujo texto mudou)
 * entra como nova; carta que deixou de ser ⚙ (ou sumiu) sai. Roda ao subir o servidor, depois
 * da sincronização dos spoilers e do `cards:import`. `reviewed`: entram já como vistas.
 */
export function recordCardGaps(db: DB, opts: { reviewed?: boolean; now?: Date } = {}): { added: number; removed: number } {
  const at = (opts.now ?? new Date()).toISOString();
  const known = new Map(
    (db.prepare('SELECT card_id, text_key FROM card_gaps').all() as unknown as Array<{ card_id: string; text_key: string }>).map((r) => [r.card_id, r.text_key]),
  );
  const put = db.prepare(`
    INSERT INTO card_gaps (card_id, text_key, first_seen, reviewed_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(card_id) DO UPDATE SET text_key = excluded.text_key, first_seen = excluded.first_seen, reviewed_at = excluded.reviewed_at
  `);
  const del = db.prepare('DELETE FROM card_gaps WHERE card_id = ?');
  let added = 0;
  let removed = 0;
  transaction(db, () => {
    const gaps = new Set<string>();
    for (const c of listCards(db)) {
      if (!needsManual(c)) continue;
      gaps.add(c.id);
      const key = officialTextKey(c);
      if (known.get(c.id) === key) continue;
      put.run(c.id, key, at, opts.reviewed ? at : null);
      added++;
    }
    for (const id of known.keys()) {
      if (gaps.has(id)) continue;
      del.run(id);
      removed++;
    }
  });
  return { added, removed };
}

export interface CardGapRow {
  cardId: string;
  firstSeen: string;
  reviewedAt: string | null;
}

export function listCardGaps(db: DB): Map<string, CardGapRow> {
  const rows = db.prepare('SELECT card_id, first_seen, reviewed_at FROM card_gaps').all() as unknown as Array<{
    card_id: string;
    first_seen: string;
    reviewed_at: string | null;
  }>;
  return new Map(rows.map((r) => [r.card_id, { cardId: r.card_id, firstSeen: r.first_seen, reviewedAt: r.reviewed_at }]));
}

/** Marca como vistas as cartas novas (todas, ou só `ids`). Devolve quantas mudaram. */
export function markCardGapsReviewed(db: DB, ids?: string[], now = new Date()): number {
  const at = now.toISOString();
  if (!ids) return Number(db.prepare('UPDATE card_gaps SET reviewed_at = ? WHERE reviewed_at IS NULL').run(at).changes);
  const mark = db.prepare('UPDATE card_gaps SET reviewed_at = ? WHERE card_id = ? AND reviewed_at IS NULL');
  let n = 0;
  transaction(db, () => {
    for (const id of ids) n += Number(mark.run(at, id).changes);
  });
  return n;
}

/**
 * API para parceiros (ver partners/): tokens de acesso que agem em nome de uma conta
 * (pessoais ou do OAuth), os clientes OAuth cadastrados e os codes do fluxo de autorização.
 * Dos tokens, codes e segredos só o sha256 fica no banco (como as sessões).
 */
function migratePartners(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS api_tokens (
      id           TEXT PRIMARY KEY,          -- 'tk-' + 12 hex, mostrado na tela
      token_hash   TEXT NOT NULL UNIQUE,      -- sha256(token) em hex
      user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      client_id    TEXT,                      -- NULL = token pessoal; senão oauth_clients.id
      kind         TEXT NOT NULL,             -- 'personal' | 'access' | 'refresh'
      name         TEXT,                      -- rótulo dado pelo usuário ("sweetapp")
      scopes       TEXT NOT NULL,             -- separados por espaço
      parent_id    TEXT,                      -- access → o refresh que o gerou
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at   TEXT,                      -- NULL = sem validade (pessoal)
      last_used_at TEXT,
      revoked_at   TEXT
    );
    CREATE INDEX IF NOT EXISTS api_tokens_user ON api_tokens(user_id);

    CREATE TABLE IF NOT EXISTS oauth_clients (
      id             TEXT PRIMARY KEY,        -- 'sweetapp'
      name           TEXT NOT NULL,           -- mostrado na tela de consentimento
      secret_hash    TEXT NOT NULL,           -- sha256 do client_secret
      redirect_uris  TEXT NOT NULL,           -- JSON: lista exata de URIs aceitas
      scopes         TEXT NOT NULL,           -- scopes que o cliente pode pedir
      webhook_url    TEXT,                    -- aviso "partida terminada"
      webhook_secret TEXT,                    -- guardado em claro: é usado para assinar
      created_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS oauth_codes (
      code_hash      TEXT PRIMARY KEY,
      client_id      TEXT NOT NULL REFERENCES oauth_clients(id) ON DELETE CASCADE,
      user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scopes         TEXT NOT NULL,
      redirect_uri   TEXT NOT NULL,
      code_challenge TEXT NOT NULL,           -- S256
      expires_at     TEXT NOT NULL,           -- agora + 5 min
      used_at        TEXT,
      token_id       TEXT                     -- refresh token emitido com este code (revogado se o code for usado de novo)
    );
  `);
}

/**
 * Apoio ao projeto: o plano de cada conta, os pagamentos recebidos da plataforma de
 * apoio (Ko-fi), a cota de torneios dos apoiadores, os torneios do time e as lojas
 * patrocinadoras.
 */
function migrateSupport(db: DB) {
  const userCols = (db.prepare('PRAGMA table_info(users)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  // supporter_tier: grumete | capitao | almirante (null = sem plano).
  if (!userCols.includes('supporter_tier')) db.exec('ALTER TABLE users ADD COLUMN supporter_tier TEXT');
  // supporter_until: até quando o plano vale (ISO; null = sem prazo, dado à mão pelo admin).
  if (!userCols.includes('supporter_until')) db.exec('ALTER TABLE users ADD COLUMN supporter_until TEXT');
  // supporter_source: manual (admin) | kofi (pagamento).
  if (!userCols.includes('supporter_source')) db.exec('ALTER TABLE users ADD COLUMN supporter_source TEXT');
  // supporter_public: a pessoa aceitou aparecer na lista de Apoiadores.
  if (!userCols.includes('supporter_public')) db.exec('ALTER TABLE users ADD COLUMN supporter_public INTEGER NOT NULL DEFAULT 0');
  // team: faz parte do Time do bot (joga contra o Bot do Time e envia correções). Marca à parte do perfil
  // e do plano: a sincronização da Apoia.se sobrescreve o plano, não esta coluna.
  if (!userCols.includes('team')) db.exec('ALTER TABLE users ADD COLUMN team INTEGER NOT NULL DEFAULT 0');
  // email_verified: o Google confirmou o e-mail (só e-mails confirmados recebem plano pago).
  if (!userCols.includes('email_verified')) {
    db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0');
    // Contas de antes desta coluna: endereços do Gmail são sempre confirmados pelo Google; os outros
    // ficam confirmados no próximo login (até lá, o admin pode dar o plano à mão).
    db.exec("UPDATE users SET email_verified = 1 WHERE lower(email) LIKE '%@gmail.com' OR lower(email) LIKE '%@googlemail.com'");
  }
  db.exec(`
    -- Pagamentos recebidos pelo webhook da plataforma de apoio (auditoria e idempotência).
    CREATE TABLE IF NOT EXISTS supporter_payments (
      id          TEXT PRIMARY KEY,             -- id da transação na plataforma
      email       TEXT,                         -- e-mail de quem pagou (minúsculo)
      kind        TEXT NOT NULL,                -- Donation | Subscription | ...
      tier        TEXT,                         -- plano reconhecido (null = doação avulsa)
      amount      REAL NOT NULL,
      currency    TEXT NOT NULL,
      paid_at     TEXT NOT NULL,
      user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS supporter_payments_email ON supporter_payments(email, paid_at);

    -- Pote do torneio mensal dos Almirantes: o torneio ligado a cada mês (inscrição só de Almirantes) e os
    -- prêmios já pagos. O que entra no pote vem de supporter_payments (R$ 10 por apoio Almirante pago).
    CREATE TABLE IF NOT EXISTS pot_tournaments (
      month         TEXT PRIMARY KEY,           -- AAAA-MM (Brasília)
      tournament_id TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pot_payouts (
      month    TEXT NOT NULL,                   -- mês do torneio
      place    INTEGER NOT NULL,                -- colocação (1 a 4)
      user_id  TEXT,
      name     TEXT NOT NULL,                   -- nome público na hora do pagamento
      amount   REAL NOT NULL,                   -- reais pagos (Pix)
      paid_at  TEXT NOT NULL,
      PRIMARY KEY (month, place)
    );

    -- Torneios criados pela cota de apoiador (legado: a cota acabou com os planos antigos). Apagar um
    -- torneio que não começou devolve a vaga; um que já começou continua contando.
    CREATE TABLE IF NOT EXISTS tournament_quota (
      tournament_id TEXT PRIMARY KEY,
      organizer_id  TEXT NOT NULL,
      created_at    TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS tournament_quota_org ON tournament_quota(organizer_id, created_at);

    -- Lojas patrocinadoras: aparecem na página de torneios (e, se marcado, na home) e no
    -- torneio que patrocinam. O logo fica no próprio banco (sobrevive aos deploys).
    CREATE TABLE IF NOT EXISTS sponsors (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      url         TEXT,                         -- site ou loja online (http/https)
      offer       TEXT,                         -- oferta do mês (texto curto)
      placements  TEXT NOT NULL DEFAULT 'tournaments',  -- onde aparece: tournaments, home (separados por vírgula)
      starts_at   TEXT,                         -- período ativo (null = sem limite)
      ends_at     TEXT,
      sort        INTEGER NOT NULL DEFAULT 0,
      logo        BLOB,
      logo_type   TEXT,                         -- image/png | image/jpeg | image/webp
      logo_version INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  // O plano Tripulante (R$ 15) deixou de existir: pelo valor pago, quem o tinha fica no Grumete.
  db.exec("UPDATE users SET supporter_tier = 'grumete' WHERE supporter_tier = 'tripulante'");
  db.exec("UPDATE supporter_payments SET tier = 'grumete' WHERE tier = 'tripulante'");
  const tCols = (db.prepare('PRAGMA table_info(tournaments)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  // official: o antigo torneio do time (Torneio da Tripulação). Ninguém marca mais: só os torneios antigos guardam o selo.
  if (!tCols.includes('official')) db.exec('ALTER TABLE tournaments ADD COLUMN official INTEGER NOT NULL DEFAULT 0');
  // prize: prêmio anunciado (texto livre, ex.: "1 booster box, cortesia da Loja X"), só o admin preenche.
  if (!tCols.includes('prize')) db.exec('ALTER TABLE tournaments ADD COLUMN prize TEXT');
  // sponsor_id: loja patrocinadora (sponsors.id), só o admin escolhe.
  if (!tCols.includes('sponsor_id')) db.exec('ALTER TABLE tournaments ADD COLUMN sponsor_id TEXT');
  // priority_until (inscrição antecipada dos Almirantes) saiu junto com o torneio do time.
  if (tCols.includes('priority_until')) db.exec('ALTER TABLE tournaments DROP COLUMN priority_until');
  // quota: criado pela cota de apoiador (o criador gerencia mesmo sem o perfil Organizador).
  if (!tCols.includes('quota')) db.exec('ALTER TABLE tournaments ADD COLUMN quota INTEGER NOT NULL DEFAULT 0');
  // private: torneio privado (fora das listas; só vê e entra quem aceitou o convite). Os torneios de antes são públicos.
  if (!tCols.includes('private')) db.exec('ALTER TABLE tournaments ADD COLUMN private INTEGER NOT NULL DEFAULT 0');
  // invite_code: o código do link de convite do torneio privado (trocado quando o organizador gera um link novo).
  if (!tCols.includes('invite_code')) db.exec('ALTER TABLE tournaments ADD COLUMN invite_code TEXT');
  // bracket: a chave da primeira rodada montada pelo organizador no torneio privado em eliminação simples (JSON
  // com as vagas em ordem, duas por mesa; null numa vaga = bye). null = a chave sai do sorteio.
  if (!tCols.includes('bracket')) db.exec('ALTER TABLE tournaments ADD COLUMN bracket TEXT');
  // bracket_sides: na chave montada, cada metade tem a sua numeração de cabeças de chave (duas chaves que só se
  // encontram na final, cada uma com os seus classificados); 0 = numeração única.
  if (!tCols.includes('bracket_sides')) db.exec('ALTER TABLE tournaments ADD COLUMN bracket_sides INTEGER NOT NULL DEFAULT 0');
  // third_place: disputa de 3º lugar (os perdedores das semifinais jogam na rodada da final).
  if (!tCols.includes('third_place')) db.exec('ALTER TABLE tournaments ADD COLUMN third_place INTEGER NOT NULL DEFAULT 0');
  // seed_choice: na eliminatória, o cabeça de chave mais alto escolhe se joga primeiro ou segundo no jogo 1 da série (sem sorteio).
  if (!tCols.includes('seed_choice')) db.exec('ALTER TABLE tournaments ADD COLUMN seed_choice INTEGER NOT NULL DEFAULT 0');
  db.exec(`
    -- Quem aceitou o convite de um torneio privado (abriu o link logado): vê o torneio e pode se inscrever.
    CREATE TABLE IF NOT EXISTS tournament_invites (
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL REFERENCES users(id),
      accepted_at   TEXT NOT NULL,
      PRIMARY KEY (tournament_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS tournament_invites_user ON tournament_invites(user_id);
  `);
}

/** Deck com os números de carta sem sufixo de versão ("P-029_r1" -> "P-029"), juntando as cópias. */
export function normalizeDeckIds<T extends Pick<DeckList, 'leader' | 'cards'>>(deck: T): T {
  const counts = new Map<string, number>();
  for (const c of deck.cards) counts.set(baseCardId(c.id), (counts.get(baseCardId(c.id)) ?? 0) + c.count);
  return { ...deck, leader: baseCardId(deck.leader), cards: [...counts].map(([id, count]) => ({ id, count })) };
}

/**
 * As promos reimpressas em starter deck vinham da API com o número da imagem ("P-029_r1"), e
 * assim foram gravadas nas cartas, nos decks e nas inscrições de torneio. Agora a importação usa
 * o número da carta: apaga as cartas antigas (a importação e o seed gravam as certas) e troca os
 * números nos decks.
 */
function migrateCardIds(db: DB) {
  const suffixed = (id: string) => baseCardId(id) !== id;
  const like = `LIKE '%\\_%' ESCAPE '\\'`;
  const del = db.prepare('DELETE FROM cards WHERE id = ?');
  for (const { id } of db.prepare(`SELECT id FROM cards WHERE id ${like}`).all() as Array<{ id: string }>) if (suffixed(id)) del.run(id);
  const fix = (deck: Pick<DeckList, 'leader' | 'cards'>) =>
    suffixed(deck.leader) || deck.cards.some((c) => suffixed(c.id)) ? normalizeDeckIds(deck) : null;
  const decks = db.prepare(`SELECT id, leader, cards FROM decks WHERE leader ${like} OR cards ${like}`).all() as Array<{
    id: string;
    leader: string;
    cards: string;
  }>;
  const writeDeck = db.prepare('UPDATE decks SET leader = ?, cards = ? WHERE id = ?');
  for (const r of decks) {
    const d = fix({ leader: r.leader, cards: JSON.parse(r.cards) });
    if (d) writeDeck.run(d.leader, JSON.stringify(d.cards), r.id);
  }
  const entries = db.prepare(`SELECT tournament_id, user_id, deck FROM tournament_players WHERE deck ${like}`).all() as Array<{
    tournament_id: string;
    user_id: string;
    deck: string;
  }>;
  const writeEntry = db.prepare('UPDATE tournament_players SET deck = ? WHERE tournament_id = ? AND user_id = ?');
  for (const r of entries) {
    const d = fix(JSON.parse(r.deck) as DeckList);
    if (d) writeEntry.run(JSON.stringify(d), r.tournament_id, r.user_id);
  }
}

/**
 * Torneios criados pelos organizadores. A lista de cada inscrito fica congelada na
 * inscrição (mudar o deck salvo depois não muda o deck do torneio).
 */
/**
 * Ingressos dos torneios (ver tickets/store.ts): as lojas de ingressos de cada organizador (Shopify), os ingressos
 * que chegam pelo webhook da loja e a lista de convidados de cada torneio.
 */
function migrateTickets(db: DB) {
  db.exec(`
    -- Loja de ingressos de um organizador. secret: o segredo com que o Shopify assina os avisos (colado pelo
    -- organizador); link_key: chave do servidor que assina o código da conta levado no link de compra.
    CREATE TABLE IF NOT EXISTS ticket_stores (
      id            TEXT PRIMARY KEY,
      owner_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name          TEXT NOT NULL,
      domain        TEXT NOT NULL,
      secret        TEXT,
      link_key      TEXT NOT NULL,
      last_event_at TEXT,
      last_topic    TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS ticket_stores_owner ON ticket_stores(owner_id);

    -- Um ingresso por unidade comprada. buyer_id: a conta de quem comprou (pelo código do link, pelo e-mail do
    -- pedido ou pelo resgate); holder_id: a conta que joga com ele (null = ainda sem dono: o comprador repassa o
    -- código); tournament_id: o torneio em que foi usado (null = livre); revoked_at: reembolso ou cancelamento.
    CREATE TABLE IF NOT EXISTS tickets (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      code          TEXT NOT NULL UNIQUE,
      store_id      TEXT NOT NULL REFERENCES ticket_stores(id) ON DELETE CASCADE,
      order_id      TEXT NOT NULL,
      order_name    TEXT NOT NULL,
      line_item_id  TEXT NOT NULL,
      unit          INTEGER NOT NULL,
      product_id    TEXT,
      variant_id    TEXT,
      email         TEXT,
      buyer_id      TEXT,
      holder_id     TEXT,
      tournament_id TEXT,
      revoked_at    TEXT,
      created_at    TEXT NOT NULL,
      UNIQUE (store_id, line_item_id, unit)
    );
    CREATE INDEX IF NOT EXISTS tickets_holder ON tickets(holder_id);
    CREATE INDEX IF NOT EXISTS tickets_buyer ON tickets(buyer_id);
    CREATE INDEX IF NOT EXISTS tickets_email ON tickets(email);
    CREATE INDEX IF NOT EXISTS tickets_order ON tickets(store_id, order_id);

    -- Convidados do torneio (cortesias e correções feitas à mão pelo organizador): entram sem ingresso.
    CREATE TABLE IF NOT EXISTS tournament_guests (
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      email         TEXT NOT NULL,
      added_by      TEXT NOT NULL,
      added_at      TEXT NOT NULL,
      PRIMARY KEY (tournament_id, email)
    );
  `);
  // ticketed: a inscrição e o lobby são só para quem tem ingresso (ou está na lista de convidados).
  // ticket_store_id / ticket_product_id / ticket_variant_id: a loja e o produto que valem como ingresso
  // (sem loja, só a lista de convidados); ticket_url e ticket_title: a página e o nome do produto na loja.
  const tCols = (db.prepare('PRAGMA table_info(tournaments)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!tCols.includes('ticketed')) db.exec('ALTER TABLE tournaments ADD COLUMN ticketed INTEGER NOT NULL DEFAULT 0');
  for (const col of ['ticket_store_id', 'ticket_product_id', 'ticket_variant_id', 'ticket_url', 'ticket_title']) {
    if (!tCols.includes(col)) db.exec(`ALTER TABLE tournaments ADD COLUMN ${col} TEXT`);
  }
  // Ingresso pago por Pix (ver tickets/pix.ts): ticket_pix_key é a chave do organizador que recebe o pagamento
  // (null = o ingresso não é por Pix); ticket_pix_price, o valor em centavos (null = o organizador não informou).
  if (!tCols.includes('ticket_pix_key')) db.exec('ALTER TABLE tournaments ADD COLUMN ticket_pix_key TEXT');
  if (!tCols.includes('ticket_pix_price')) db.exec('ALTER TABLE tournaments ADD COLUMN ticket_pix_price INTEGER');
  db.exec(`
    -- Pagamento do ingresso por Pix: um por conta e torneio. O jogador anexa o comprovante (receipt) e informa a
    -- chave Pix dele para receber um prêmio (prize_key); o organizador confere e aprova (o acesso ao torneio)
    -- ou recusa (note: o motivo). status: pending | approved | rejected.
    CREATE TABLE IF NOT EXISTS ticket_pix_payments (
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL,
      status        TEXT NOT NULL,
      prize_key     TEXT,
      receipt       BLOB,
      receipt_type  TEXT,
      note          TEXT,
      sent_at       TEXT NOT NULL,
      decided_at    TEXT,
      decided_by    TEXT,
      PRIMARY KEY (tournament_id, user_id)
    );
    CREATE INDEX IF NOT EXISTS ticket_pix_user ON ticket_pix_payments(user_id);
  `);
}

function migrateTournaments(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tournaments (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      description  TEXT NOT NULL DEFAULT '',
      format       TEXT NOT NULL,
      structure    TEXT NOT NULL,             -- swiss | single (eliminação simples)
      rounds       INTEGER,                   -- rodadas do suíço: escolhidas pelo organizador ou calculadas no início
      swiss_best_of INTEGER NOT NULL DEFAULT 1, -- partidas do suíço: melhor de 1 ou de 3
      top_cut      INTEGER,                   -- suíço: quantos vão para a eliminatória depois (null = sem top cut)
      bo3_from     INTEGER,                   -- eliminatória: melhor de 3 a partir da fase com estas vagas (8 = quartas)
      bo5_from     INTEGER,                   -- eliminatória: melhor de 5 a partir da fase com estas vagas (2 = final)
      max_players  INTEGER,
      starts_at    TEXT,                      -- data e hora previstas (ISO); com check_in, o torneio começa sozinho nessa hora
      status       TEXT NOT NULL DEFAULT 'registration',  -- registration | running | finished
      round        INTEGER NOT NULL DEFAULT 0,  -- rodada atual (0 = não começou)
      organizer_id TEXT NOT NULL REFERENCES users(id),
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      started_at   TEXT,
      finished_at  TEXT
    );

    CREATE TABLE IF NOT EXISTS tournament_players (
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL REFERENCES users(id),
      name          TEXT NOT NULL,             -- nome público (perfil de estatísticas) na inscrição
      deck_id       TEXT,
      deck          TEXT NOT NULL,             -- JSON DeckList congelado na inscrição
      seed          INTEGER,                   -- ordem sorteada no início (desempate e chave)
      dropped       INTEGER NOT NULL DEFAULT 0,
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (tournament_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS tournament_matches (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      round         INTEGER NOT NULL,
      stage         TEXT NOT NULL DEFAULT 'swiss',  -- swiss | elim (top cut ou eliminação simples)
      table_no      INTEGER NOT NULL,
      p1            TEXT NOT NULL,
      p2            TEXT,                      -- null = bye
      best_of       INTEGER NOT NULL DEFAULT 1,
      wins1         INTEGER NOT NULL DEFAULT 0,  -- jogos vencidos na série
      wins2         INTEGER NOT NULL DEFAULT 0,
      result        TEXT,                      -- p1 | p2 | bye | none (derrota dupla) | loss (inscrição atrasada); null = série em andamento; não há empate
      next_first    TEXT,                      -- quem começa o próximo jogo da série (quem perdeu o anterior)
      room_id       TEXT,                      -- sala online do jogo atual da série
      match_id      INTEGER,                   -- partida gravada nas estatísticas
      reported_by   TEXT,                      -- game (sala online), bye, drop (desistência), noshow (W.O. automático), late (inscrição atrasada) ou id de quem lançou
      updated_at    TEXT
    );
    CREATE INDEX IF NOT EXISTS tournament_matches_round ON tournament_matches(tournament_id, round);
  `);
  // Check-in e W.O. automático (ver tournaments/clock.ts).
  const tCols = (db.prepare('PRAGMA table_info(tournaments)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  // check_in: o torneio começa sozinho na hora marcada, com check-in 30 min antes e tolerância de 5 min por rodada.
  if (!tCols.includes('check_in')) db.exec('ALTER TABLE tournaments ADD COLUMN check_in INTEGER NOT NULL DEFAULT 0');
  // round_at: quando a rodada atual foi gerada (a tolerância conta a partir daqui).
  if (!tCols.includes('round_at')) db.exec('ALTER TABLE tournaments ADD COLUMN round_at TEXT');
  // round_wo: a varredura de ausentes da rodada atual já foi feita.
  if (!tCols.includes('round_wo')) db.exec('ALTER TABLE tournaments ADD COLUMN round_wo INTEGER NOT NULL DEFAULT 0');
  // tolerance_min: minutos para entrar na sala em cada rodada (escolha do organizador).
  if (!tCols.includes('tolerance_min')) db.exec('ALTER TABLE tournaments ADD COLUMN tolerance_min INTEGER NOT NULL DEFAULT 5');
  // clock_min: relógio de cada jogador em cada jogo, em minutos (escolha do organizador; antes era fixo). Pode ter
  // fração (17.5 = 17min30s): o SQLite guarda o valor como REAL mesmo com a coluna declarada INTEGER.
  if (!tCols.includes('clock_min')) db.exec('ALTER TABLE tournaments ADD COLUMN clock_min INTEGER NOT NULL DEFAULT 17.5');
  // checkin_notice: hora de início (starts_at) cujo aviso de check-in já foi enviado por notificação.
  if (!tCols.includes('checkin_notice')) db.exec('ALTER TABLE tournaments ADD COLUMN checkin_notice TEXT');
  // spoilers: o torneio aceita cartas de spoiler (ainda não lançadas); só com o formato EGB ("todas as cartas").
  if (!tCols.includes('spoilers')) db.exec('ALTER TABLE tournaments ADD COLUMN spoilers INTEGER NOT NULL DEFAULT 0');
  // spoiler_set: a coleção de spoiler aceita (a próxima a ser lançada), gravada no início do torneio.
  if (!tCols.includes('spoiler_set')) db.exec('ALTER TABLE tournaments ADD COLUMN spoiler_set TEXT');
  // late_entry: inscrição atrasada liberada pelo organizador durante a rodada 1 do suíço
  // ('*' = qualquer um; senão, o id da conta liberada; null = fechada).
  if (!tCols.includes('late_entry')) db.exec('ALTER TABLE tournaments ADD COLUMN late_entry TEXT');
  const pCols = (db.prepare('PRAGMA table_info(tournament_players)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!pCols.includes('checked_in_at')) db.exec('ALTER TABLE tournament_players ADD COLUMN checked_in_at TEXT');
  const mCols = (db.prepare('PRAGMA table_info(tournament_matches)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  // p1_in / p2_in: quando cada jogador entrou na sala da série (presença para o W.O. automático).
  // third: a partida é a disputa de 3º lugar (fica na rodada da final, fora da chave).
  if (!mCols.includes('third')) db.exec('ALTER TABLE tournament_matches ADD COLUMN third INTEGER NOT NULL DEFAULT 0');
  if (!mCols.includes('p1_in')) db.exec('ALTER TABLE tournament_matches ADD COLUMN p1_in TEXT');
  if (!mCols.includes('p2_in')) db.exec('ALTER TABLE tournament_matches ADD COLUMN p2_in TEXT');
  // Judge, chamados e warnings; início manual das rodadas (ver tournaments/routes.ts).
  // auto_start: com check_in, o torneio começa sozinho na hora marcada (opção para quando o organizador não está).
  // Antes desta coluna todo torneio com check-in começava sozinho: os já marcados continuam assim.
  if (!tCols.includes('auto_start')) {
    db.exec('ALTER TABLE tournaments ADD COLUMN auto_start INTEGER NOT NULL DEFAULT 0');
    db.exec("UPDATE tournaments SET auto_start = 1 WHERE check_in = 1 AND status = 'registration'");
  }
  // auto_hold_round: sem uso. Guardava a rodada que o início automático deixava de gerar por relatos, chamados ou
  // warnings pendentes; hoje as pendências não seguram o torneio (ver tournaments/clock.ts).
  if (!tCols.includes('auto_hold_round')) db.exec('ALTER TABLE tournaments ADD COLUMN auto_hold_round INTEGER');
  // max_warnings: warnings até a eliminação (null = o organizador decide caso a caso).
  if (!tCols.includes('max_warnings')) db.exec('ALTER TABLE tournaments ADD COLUMN max_warnings INTEGER');
  // live_hands: o organizador libera as mãos ao vivo para quem transmite (sem o atraso mínimo de 1 min).
  if (!tCols.includes('live_hands')) db.exec('ALTER TABLE tournaments ADD COLUMN live_hands INTEGER NOT NULL DEFAULT 0');
  // disconnect_min: minutos desconectado, na própria vez, até a derrota automática no jogo (null = só o Judge
  // ou o organizador decide; é o padrão, e vale para os torneios criados antes da coluna).
  if (!tCols.includes('disconnect_min')) db.exec('ALTER TABLE tournaments ADD COLUMN disconnect_min INTEGER');
  // round_started_at: quando o organizador iniciou a rodada atual (as salas abrem e a tolerância conta daqui);
  // null = rodada gerada, à espera do início. Rodadas em andamento antes da coluna contam como iniciadas.
  if (!tCols.includes('round_started_at')) {
    db.exec('ALTER TABLE tournaments ADD COLUMN round_started_at TEXT');
    db.exec("UPDATE tournaments SET round_started_at = round_at WHERE status = 'running'");
  }
  // warnings_reviewed_at: o organizador decidiu manter o jogador depois de ele atingir o limite de warnings.
  if (!pCols.includes('warnings_reviewed_at')) db.exec('ALTER TABLE tournament_players ADD COLUMN warnings_reviewed_at TEXT');
  // p1_ready / p2_ready: "Estou pronto" de cada jogador na rodada (sinal para o organizador iniciar).
  if (!mCols.includes('p1_ready')) db.exec('ALTER TABLE tournament_matches ADD COLUMN p1_ready INTEGER NOT NULL DEFAULT 0');
  if (!mCols.includes('p2_ready')) db.exec('ALTER TABLE tournament_matches ADD COLUMN p2_ready INTEGER NOT NULL DEFAULT 0');
  // Sala do Tempo (docs/plano-sala-do-tempo.md): torneio simulado do Time. chamber = id do preset do evento
  // (data/chamber/<id>.json; null = torneio comum); chamber_size = jogadores do evento simulado, humanos + virtuais.
  if (!tCols.includes('chamber')) db.exec('ALTER TABLE tournaments ADD COLUMN chamber TEXT');
  if (!tCols.includes('chamber_size')) db.exec('ALTER TABLE tournaments ADD COLUMN chamber_size INTEGER');
  // Torneio expresso (docs/plano-secao-sala-do-tempo.md, fase 2): chamber_preset = o evento congelado na abertura
  // (JSON do preset montado com os decks do meta e o pacote do meta daquele dia); null = o preset vem do arquivo.
  if (!tCols.includes('chamber_preset')) db.exec('ALTER TABLE tournaments ADD COLUMN chamber_preset TEXT');
  db.exec(`
    -- Jogadores virtuais da Sala do Tempo: preenchem as vagas do evento simulado. O id (v:17) entra em
    -- tournament_matches.p1/p2 como o de um inscrito; deck_id é o deck pronto que o bot joga por ele
    -- (do meta, quando há) e skill a força sorteada (desvios-padrão) das mesas estatísticas.
    CREATE TABLE IF NOT EXISTS tournament_virtuals (
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      id            TEXT NOT NULL,
      name          TEXT NOT NULL,
      leader        TEXT NOT NULL,
      deck_id       TEXT NOT NULL,
      skill         REAL NOT NULL DEFAULT 0,
      seed          INTEGER,
      PRIMARY KEY (tournament_id, id)
    );
  `);

  db.exec(`
    -- Judges de um torneio (escolhidos pelo organizador; sem nenhum, o organizador é o Judge).
    CREATE TABLE IF NOT EXISTS tournament_judges (
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL REFERENCES users(id),
      added_by      TEXT NOT NULL,
      added_at      TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (tournament_id, user_id)
    );

    -- Chamados de Judge: a sala fica pausada de opened_at até resolved_at (nota = relato do Judge ao organizador).
    CREATE TABLE IF NOT EXISTS tournament_calls (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      match_id      INTEGER NOT NULL,
      room_id       TEXT,
      game          INTEGER NOT NULL DEFAULT 1,
      opened_by     TEXT NOT NULL,              -- conta que chamou (jogador, Judge ou organizador)
      opened_at     TEXT NOT NULL,
      resolved_by   TEXT,
      resolved_at   TEXT,
      note          TEXT
    );
    CREATE INDEX IF NOT EXISTS tournament_calls_open ON tournament_calls(tournament_id, resolved_at);

    -- Warnings dados pelo Judge ou pelo organizador; valem o torneio inteiro (revoked_at = anulado pelo organizador).
    CREATE TABLE IF NOT EXISTS tournament_warnings (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL,
      given_by      TEXT NOT NULL,
      given_at      TEXT NOT NULL,
      round         INTEGER NOT NULL DEFAULT 0,
      match_id      INTEGER,
      call_id       INTEGER,
      reason        TEXT NOT NULL,
      revoked_at    TEXT,
      revoked_by    TEXT
    );
    CREATE INDEX IF NOT EXISTS tournament_warnings_player ON tournament_warnings(tournament_id, user_id);

    -- Intervenções do modo manual do Judge numa partida: entrar/sair, desfazer jogadas e corrigir a mesa.
    CREATE TABLE IF NOT EXISTS tournament_interventions (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      match_id      INTEGER NOT NULL,
      room_id       TEXT,
      game          INTEGER NOT NULL DEFAULT 1,
      user_id       TEXT NOT NULL,              -- quem fez
      role          TEXT NOT NULL,              -- papel naquele momento: admin | dev | organizer | judge
      kind          TEXT NOT NULL,              -- manual_on | manual_off | judge_action | loss (e undo, nos registros antigos)
      payload       TEXT,                       -- JSON: a correção (ação do motor), { userId, name } na derrota aplicada ou { to } no desfazer antigo
      removed       TEXT,                       -- JSON: as ações desfeitas (desfazer antigo)
      note          TEXT,
      at            TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS tournament_interventions_match ON tournament_interventions(tournament_id, match_id);

    -- Chat do lobby do torneio (ver tournaments/chat.ts). O texto já entra censurado; a mensagem apagada
    -- fica na tabela (removed_at / removed_by) e some do chat.
    CREATE TABLE IF NOT EXISTS tournament_chat (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id       TEXT NOT NULL,
      name          TEXT NOT NULL,              -- apelido na hora da mensagem
      role          TEXT NOT NULL,              -- papel na hora: organizer | judge | player
      text          TEXT NOT NULL,
      sent_at       TEXT NOT NULL,
      removed_at    TEXT,
      removed_by    TEXT
    );
    CREATE INDEX IF NOT EXISTS tournament_chat_feed ON tournament_chat(tournament_id, id);
  `);
  // Chamado de Judge com o relato do jogador e o desfecho escolhido pelo Judge (ver tournaments/store.ts):
  // reason/details = o motivo (CALL_REASONS) e o texto do jogador; play/play_turn/play_text = a jogada relatada (posição
  // da ação, o turno e o texto dela e das seguintes, guardado ao chamar: o Judge pode desfazê-la); outcome = o desfecho (CALL_OUTCOMES); fix = o chamado de ajuste da plataforma (JSON), que vira um
  // relato em match_reports quando o jogo é gravado (report_id).
  const callCols = (db.prepare('PRAGMA table_info(tournament_calls)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  for (const [col, type] of [
    ['reason', 'TEXT'],
    ['details', 'TEXT'],
    ['play', 'INTEGER'],
    ['play_turn', 'INTEGER'],
    ['play_text', 'TEXT'],
    ['outcome', 'TEXT'],
    ['fix', 'TEXT'],
    ['report_id', 'INTEGER'],
  ]) {
    if (!callCols.includes(col)) db.exec(`ALTER TABLE tournament_calls ADD COLUMN ${col} ${type}`);
  }
  db.exec(`
    -- Todos os jogos disputados nas salas de cada partida (série), para a auditoria do organizador.
    CREATE TABLE IF NOT EXISTS tournament_games (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id  TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      match_id       INTEGER NOT NULL,          -- tournament_matches.id (a série)
      game           INTEGER NOT NULL,          -- jogo da série (1, 2, 3…)
      stats_match_id INTEGER REFERENCES matches(id) ON DELETE SET NULL,  -- partida gravada (replay)
      room_id        TEXT,
      winner         TEXT,                      -- conta vencedora (null = sem vencedor)
      counted        INTEGER NOT NULL DEFAULT 1,  -- entrou no placar da série (0 = sala que não era a atual)
      played_at      TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS tournament_games_match ON tournament_games(tournament_id, match_id);

    -- Premiação apresentada pelo organizador na página do torneio: um item por colocação, com
    -- link do produto e/ou foto enviada (a foto fica no próprio banco, como o logo das lojas).
    CREATE TABLE IF NOT EXISTS tournament_prizes (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      place         TEXT,                      -- colocação (texto livre: "1º lugar", "Top 4", "Participação")
      title         TEXT NOT NULL,             -- o que é o prêmio
      url           TEXT,                      -- link do produto (http/https)
      image         BLOB,
      image_type    TEXT,                      -- image/png | image/jpeg | image/webp
      image_version INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS tournament_prizes_tournament ON tournament_prizes(tournament_id);

    -- Problemas (bugs) relatados pelos jogadores ao fim de uma partida.
    CREATE TABLE IF NOT EXISTS match_reports (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id      INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      tournament_id TEXT REFERENCES tournaments(id) ON DELETE SET NULL,
      reporter_id   TEXT NOT NULL REFERENCES users(id),
      text          TEXT NOT NULL,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at   TEXT,
      resolved_by   TEXT,
      note          TEXT,
      UNIQUE (match_id, reporter_id)
    );
    CREATE INDEX IF NOT EXISTS match_reports_open ON match_reports(resolved_at, created_at);
  `);
  // Formulário de bug: a carta, o que deveria ter acontecido e se o jogador quer ser avisado da correção
  // (`text` continua sendo a descrição do que aconteceu, a interação com problema).
  const reportCols = (db.prepare('PRAGMA table_info(match_reports)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!reportCols.includes('card')) db.exec('ALTER TABLE match_reports ADD COLUMN card TEXT');
  if (!reportCols.includes('expected')) db.exec('ALTER TABLE match_reports ADD COLUMN expected TEXT');
  if (!reportCols.includes('notify')) db.exec('ALTER TABLE match_reports ADD COLUMN notify INTEGER NOT NULL DEFAULT 0');
  // Quando o aviso da correção saiu (reabrir e resolver de novo não avisa duas vezes).
  if (!reportCols.includes('notified_at')) db.exec('ALTER TABLE match_reports ADD COLUMN notified_at TEXT');
  // Chamado de ajuste aberto pelo Judge (source = 'judge'), com a jogada do problema (play = posição da ação).
  if (!reportCols.includes('source')) db.exec("ALTER TABLE match_reports ADD COLUMN source TEXT NOT NULL DEFAULT 'player'");
  if (!reportCols.includes('play')) db.exec('ALTER TABLE match_reports ADD COLUMN play INTEGER');
}

/**
 * Tutorial "Aprender a jogar": o progresso de cada dono (conta `user:<id>` ou navegador, a mesma
 * chave das estatísticas) e as contagens anônimas de eventos das lições (sem dono, sem IP: só
 * lição, passo, evento e dia), para ver onde as pessoas desistem.
 */
function migrateTutorial(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tutorial_progress (
      owner_hash   TEXT PRIMARY KEY,
      done         TEXT NOT NULL DEFAULT '[]',  -- JSON: ids das lições concluídas
      dismissed    INTEGER NOT NULL DEFAULT 0,  -- "Já sei jogar": sem convite na home
      completed_at TEXT,                        -- concluiu a Rota inteira (título)
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tutorial_events (
      day    TEXT NOT NULL,                     -- AAAA-MM-DD (UTC)
      lesson TEXT NOT NULL,
      step   TEXT NOT NULL,                     -- '' para eventos da lição inteira
      event  TEXT NOT NULL,                     -- start | step | fail | exit | complete
      count  INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, lesson, step, event)
    );
  `);
}

/**
 * Desafio do dia (`daily/`): a fila publicada (um desafio por dia, fixo depois de publicado), o resultado de cada
 * dono (conta `user:<id>` ou navegador) em cada dia, de onde sai a sequência de dias seguidos, e os desafios montados
 * na Administração.
 */
function migrateDaily(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_schedule (
      day          TEXT PRIMARY KEY,            -- AAAA-MM-DD (horário de Brasília)
      challenge_id TEXT NOT NULL,               -- id em daily/catalog.ts
      number       INTEGER NOT NULL UNIQUE,     -- "Desafio do dia #N"
      published_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS daily_results (
      owner_hash TEXT NOT NULL,
      day        TEXT NOT NULL,
      attempts   INTEGER NOT NULL DEFAULT 0,    -- tentativas terminadas (a que resolveu conta)
      solved_at  TEXT,                          -- NULL = ainda não resolveu
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (owner_hash, day)
    );
    CREATE INDEX IF NOT EXISTS daily_results_day ON daily_results (day);

    -- Desafios montados na Administração (o catálogo em código é a semente). Entram na fila depois de conferidos.
    CREATE TABLE IF NOT EXISTS daily_challenges (
      id         TEXT PRIMARY KEY,              -- 'a-' + 10 hex
      spec       TEXT NOT NULL,                 -- JSON: ChallengeSpec com as listas dos dois decks congeladas
      solution   TEXT NOT NULL,                 -- JSON: ações do jogador que resolvem (uids reais da mesa montada)
      wrong      TEXT,                          -- JSON: ações de uma tentativa que falha (ou NULL)
      note       TEXT,                          -- nota interna do admin
      created_by TEXT,                          -- users.id
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Fila arrumada na Administração (catálogo e desafios do banco): a ordem manual dos que ainda não saíram e a data
    -- fixa de um desafio (um por dia). Sem linha aqui, vale a ordem padrão.
    CREATE TABLE IF NOT EXISTS daily_queue (
      challenge_id TEXT PRIMARY KEY,
      position     INTEGER,                     -- ordem manual (NULL = depois dos ordenados, na ordem padrão)
      pinned_day   TEXT UNIQUE                  -- AAAA-MM-DD: sai neste dia (NULL = sem data)
    );
  `);
  // Recalibrar sem mexer no desafio: o nível corrigido pela Administração (NULL = o do desafio) e fora da fila
  // automática (NULL = o padrão do desafio; 1 = tirado; 0 = de volta, para um do catálogo que nasceu aposentado).
  const queueCols = (db.prepare('PRAGMA table_info(daily_queue)').all() as Array<{ name: string }>).map((c) => c.name);
  if (!queueCols.includes('level')) db.exec('ALTER TABLE daily_queue ADD COLUMN level INTEGER');
  if (!queueCols.includes('retired')) db.exec('ALTER TABLE daily_queue ADD COLUMN retired INTEGER');
  // Quem pediu a dica do dia antes de resolver.
  const resultCols = (db.prepare('PRAGMA table_info(daily_results)').all() as Array<{ name: string }>).map((c) => c.name);
  if (!resultCols.includes('hinted')) db.exec('ALTER TABLE daily_results ADD COLUMN hinted INTEGER NOT NULL DEFAULT 0');
}

/** Contas (login com Google) e sessões abertas. Do token de sessão só o hash é guardado. */
function migrateAuth(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      google_sub    TEXT NOT NULL UNIQUE,       -- id permanente da conta Google
      email         TEXT,
      name          TEXT,                       -- nome da conta Google (só o próprio usuário vê)
      picture       TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      last_login_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  `);
  // Perfil da conta: player (padrão), streamer (assiste vendo as mãos), organizer (torneios) ou admin.
  const userCols = (db.prepare('PRAGMA table_info(users)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!userCols.includes('role')) db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'player'");
  // Foto escolhida pelo próprio usuário (no lugar da foto do Google): a imagem, o tipo e a versão (ms).
  if (!userCols.includes('custom_picture')) {
    db.exec(`
      ALTER TABLE users ADD COLUMN custom_picture BLOB;
      ALTER TABLE users ADD COLUMN custom_picture_type TEXT;
      ALTER TABLE users ADD COLUMN custom_picture_at INTEGER;
    `);
  }
  // Logo de quem transmite (perfis Streamer, Organizador e Admin) no centro do playmat da mesa lateral, no lugar da logo
  // padrão e só na tela dele: a imagem, o tipo e a versão (ms).
  if (!userCols.includes('playmat_logo')) {
    db.exec(`
      ALTER TABLE users ADD COLUMN playmat_logo BLOB;
      ALTER TABLE users ADD COLUMN playmat_logo_type TEXT;
      ALTER TABLE users ADD COLUMN playmat_logo_at INTEGER;
    `);
  }
  // Atraso das mãos: com quanto atraso a mesa chega para quem assiste vendo as mãos (null = o padrão; ver
  // online/hands-delay.ts). Era uma opção do modo transmissão (a tela para o OBS, aposentada): o atraso
  // escolhido lá vem para a conta, e a tabela dele, com as chaves dos links, sai.
  if (!userCols.includes('hands_delay_s')) db.exec('ALTER TABLE users ADD COLUMN hands_delay_s INTEGER');
  if (db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'broadcasts'").get()) {
    db.exec(`
      UPDATE users SET hands_delay_s = (SELECT delay_s FROM broadcasts WHERE user_id = users.id)
        WHERE id IN (SELECT user_id FROM broadcasts);
      DROP TABLE broadcasts;
    `);
  }
}

/**
 * Notificações (Web Push): uma linha por navegador inscrito. O dono é o navegador (hash do
 * código de dono) e, com login, também a conta; cada linha guarda o idioma e quais avisos
 * a pessoa quer. `server_keys` guarda o par de chaves VAPID gerado na primeira vez (e a marca das
 * migrações de dados que só rodam uma vez, como `push_defaults_v1`).
 */
function migratePush(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint    TEXT PRIMARY KEY,           -- URL do serviço de push (única por navegador)
      p256dh      TEXT NOT NULL,
      auth        TEXT NOT NULL,
      owner_hash  TEXT NOT NULL,              -- navegador (SHA-256 do código de dono)
      user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
      locale      TEXT NOT NULL DEFAULT 'pt-BR',
      matches     INTEGER NOT NULL DEFAULT 1, -- partidas online: oponente chegou, sua vez
      tournaments INTEGER NOT NULL DEFAULT 1, -- torneios: check-in, rodada nova, oponente na sala
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS push_subscriptions_owner ON push_subscriptions(owner_hash);
    CREATE INDEX IF NOT EXISTS push_subscriptions_user ON push_subscriptions(user_id);

    CREATE TABLE IF NOT EXISTS server_keys (
      name  TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  // Avisos dos amigos (pedido de amizade, aceite e convite para partida).
  const pushCols = (db.prepare('PRAGMA table_info(push_subscriptions)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!pushCols.includes('friends')) db.exec('ALTER TABLE push_subscriptions ADD COLUMN friends INTEGER NOT NULL DEFAULT 1');
  // Liga por pontos (roadmap E5): começo, última semana, ultrapassagens e o resultado final.
  if (!pushCols.includes('league')) db.exec('ALTER TABLE push_subscriptions ADD COLUMN league INTEGER NOT NULL DEFAULT 1');
  // Gente na fila (ranqueada ou partida rápida) à espera de oponente. `queue_sent_at`: quando este aparelho recebeu o
  // último aviso (ms), para o limite de um por hora.
  if (!pushCols.includes('queue')) db.exec('ALTER TABLE push_subscriptions ADD COLUMN queue INTEGER NOT NULL DEFAULT 1');
  if (!pushCols.includes('queue_sent_at')) db.exec('ALTER TABLE push_subscriptions ADD COLUMN queue_sent_at INTEGER NOT NULL DEFAULT 0');
  // Fuso do aparelho (nome IANA), para o horário de silêncio do aviso da fila. Null: inscrição de antes desta coluna.
  if (!pushCols.includes('tz')) db.exec('ALTER TABLE push_subscriptions ADD COLUMN tz TEXT');
  // Notificações ligadas por padrão (dezembro de 2026): uma vez só, todo tipo de aviso volta a valer em todas as
  // inscrições já gravadas. A marca fica em `server_keys` para não desfazer as escolhas feitas depois.
  if (!db.prepare("SELECT 1 FROM server_keys WHERE name = 'push_defaults_v1'").get()) {
    db.exec(`
      UPDATE push_subscriptions SET matches = 1, tournaments = 1, friends = 1, league = 1;
      INSERT INTO server_keys (name, value) VALUES ('push_defaults_v1', datetime('now'));
    `);
  }
}

/**
 * Amigos (`friends/`): o código de amigo de cada conta (criado na primeira vez que a pessoa
 * abre a lista) e as amizades. Uma linha por par de contas, com a menor id em `user_low`:
 * `pending` enquanto quem não pediu não aceita, `accepted` depois. Recusar ou remover apaga a linha.
 */
function migrateFriends(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS friend_codes (
      user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code       TEXT NOT NULL UNIQUE,         -- 8 letras do alfabeto das salas, para adicionar
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS friendships (
      user_low     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_high    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      requested_by TEXT NOT NULL,                 -- quem pediu (user_low ou user_high)
      status       TEXT NOT NULL DEFAULT 'pending', -- pending | accepted
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      accepted_at  TEXT,
      PRIMARY KEY (user_low, user_high),
      CHECK (user_low < user_high)
    );
    CREATE INDEX IF NOT EXISTS friendships_high ON friendships(user_high);
  `);
}

/**
 * Estatísticas. `matches` guarda a partida e o replay; `match_seats` é a tabela de
 * fatos: uma linha por lado da partida, com todas as dimensões dos filtros
 * (formato, fila, tier, Líderes, quem começou), para que as consultas não
 * precisem de joins. `match_cards` detalha cada carta do deck daquele lado.
 * `listed = 0`: partida que não entra nas estatísticas (Livre, spoilers; ver `countsInStats`).
 */
function migrateStats(db: DB) {
  const cols = (db.prepare('PRAGMA table_info(matches)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!cols.includes('format')) db.exec('ALTER TABLE matches ADD COLUMN format TEXT');
  if (!cols.includes('queue')) db.exec('ALTER TABLE matches ADD COLUMN queue TEXT');
  if (!cols.includes('first_player')) db.exec('ALTER TABLE matches ADD COLUMN first_player INTEGER');
  // JSON { seed, firstPlayer, decks, actions }: permite recalcular as estatísticas.
  if (!cols.includes('replay')) db.exec('ALTER TABLE matches ADD COLUMN replay TEXT');
  db.exec(`
    -- Jogador = conta ("user:<id>") ou, sem login, o navegador (hash do código de dono).
    CREATE TABLE IF NOT EXISTS players (
      id           TEXT PRIMARY KEY,
      owner_hash   TEXT NOT NULL UNIQUE,
      name         TEXT NOT NULL,
      bounty       INTEGER NOT NULL DEFAULT 0,  -- recompensa em Beries (ranqueada)
      ranked_games INTEGER NOT NULL DEFAULT 0,
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Listas exatas usadas em partidas (imutáveis; o deck salvo pode mudar depois).
    CREATE TABLE IF NOT EXISTS deck_lists (
      hash       TEXT PRIMARY KEY,
      leader     TEXT NOT NULL,
      cards      TEXT NOT NULL,                 -- JSON: [{ id, count }]
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS match_seats (
      match_id       INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      seat           INTEGER NOT NULL,
      controller     TEXT NOT NULL,             -- human | bot
      player_id      TEXT REFERENCES players(id),
      deck_id        TEXT,
      deck_hash      TEXT NOT NULL REFERENCES deck_lists(hash),
      leader         TEXT NOT NULL,
      opp_leader     TEXT NOT NULL,
      opp_controller TEXT NOT NULL,
      tier           TEXT,                      -- tier do jogador no momento da partida
      bounty_before  INTEGER,
      bounty_after   INTEGER,
      went_first     INTEGER NOT NULL,
      won            INTEGER NOT NULL,
      mulligan       INTEGER NOT NULL,
      format         TEXT NOT NULL,
      queue          TEXT NOT NULL,
      played_at      TEXT NOT NULL,
      PRIMARY KEY (match_id, seat)
    );
    CREATE INDEX IF NOT EXISTS seats_dims ON match_seats(format, queue, controller, leader);
    CREATE INDEX IF NOT EXISTS seats_matchup ON match_seats(leader, opp_leader);
    CREATE INDEX IF NOT EXISTS seats_player ON match_seats(player_id);

    CREATE TABLE IF NOT EXISTS match_cards (
      match_id INTEGER NOT NULL,
      seat     INTEGER NOT NULL,
      card_id  TEXT NOT NULL,
      copies   INTEGER NOT NULL,                -- cópias no deck
      opening  INTEGER NOT NULL,                -- cópias na mão mantida após o mulligan
      drawn    INTEGER NOT NULL,                -- cópias que passaram pela mão
      played   INTEGER NOT NULL,                -- vezes jogada da mão (inclui Counter)
      PRIMARY KEY (match_id, seat, card_id),
      FOREIGN KEY (match_id, seat) REFERENCES match_seats(match_id, seat) ON DELETE CASCADE
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS match_cards_card ON match_cards(card_id);

    -- Partidas online em andamento (seed, decks e ações): refeitas ao reiniciar o servidor.
    CREATE TABLE IF NOT EXISTS live_matches (
      id         TEXT PRIMARY KEY,
      data       TEXT NOT NULL,                 -- JSON (online/room.ts: RoomData)
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Mesas de Yonko (todos contra todos) abertas ou em andamento: refeitas ao reiniciar o servidor.
    CREATE TABLE IF NOT EXISTS yonko_tables (
      id         TEXT PRIMARY KEY,
      data       TEXT NOT NULL,                 -- JSON (yonko/table.ts: YonkoTableData)
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Perfil público (profiles/): o que cada jogador mostra na página aberta por link.
    -- Sem linha = os padrões (visível, com Líderes e partidas, sem replays e sem decks).
    CREATE TABLE IF NOT EXISTS player_profiles (
      player_id  TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
      visible    INTEGER NOT NULL DEFAULT 1,    -- 0 = o link responde 404 (o dono ainda vê)
      leaders    INTEGER NOT NULL DEFAULT 1,    -- Líderes mais jogados
      matches    INTEGER NOT NULL DEFAULT 1,    -- partidas recentes
      replays    INTEGER NOT NULL DEFAULT 0,    -- replays das partidas recentes
      decks      TEXT NOT NULL DEFAULT '[]',    -- JSON: ids dos decks mostrados (só os do dono, até 6)
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  const seatCols = (db.prepare('PRAGMA table_info(match_seats)').all() as unknown as Array<{ name: string }>).map((c) => c.name);
  if (!seatCols.includes('listed')) {
    db.exec('ALTER TABLE match_seats ADD COLUMN listed INTEGER NOT NULL DEFAULT 1');
    // As partidas dos torneios que já aceitavam spoilers saem das estatísticas.
    const hasTournaments = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'tournament_games'").get();
    if (hasTournaments) {
      db.exec(`UPDATE match_seats SET listed = 0 WHERE match_id IN (
        SELECT g.stats_match_id FROM tournament_games g JOIN tournaments t ON t.id = g.tournament_id
        WHERE t.spoilers = 1 AND g.stats_match_id IS NOT NULL)`);
    }
  }
}

// ------------------------------------------------------------------ partidas online

export function saveLiveMatch(db: DB, id: string, data: unknown) {
  db.prepare(
    `INSERT INTO live_matches (id, data, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
  ).run(id, JSON.stringify(data));
}

export function deleteLiveMatch(db: DB, id: string) {
  db.prepare('DELETE FROM live_matches WHERE id = ?').run(id);
}

export function listLiveMatches(db: DB): Array<{ id: string; data: string }> {
  return db.prepare('SELECT id, data FROM live_matches').all() as Array<{ id: string; data: string }>;
}

// ------------------------------------------------------------------ mesas de Yonko

export function saveYonkoTable(db: DB, id: string, data: unknown) {
  db.prepare(
    `INSERT INTO yonko_tables (id, data, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
  ).run(id, JSON.stringify(data));
}

export function deleteYonkoTable(db: DB, id: string) {
  db.prepare('DELETE FROM yonko_tables WHERE id = ?').run(id);
}

export function listYonkoTables(db: DB): Array<{ id: string; data: string }> {
  return db.prepare('SELECT id, data FROM yonko_tables').all() as Array<{ id: string; data: string }>;
}

// ------------------------------------------------------------------ cartas

/**
 * Junta as artes alternativas já gravadas às da importação: a sincronização dos spoilers
 * importa só algumas coleções, e uma carta reimpressa nelas perderia as artes das outras (e a
 * escolha feita nos decks). As da importação vêm primeiro.
 *
 * Artes vindas de um site de spoilers (`CardArt.spoiler`) são provisórias:
 * - importação oficial que traz arte nova da carta: as do site saem (a mesma arte chega da fonte
 *   oficial com outro identificador); sem arte nova, continuam até a fonte oficial ter as dela;
 * - nova rodada do feed de spoilers (`feed`): quem manda nas artes do feed é o feed (as que ele
 *   não traz mais saem).
 *
 * A gravada que é a mesma impressão de uma nova (mesmo id, ou o mesmo arquivo: `imageHashes`) não
 * se repete: o id dela vira apelido da nova (`CardArt.aliases`), e a escolha feita nos decks com
 * ele continua valendo. Os apelidos já gravados passam adiante.
 */
function keepArts(db: DB, card: CardData, storedData: string, from: { official: boolean; feed: boolean }): CardData {
  let stored: CardArt[] | undefined;
  try {
    stored = (JSON.parse(storedData) as CardData).arts;
  } catch {
    return card;
  }
  if (!stored?.length) return card;
  const hashOf = imageHashes(db);
  const fresh = (card.arts ?? []).map((a) => ({ ...a }));
  const mainHash = hashOf(card.imageUrl);
  const keys = (id: string) => [id, printKey(id)];
  /** A arte nova que é a gravada `a`; null = é a imagem principal; undefined = nenhuma. */
  const twinOf = (a: CardArt): CardArt | null | undefined => {
    if (a.imageUrl === card.imageUrl) return null;
    // Pelo id da arte, não só pela URL: a mesma arte já copiada para a CDN própria tem outro endereço.
    const byId = fresh.find((f) => f.imageUrl === a.imageUrl || keys(f.id).some((k) => keys(a.id).includes(k)));
    if (byId) return byId;
    // Pelo conteúdo: a lista oficial e a optcgapi dão ids diferentes ao mesmo arquivo ("OP05-067_P1" e "OP05-067_p1").
    const hash = hashOf(a.imageUrl);
    if (!hash) return undefined;
    if (hash === mainHash) return null;
    return fresh.find((f) => hashOf(f.imageUrl) === hash);
  };
  const addAliases = (to: CardArt, from: CardArt) => {
    const ids = [...(to.aliases ?? []), ...(from.id !== to.id ? [from.id] : []), ...(from.aliases ?? [])].filter((id) => id !== to.id);
    if (ids.length) to.aliases = [...new Set(ids)];
  };
  let extra: CardArt[] = [];
  for (const a of stored) {
    const twin = twinOf(a);
    if (twin) addAliases(twin, a);
    if (twin !== undefined) continue;
    // Duas gravadas com o mesmo arquivo: fica a primeira.
    const hash = hashOf(a.imageUrl);
    const same = hash ? extra.find((e) => hashOf(e.imageUrl) === hash) : undefined;
    if (same) {
      const copy = { ...same };
      addAliases(copy, a);
      extra = extra.map((e) => (e === same ? copy : e));
    } else extra.push(a);
  }
  if (fresh.some((f) => f.aliases)) card = { ...card, arts: fresh };
  // Arte oficial com a imagem de outra carta (gravada antes de `imageOfOtherCard` existir): sai.
  if (from.official) extra = extra.filter((a) => a.spoiler || !imageOfOtherCard(card.id, a.id));
  const storedIds = new Set(stored.flatMap((a) => [a.id, printKey(a.id)]));
  const newOfficialArt = from.official && (card.arts ?? []).some((a) => !a.spoiler && !storedIds.has(a.id) && !storedIds.has(printKey(a.id)));
  if (newOfficialArt || from.feed) extra = extra.filter((a) => !a.spoiler);
  return extra.length ? { ...card, arts: [...(card.arts ?? []), ...extra] } : card;
}

/**
 * Hash do conteúdo de uma imagem: o `?v=` do endereço na CDN própria, ou o da cópia já feita do
 * endereço de origem (`card_images`). Sem cópia, undefined.
 */
function imageHashes(db: DB): (url: string | undefined) => string | undefined {
  const query = db.prepare("SELECT hash FROM card_images WHERE source_url = ? AND object_key <> '' AND hash <> ''");
  const memo = new Map<string, string | undefined>();
  return (url) => {
    if (!url) return undefined;
    if (!memo.has(url)) memo.set(url, url.match(/[?&]v=([0-9a-f]+)/)?.[1] ?? (query.get(url) as { hash: string } | undefined)?.hash);
    return memo.get(url);
  };
}

/**
 * A impressão de uma arte pelo identificador: a optcgapi às vezes põe um sufixo aleatório no nome do
 * arquivo ("OP17-119_p1_leUYdJN"), e a mesma impressão na lista oficial é "OP17-119_p1".
 */
function printKey(id: string): string {
  const m = id.match(/^([A-Z]+\d*-\d+(?:_[a-z]+\d+)?)_[A-Za-z0-9]{7}$/);
  return m ? m[1] : id;
}

/**
 * Imagem (e artes) que a importação traz com o endereço de origem e que já estão copiadas na CDN
 * própria: fica o endereço da CDN que a carta já tinha, sem esperar a próxima cópia.
 */
function keepMirrored(db: DB, card: CardData, storedData: string): CardData {
  let stored: CardData;
  try {
    stored = JSON.parse(storedData) as CardData;
  } catch {
    return card;
  }
  const mirror = db.prepare("SELECT object_key, hash FROM card_images WHERE source_url = ? AND object_key <> ''");
  const copyOf = (url: string | undefined, candidates: Array<string | undefined>) => {
    if (!url) return undefined;
    const m = mirror.get(url) as { object_key: string; hash: string } | undefined;
    return m && candidates.find((c) => c?.endsWith(`/${m.object_key}?v=${m.hash}`));
  };
  const storedUrls = [stored.imageUrl, ...(stored.arts ?? []).map((a) => a.imageUrl)];
  const imageUrl = copyOf(card.imageUrl, storedUrls);
  const arts = card.arts?.map((a) => {
    const url = copyOf(a.imageUrl, storedUrls);
    return url ? { ...a, imageUrl: url } : a;
  });
  const changed = imageUrl || arts?.some((a, i) => a !== card.arts![i]);
  return changed ? { ...card, ...(imageUrl ? { imageUrl } : {}), ...(arts ? { arts } : {}) } : card;
}

/**
 * Carta que já está no banco ganha artes novas, sem mexer nos dados nem na imagem dela: a SP de
 * uma carta antiga que sai numa coleção nova. Devolve o JSON novo da carta, ou null se não há
 * arte nova. Arte oficial nova tira as do site de spoilers (ver `keepArts`).
 */
function addArts(db: DB, storedData: string, arts: CardArt[]): string | null {
  let stored: CardData;
  try {
    stored = JSON.parse(storedData) as CardData;
  } catch {
    return null;
  }
  // A imagem principal também pelo id: a cópia na CDN própria tem outro endereço e o mesmo nome de arquivo.
  const have = new Set([stored.imageUrl, stored.imageUrl && artId(stored.imageUrl), ...(stored.arts ?? []).flatMap((a) => [a.imageUrl, a.id, printKey(a.id)])]);
  // E pelo conteúdo: o mesmo arquivo com outro id (ver `keepArts`).
  const hashOf = imageHashes(db);
  const hashes = new Set([stored.imageUrl, ...(stored.arts ?? []).map((a) => a.imageUrl)].map(hashOf).filter(Boolean));
  const fresh = arts.filter((a) => !have.has(a.imageUrl) && !have.has(a.id) && !have.has(printKey(a.id)) && !hashes.has(hashOf(a.imageUrl)));
  if (!fresh.length) return null;
  const official = fresh.some((a) => !a.spoiler);
  const kept = (stored.arts ?? []).filter((a) => !official || !a.spoiler);
  return JSON.stringify({ ...stored, arts: [...kept, ...fresh] });
}

/**
 * Artes de cartas de outras coleções reimpressas numa coleção ainda em spoiler (`sp_cards` do
 * optcgleaks): as de `extra` passam a ser as artes de spoiler da coleção `set` em cada carta.
 * Carta que não está no banco fica de fora. Com `prune`, as artes de spoiler dessa coleção que
 * não estão mais em `extra` saem (o site trocou o arquivo ou desmentiu a carta).
 */
export function syncSpoilerArts(db: DB, set: string, extra: ReadonlyMap<string, CardArt[]>, opts: { prune?: boolean } = {}): { cards: number; added: number; removed: number } {
  const result = { cards: 0, added: 0, removed: 0 };
  const ids = new Set(extra.keys());
  if (opts.prune) {
    // O marcador entra no LIKE como texto: a coleção é só letras e números.
    const marker = `%"spoiler":${JSON.stringify(set).replace(/[%_]/g, '')}%`;
    // As cartas da própria coleção ficam de fora: as artes delas vêm com a carta (upsertCards).
    for (const r of db.prepare('SELECT id FROM cards WHERE set_code <> ? AND data LIKE ?').all(set, marker) as unknown as Array<{ id: string }>) ids.add(r.id);
  }
  for (const id of ids) if (id.split('-')[0] === set) ids.delete(id);
  if (!ids.size) return result;
  const get = db.prepare('SELECT data FROM cards WHERE id = ?');
  const update = db.prepare('UPDATE cards SET data = ? WHERE id = ?');
  transaction(db, () => {
    for (const id of ids) {
      const row = get.get(id) as { data: string } | undefined;
      if (!row) continue;
      let stored: CardData;
      try {
        stored = JSON.parse(row.data) as CardData;
      } catch {
        continue;
      }
      // Sem imagem (imagens desligadas na fonte) não há arte para escolher.
      if (!stored.imageUrl) continue;
      const current = stored.arts ?? [];
      const others = current.filter((a) => a.spoiler !== set);
      const mine = new Map(current.filter((a) => a.spoiler === set).map((a) => [a.id, a]));
      const taken = new Set([stored.imageUrl, artId(stored.imageUrl), ...others.flatMap((a) => [a.imageUrl, a.id])]);
      const incoming = (extra.get(id) ?? []).filter((a) => !taken.has(a.id) && !taken.has(a.imageUrl));
      // A arte que já estava fica como está (o endereço pode já ser o da CDN própria).
      const next = [...others, ...(opts.prune ? [] : [...mine.values()].filter((a) => !incoming.some((i) => i.id === a.id))), ...incoming.map((a) => mine.get(a.id) ?? a)];
      const added = incoming.filter((a) => !mine.has(a.id)).length;
      const removed = current.length + added - next.length;
      if (!added && !removed) continue;
      const { arts: _arts, ...rest } = stored;
      update.run(JSON.stringify(next.length ? { ...rest, arts: next } : rest), id);
      result.cards++;
      result.added += added;
      result.removed += removed;
    }
  });
  return result;
}

/**
 * A imagem é uma das oficiais da Bandai dessa carta (card_official_images): o endereço da lista
 * oficial ou a cópia dele na CDN própria (`…/<objeto>?v=<hash>`).
 */
export function isOfficialImage(db: DB, cardId: string, imageUrl: string | undefined): boolean {
  if (!imageUrl) return false;
  const row = db
    .prepare(
      `SELECT 1 FROM card_official_images o
       LEFT JOIN card_images m ON m.source_url = o.image_url AND m.object_key <> ''
       WHERE o.card_id = @id
         AND (o.image_url = @url
           OR substr(@url, -length('/' || m.object_key || '?v=' || m.hash)) = '/' || m.object_key || '?v=' || m.hash)
       LIMIT 1`,
    )
    .get({ id: cardId, url: imageUrl });
  return Boolean(row);
}

/**
 * Carta provisória (spoiler) que já ganhou a imagem oficial fica com ela: o site de spoilers
 * continua mandando a foto da revelação a cada rodada.
 */
function keepOfficialImage(db: DB, card: CardData, storedData: string): CardData {
  let stored: CardData;
  try {
    stored = JSON.parse(storedData) as CardData;
  } catch {
    return card;
  }
  if (stored.imageUrl === card.imageUrl || !isOfficialImage(db, card.id, stored.imageUrl)) return card;
  const kept: CardData = { ...card, imageUrl: stored.imageUrl };
  if (stored.imageLang) kept.imageLang = stored.imageLang;
  else delete kept.imageLang;
  return kept;
}

export function upsertCards(
  db: DB,
  cards: CardData[],
  opts: {
    provisional: boolean;
    source: string;
    raw?: Map<string, unknown>;
    /**
     * Cartas de que a fonte só trouxe impressões de outra coleção (a SP de uma carta antiga dentro
     * da coleção nova): a que já é oficial no banco só ganha as artes; as outras são gravadas inteiras.
     */
    artOnly?: ReadonlySet<string>;
    /**
     * Rodada completa do feed de spoilers (todas as fontes responderam): as artes de spoiler
     * (`CardArt.spoiler`) que o feed não traz mais saem da carta. Sem isto, ficam as já gravadas.
     */
    feedArts?: boolean;
    /**
     * A fonte não traz imagem (a lista oficial sem a CDN própria: as imagens dela não abrem em outro
     * site): a carta que entra sem imagem fica com a que já tinha, e com as artes dela.
     */
    keepImage?: boolean;
  },
): { written: number; skipped: number } {
  const existing = db.prepare('SELECT provisional, data FROM cards WHERE id = ?');
  const setData = db.prepare("UPDATE cards SET data = ?, updated_at = datetime('now') WHERE id = ?");
  const from = { official: !opts.provisional, feed: opts.provisional && opts.feedArts === true };
  const write = db.prepare(`
    INSERT INTO cards (id, set_code, name, category, data, provisional, source, raw, updated_at, added_at)
    VALUES (@id, @set_code, @name, @category, @data, @provisional, @source, @raw, datetime('now'), datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      set_code = excluded.set_code, name = excluded.name, category = excluded.category,
      data = excluded.data, provisional = excluded.provisional, source = excluded.source,
      raw = excluded.raw, updated_at = excluded.updated_at
  `);
  let written = 0;
  let skipped = 0;
  transaction(db, () => {
    for (const card of cards) {
      let c = fixCard(card);
      const row = existing.get(c.id) as { provisional: number; data: string } | undefined;
      // Dados provisórios nunca sobrescrevem dados vindos da API.
      if (opts.provisional && row && !row.provisional) {
        skipped++;
        continue;
      }
      if (!opts.provisional && opts.artOnly?.has(c.id)) {
        if (row && !row.provisional) {
          const data = addArts(db, row.data, c.arts ?? []);
          if (data) {
            setData.run(data, c.id);
            written++;
          } else skipped++;
          continue;
        }
        // Carta que o banco não tem (ou só provisória): entra inteira, com a primeira impressão como imagem.
        const arts = c.arts?.filter((a) => a.imageUrl !== c.imageUrl);
        const { arts: _arts, ...rest } = c;
        c = (arts?.length ? { ...rest, arts } : rest) as typeof c;
      }
      if (row && opts.keepImage && !c.imageUrl) {
        const stored = JSON.parse(row.data) as CardData;
        if (stored.imageUrl) c = { ...c, imageUrl: stored.imageUrl, ...(stored.imageLang ? { imageLang: stored.imageLang } : {}) };
      }
      if (row) c = keepArts(db, c, row.data, from);
      if (row && opts.provisional) c = keepOfficialImage(db, c, row.data);
      else if (row) c = keepMirrored(db, c, row.data);
      write.run({
        id: c.id,
        set_code: c.set ?? c.id.split('-')[0],
        name: c.name,
        category: c.category,
        data: JSON.stringify(c),
        provisional: opts.provisional ? 1 : 0,
        source: opts.source,
        raw: opts.raw?.has(c.id) ? JSON.stringify(opts.raw.get(c.id)) : null,
      });
      written++;
    }
  });
  return { written, skipped };
}

/** Coleções oficiais pela lista da Bandai que a optcgapi ainda não publicou (coleção -> origem). */
export function listReleases(db: DB): Map<string, string> {
  const rows = db.prepare('SELECT set_code, source FROM set_releases ORDER BY set_code').all() as unknown as Array<{ set_code: string; source: string }>;
  return new Map(rows.map((r) => [r.set_code, r.source]));
}

/** A coleção virou oficial pela lista (`source`) e fica esperando a API; `null` = a API já a publicou. */
export function setListRelease(db: DB, set: string, source: string | null): void {
  if (source === null) db.prepare('DELETE FROM set_releases WHERE set_code = ?').run(set);
  else db.prepare('INSERT INTO set_releases (set_code, source) VALUES (?, ?) ON CONFLICT(set_code) DO UPDATE SET source = excluded.source').run(set, source);
}

/** Origem das cartas de spoiler (data/spoilers). Elas são provisórias: a API oficial as substitui. */
export const SPOILER_SOURCE = 'spoiler:';

/** Cartas de spoiler que ainda não chegaram na API oficial. */
export function pendingSpoilers(db: DB): string[] {
  return (
    db.prepare(`SELECT id FROM cards WHERE provisional = 1 AND source LIKE '${SPOILER_SOURCE}%' ORDER BY id`).all() as unknown as Array<{
      id: string;
    }>
  ).map((r) => r.id);
}

/**
 * Spoilers novos: cartas ainda não lançadas que entraram no banco nos últimos `days` dias, da mais nova para a
 * mais antiga (`addedAt` em ISO, UTC). A carta que vira oficial sai da lista; a que já estava no banco antes da
 * coluna `added_at` não tem data e nunca entra.
 */
export function recentSpoilers(db: DB, days: number, limit: number) {
  const rows = db
    .prepare(
      `SELECT ${CARD_COLUMNS}, c.added_at FROM ${CARD_FROM}
       WHERE c.provisional = 1 AND c.source LIKE '${SPOILER_SOURCE}%' AND c.added_at >= datetime('now', ?)
       ORDER BY c.added_at DESC, c.id LIMIT ?`,
    )
    .all(`-${days} days`, limit) as unknown as Array<CardRow & { added_at: string }>;
  return rows.map((r) => ({ card: toCard(r), addedAt: `${r.added_at.replace(' ', 'T')}Z` }));
}

/** Coleções (pelo número da carta, como nas regras de spoilers) que ainda têm cartas de spoiler. */
export function spoilerSetCodes(db: DB): Set<string> {
  return new Set(pendingSpoilers(db).map((id) => id.split('-')[0]));
}

/**
 * Apaga as cartas de spoiler de uma origem que não estão mais nela (número corrigido,
 * carta desmentida). `source` é um padrão LIKE; `set` limita a uma coleção.
 */
export function pruneSpoilers(db: DB, keep: Iterable<string>, where: { source: string; set?: string }): number {
  const keepSet = new Set(keep);
  const rows = db
    .prepare(`SELECT id FROM cards WHERE provisional = 1 AND source LIKE ? ${where.set ? 'AND set_code = ?' : ''}`)
    .all(...[where.source, ...(where.set ? [where.set] : [])]) as unknown as Array<{ id: string }>;
  const gone = rows.map((r) => r.id).filter((id) => !keepSet.has(id));
  const del = db.prepare('DELETE FROM cards WHERE id = ? AND provisional = 1');
  transaction(db, () => gone.forEach((id) => del.run(id)));
  return gone.length;
}

/** A coleção já tem cartas vindas da API oficial. */
export function hasOfficialCards(db: DB, set: string): boolean {
  return Boolean(db.prepare('SELECT 1 FROM cards WHERE set_code = ? AND provisional = 0 LIMIT 1').get(set));
}

type CardRow = { data: string; provisional: number; e_text: string | null; e_trigger: string | null; e_base: string | null };
/** As colunas de `CardRow`: a carta e o texto para o motor (card_engine_texts), se houver. */
const CARD_COLUMNS = 'c.data, c.provisional, e.text AS e_text, e.trigger AS e_trigger, e.base_key AS e_base';
const CARD_FROM = 'cards c LEFT JOIN card_engine_texts e ON e.card_id = c.id';
// Correções de nome/tipos e errata valem também para as cartas já gravadas (importadas antes de a correção entrar na tabela).
// O texto para o motor só vale enquanto o texto oficial for o mesmo de quando foi escrito.
const toCard = (r: CardRow) => {
  const card: CardData & { provisional: boolean } = { ...fixCard(JSON.parse(r.data) as CardData), provisional: Boolean(r.provisional) };
  if (r.e_text !== null && r.e_base === officialTextKey(card)) card.engineText = { text: r.e_text, ...(r.e_trigger ? { trigger: r.e_trigger } : {}) };
  return card;
};

export function listCards(db: DB, set?: string) {
  const rows = (
    set
      ? db.prepare(`SELECT ${CARD_COLUMNS} FROM ${CARD_FROM} WHERE c.set_code = ? ORDER BY c.id`).all(set)
      : db.prepare(`SELECT ${CARD_COLUMNS} FROM ${CARD_FROM} ORDER BY c.id`).all()
  ) as unknown as CardRow[];
  return rows.map(toCard);
}

/** Todos os Líderes (para escolher o oponente na fila casual). */
export function listLeaders(db: DB) {
  const rows = db.prepare(`SELECT ${CARD_COLUMNS} FROM ${CARD_FROM} WHERE c.category = 'leader' ORDER BY c.id`).all() as unknown as CardRow[];
  return rows.map(toCard);
}

export function getCards(db: DB, ids: string[]) {
  if (!ids.length) return [];
  const rows = db
    .prepare(`SELECT ${CARD_COLUMNS} FROM ${CARD_FROM} WHERE c.id IN (${ids.map(() => '?').join(',')})`)
    .all(...ids) as unknown as CardRow[];
  return rows.map(toCard);
}

export function countCards(db: DB): number {
  return (db.prepare('SELECT COUNT(*) AS n FROM cards').get() as unknown as { n: number }).n;
}

// ------------------------------------------------------------------ traduções

export interface TranslationRow {
  card_id: string;
  text: string;
  trigger: string | null;
}

export function upsertTranslations(db: DB, lang: string, rows: Array<{ id: string; text: string; trigger?: string }>) {
  const write = db.prepare(`
    INSERT INTO card_translations (card_id, lang, text, trigger, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(card_id, lang) DO UPDATE SET text = excluded.text, trigger = excluded.trigger,
      updated_at = excluded.updated_at
  `);
  transaction(db, () => {
    for (const r of rows) write.run(r.id, lang, r.text, r.trigger ?? null);
  });
}

export function getTranslations(db: DB, lang: string, ids?: string[]): Map<string, TranslationRow> {
  const rows = (
    ids
      ? ids.length
        ? db
            .prepare(`SELECT card_id, text, trigger FROM card_translations WHERE lang = ? AND card_id IN (${ids.map(() => '?').join(',')})`)
            .all(lang, ...ids)
        : []
      : db.prepare('SELECT card_id, text, trigger FROM card_translations WHERE lang = ?').all(lang)
  ) as unknown as TranslationRow[];
  return new Map(rows.map((r) => [r.card_id, r]));
}

// ------------------------------------------------------------------ decks

/** builtin = vem de data/decks (recriado a cada início); user = montado pelo jogador. */
export type DeckKind = 'builtin' | 'user';
/** Grupo de um deck pronto: 'meta' = deck do meta global (data/decks/meta), jogado pelo Bot do Time. */
/** `meta`: decks do meta global (data/decks/meta); `allblue`: decks prontos do All Blue (data/decks/allblue). */
export type DeckGroup = 'meta' | 'allblue';
export type StoredDeck = DeckList & { kind: DeckKind; updatedAt: string; ownerHash: string | null; group: DeckGroup | null };

/** Grava um deck. O dono só é definido na criação (um update nunca troca o dono). */
export function upsertDeck(db: DB, deck: DeckList, kind: DeckKind = 'builtin', ownerHash: string | null = null, group: DeckGroup | null = null) {
  db.prepare(`
    INSERT INTO decks (id, name, leader, cards, arts, kind, owner_hash, deck_group, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, leader = excluded.leader,
      cards = excluded.cards, arts = excluded.arts, kind = excluded.kind, deck_group = excluded.deck_group, updated_at = excluded.updated_at
  `).run(
    deck.id,
    deck.name,
    deck.leader,
    JSON.stringify(deck.cards),
    deck.arts && Object.keys(deck.arts).length ? JSON.stringify(deck.arts) : null,
    kind,
    ownerHash,
    group,
  );
  // Versões do deck (decks/versions.ts): a lista nova entra na linha do tempo se mudou.
  recordDeckVersion(db, deck);
}

type DeckRow = {
  id: string;
  name: string;
  leader: string;
  cards: string;
  arts: string | null;
  kind: DeckKind;
  updated_at: string;
  owner_hash: string | null;
  deck_group: string | null;
};
const DECK_COLS = 'id, name, leader, cards, arts, kind, updated_at, owner_hash, deck_group';
const toDeck = (r: DeckRow): StoredDeck => ({
  id: r.id,
  name: r.name,
  leader: r.leader,
  cards: JSON.parse(r.cards),
  ...(r.arts ? { arts: JSON.parse(r.arts) as Record<string, string> } : {}),
  kind: r.kind,
  updatedAt: r.updated_at,
  ownerHash: r.owner_hash,
  group: r.deck_group === 'meta' || r.deck_group === 'allblue' ? r.deck_group : null,
});

export function listDecks(db: DB): StoredDeck[] {
  return (
    db.prepare(`SELECT ${DECK_COLS} FROM decks ORDER BY kind = 'builtin', updated_at DESC, id`).all() as unknown as DeckRow[]
  ).map(toDeck);
}

/** Um deck da casa com o Líder: o do meta antes, depois um pronto, por último um do All Blue (o deck provável do bot, D2). */
export function builtinDeckForLeader(db: DB, leader: string): StoredDeck | null {
  const row = db
    .prepare(
      `SELECT ${DECK_COLS} FROM decks WHERE kind = 'builtin' AND leader = ?
       ORDER BY CASE deck_group WHEN 'meta' THEN 0 WHEN 'allblue' THEN 2 ELSE 1 END, id LIMIT 1`,
    )
    .get(leader) as unknown as DeckRow | undefined;
  return row ? toDeck(row) : null;
}

export function getDeck(db: DB, id: string): StoredDeck | null {
  const row = db.prepare(`SELECT ${DECK_COLS} FROM decks WHERE id = ?`).get(id) as unknown as DeckRow | undefined;
  return row ? toDeck(row) : null;
}

/** Só o nome (o dono e as cartas continuam). */
export function renameDeck(db: DB, id: string, name: string): boolean {
  return Number(db.prepare(`UPDATE decks SET name = ?, updated_at = datetime('now') WHERE id = ? AND kind = 'user'`).run(name, id).changes) > 0;
}

export function deleteDeck(db: DB, id: string): boolean {
  return Number(db.prepare(`DELETE FROM decks WHERE id = ? AND kind = 'user'`).run(id).changes) > 0;
}

/** Marca ou desmarca um deck como favorito de quem pede (conta ou navegador). */
export function setDeckFavorite(db: DB, ownerHash: string, deckId: string, on: boolean) {
  if (on) db.prepare('INSERT OR IGNORE INTO deck_favorites (owner_hash, deck_id) VALUES (?, ?)').run(ownerHash, deckId);
  else db.prepare('DELETE FROM deck_favorites WHERE owner_hash = ? AND deck_id = ?').run(ownerHash, deckId);
}

/** Ids dos decks favoritos de quem pede. */
export function deckFavorites(db: DB, ownerHash: string | null): Set<string> {
  if (!ownerHash) return new Set();
  const rows = db.prepare('SELECT deck_id FROM deck_favorites WHERE owner_hash = ?').all(ownerHash) as Array<{ deck_id: string }>;
  return new Set(rows.map((r) => r.deck_id));
}

/** Partidas jogadas por pessoas (não pelo robô) com cada deck salvo. */
export function deckGames(db: DB): Map<string, number> {
  const rows = db
    .prepare("SELECT deck_id, COUNT(*) AS n FROM match_seats WHERE controller = 'human' AND deck_id IS NOT NULL GROUP BY deck_id")
    .all() as Array<{ deck_id: string; n: number }>;
  return new Map(rows.map((r) => [r.deck_id, Number(r.n)]));
}

/** Última partida de quem pede com cada deck (para "Recentes"). */
export function deckLastPlayed(db: DB, ownerHash: string | null): Map<string, string> {
  if (!ownerHash) return new Map();
  const rows = db
    .prepare(
      `SELECT s.deck_id, MAX(s.played_at) AS at FROM match_seats s JOIN players p ON p.id = s.player_id
       WHERE p.owner_hash = ? AND s.deck_id IS NOT NULL GROUP BY s.deck_id`,
    )
    .all(ownerHash) as Array<{ deck_id: string; at: string }>;
  return new Map(rows.map((r) => [r.deck_id, r.at]));
}

// ------------------------------------------------------------------ partidas

export function recentMatches(db: DB, limit = 20) {
  return db
    .prepare(
      `SELECT id, seed, mode, deck0, deck1, winner, turns, reason, format, queue, first_player, created_at
       FROM matches ORDER BY id DESC LIMIT ?`,
    )
    .all(limit);
}
