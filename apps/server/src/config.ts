// Configurações do servidor via variáveis de ambiente.

const off = (v: string | undefined) => /^(off|0|false|no|nao|não)$/i.test(v ?? '');

export interface ServerOptions {
  /** CARD_IMAGES=off desliga as imagens oficiais: as URLs nem chegam ao navegador. */
  cardImages: boolean;
  /** CARD_CDN_URL: endereço público da CDN própria das imagens (card-cdn/); null = imagens nas fontes. */
  cardCdn?: string | null;
  /** GOOGLE_CLIENT_ID: Client ID do OAuth (tipo "Aplicativo da Web"). Sem ele, o login fica desligado. */
  googleClientId?: string | null;
  /**
   * ADMIN_EMAILS: e-mails (separados por vírgula) das contas Google que são sempre
   * administradoras. É assim que o primeiro admin aparece; os outros perfis são
   * dados por um admin na tela de perfis.
   */
  adminEmails?: string[];
  /**
   * ONLINE_BOT_ROOMS: treino contra o bot transmitido (o servidor joga pelo bot e a
   * partida aparece em "Assistir"; exige login). "off" desliga: some a opção
   * "Transmitir esta partida" e essas salas deixam de aparecer na lista para assistir.
   */
  onlineBotRooms?: boolean;
  /**
   * ONLINE_MAX_ROOMS / ONLINE_MAX_BOT_ROOMS: tetos de salas ativas no servidor (todas e
   * só as de treino contra o bot). Cada sala custa memória e CPU, e criar uma não exige
   * login; os padrões estão em online/lobby.ts (DEFAULT_LIMITS).
   */
  onlineLimits?: { maxRooms?: number; maxBotRooms?: number };
  /**
   * TOURNAMENT_IDLE_SECONDS: nas partidas de torneio, segundos sem o jogador mexer em nada na própria vez até
   * ele contar como ausente (o Judge e o organizador são chamados). Sem a variável, 5 minutos (`INACTIVE_MS`,
   * em online/room.ts); "off" desliga (null).
   */
  tournamentIdleMs?: number | null;
  /**
   * PUSH: notificações no celular (Web Push). "off" desliga: some a opção nas
   * configurações do app. As chaves VAPID são geradas na primeira vez e guardadas no
   * banco; VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY (base64url) fixam outras.
   */
  push?: boolean;
  vapidKeys?: { publicKey?: string | null; privateKey?: string | null };
  /** VAPID_SUBJECT: contato do servidor para os serviços de push (mailto: ou https:). */
  vapidSubject?: string;
  /** Apoio ao projeto (Pix, Apoia.se, meta do mês). Sem nada configurado, o item "Apoiar" some do site. */
  support?: SupportOptions;
  /**
   * REPLAY_EMBED_ORIGINS: sites (origens, separadas por vírgula ou espaço, ex.: https://sweetapp.com.br)
   * que podem pôr a página `/replay/<id>` num iframe e mandar comandos por postMessage. Vazio = só o próprio site.
   */
  replayEmbedOrigins?: string[];
  /** REPLAY_LINK_SECRET: segredo das assinaturas dos links de replay (sem ele, um gerado e guardado no banco). */
  replayLinkSecret?: string | null;
  /**
   * Meta global: estatísticas das filas do TCG Matchmaking pela OPTCG Logpose API
   * (GLOBAL_STATS_API_KEY, GLOBAL_STATS_CLIENT, GLOBAL_STATS_API_URL). Sem a chave, o recurso
   * fica desligado e o escopo "Global" some das Estatísticas.
   */
  globalStats?: GlobalStatsOptions | null;
  /**
   * Bot do Time: o agente fora da partida (guia → perfil, revisão de partidas, explicações) pelo SDK da
   * Anthropic (BOT_AGENT_API_KEY, BOT_AGENT_MODEL). Sem a chave, os botões somem e o CLI avisa.
   */
  botAgent?: BotAgentOptions | null;
  /**
   * Rotina semanal do pacote do meta (META_PACK, META_PACK_WEEKDAY, META_PACK_HOUR, META_PACK_TZ) e a senha de
   * quem baixa o pacote de fora do site (META_PACK_TOKEN).
   */
  metaPack?: MetaPackOptions;
}

export interface MetaPackOptions {
  /** META_PACK=off desliga a rotina agendada (o botão do Dev e o CLI continuam). */
  enabled: boolean;
  /** Dia da semana (0 = domingo; padrão 1, segunda), hora local (padrão 1) e fuso (padrão America/Sao_Paulo). */
  schedule: { weekday: number; hour: number; timeZone: string };
  /** META_PACK_TOKEN: senha (24 caracteres ou mais) de quem lê o pacote sem conta, como a sessão agendada. Segredo: só no `deploy.env`. */
  token: string | null;
}

/** Tamanho mínimo da senha do pacote: abaixo disso ela é ignorada (o endereço fica só para o perfil Dev). */
export const META_PACK_TOKEN_MIN = 24;

export function metaPackOptions(env = process.env): MetaPackOptions {
  const int = (v: string | undefined, min: number, max: number, fallback: number) => {
    const n = Number(v);
    return v?.trim() && Number.isInteger(n) && n >= min && n <= max ? n : fallback;
  };
  let timeZone = env.META_PACK_TZ?.trim() || 'America/Sao_Paulo';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    timeZone = 'America/Sao_Paulo';
  }
  const token = env.META_PACK_TOKEN?.trim() ?? '';
  return {
    // Como as outras rotinas periódicas, a agenda não roda nos testes (o servidor dos testes de ponta a ponta sobe o index.ts).
    enabled: !off(env.META_PACK) && env.NODE_ENV !== 'test',
    schedule: { weekday: int(env.META_PACK_WEEKDAY, 0, 6, 1), hour: int(env.META_PACK_HOUR, 0, 23, 1), timeZone },
    token: token.length >= META_PACK_TOKEN_MIN ? token : null,
  };
}

export interface BotAgentOptions {
  /** BOT_AGENT_API_KEY: chave da API da Anthropic (segredo: só no `deploy.env`). */
  apiKey: string;
  /** BOT_AGENT_MODEL: modelo (padrão claude-opus-5-5). */
  model: string;
}

export function botAgentOptions(env = process.env): BotAgentOptions | null {
  const apiKey = env.BOT_AGENT_API_KEY?.trim();
  if (!apiKey) return null;
  return { apiKey, model: env.BOT_AGENT_MODEL?.trim() || 'claude-opus-5-5' };
}

export interface GlobalStatsOptions {
  /** GLOBAL_STATS_API_KEY: chave dada pelo mantenedor da API (segredo: só no `deploy.env`). */
  apiKey: string;
  /** GLOBAL_STATS_CLIENT: o `x-client-name` cadastrado junto com a chave (padrão `gumgum`). */
  client: string;
  /** GLOBAL_STATS_API_URL: endereço da API (padrão https://optcg-api.vercel.app). */
  apiUrl: string;
}

export interface SupportOptions {
  /** SUPPORT_PIX_KEY / SUPPORT_PIX_NAME / SUPPORT_PIX_CITY: chave Pix (de preferência aleatória), nome e cidade do recebedor. */
  pixKey?: string | null;
  pixName?: string | null;
  pixCity?: string | null;
  /** SUPPORT_COFFEE_URL: página de doação avulsa com cartão (opcional; o "Cafezim" é o Pix). */
  coffeeUrl?: string | null;
  /** SUPPORT_MONTHLY_URL: página dos planos mensais (a campanha na Apoia.se). */
  monthlyUrl?: string | null;
  /** SUPPORT_GOAL_BRL: custo mensal do site (VPS + domínios), mostrado como meta. */
  goalBrl?: number | null;
  /** SUPPORT_CONTACT_URL: contato para lojas que querem patrocinar (mailto: ou link). */
  contactUrl?: string | null;
  /**
   * APOIASE_API_KEY / APOIASE_API_SECRET: chave e segredo da API pública da Apoia.se (pedidos
   * na Central de Ajuda deles). Com os dois, o plano mensal vem da Apoia.se pelo e-mail da conta.
   */
  apoiaseKey?: string | null;
  apoiaseSecret?: string | null;
  /** APOIASE_API_URL: endereço da API (padrão https://api.apoia.se). */
  apoiaseUrl?: string | null;
  /** KOFI_WEBHOOK_TOKEN: token de verificação do webhook do Ko-fi (sem ele, o webhook fica desligado). */
  kofiToken?: string | null;
}

const positiveInt = (v: string | undefined) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export const parseEmails = (v: string | undefined) =>
  (v ?? '')
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes('@'));

const text = (v: string | undefined) => v?.trim() || null;
/** Só links http(s) e mailto: (o valor vai parar num href). */
const link = (v: string | undefined) => {
  const t = text(v);
  return t && /^(https?:\/\/|mailto:)/i.test(t) ? t : null;
};
const money = (v: string | undefined) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
};

export function supportOptions(env = process.env): SupportOptions {
  return {
    pixKey: text(env.SUPPORT_PIX_KEY),
    pixName: text(env.SUPPORT_PIX_NAME),
    pixCity: text(env.SUPPORT_PIX_CITY),
    coffeeUrl: link(env.SUPPORT_COFFEE_URL),
    monthlyUrl: link(env.SUPPORT_MONTHLY_URL),
    goalBrl: money(env.SUPPORT_GOAL_BRL),
    contactUrl: link(env.SUPPORT_CONTACT_URL),
    apoiaseKey: text(env.APOIASE_API_KEY),
    apoiaseSecret: text(env.APOIASE_API_SECRET),
    apoiaseUrl: link(env.APOIASE_API_URL)?.replace(/\/+$/, '') ?? 'https://api.apoia.se',
    kofiToken: text(env.KOFI_WEBHOOK_TOKEN),
  };
}

/** Origens válidas (`https://host[:porta]`, sem caminho); o resto é ignorado. */
export const parseOrigins = (v: string | undefined) =>
  [
    ...new Set(
      (v ?? '')
        .split(/[,;\s]+/)
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter((o) => /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i.test(o))
        .map((o) => o.toLowerCase()),
    ),
  ];

export function globalStatsOptions(env = process.env): GlobalStatsOptions | null {
  const apiKey = text(env.GLOBAL_STATS_API_KEY);
  if (!apiKey) return null;
  return {
    apiKey,
    client: text(env.GLOBAL_STATS_CLIENT) ?? 'gumgum',
    apiUrl: link(env.GLOBAL_STATS_API_URL)?.replace(/\/+$/, '') ?? 'https://optcg-api.vercel.app',
  };
}

export const serverOptions: ServerOptions = {
  cardImages: !off(process.env.CARD_IMAGES),
  cardCdn: process.env.CARD_CDN_URL?.trim().replace(/\/+$/, '') || null,
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || null,
  adminEmails: parseEmails(process.env.ADMIN_EMAILS),
  onlineBotRooms: !off(process.env.ONLINE_BOT_ROOMS),
  onlineLimits: { maxRooms: positiveInt(process.env.ONLINE_MAX_ROOMS), maxBotRooms: positiveInt(process.env.ONLINE_MAX_BOT_ROOMS) },
  tournamentIdleMs: off(process.env.TOURNAMENT_IDLE_SECONDS) ? null : ((positiveInt(process.env.TOURNAMENT_IDLE_SECONDS) ?? 0) * 1000 || undefined),
  support: supportOptions(),
  push: !off(process.env.PUSH),
  vapidKeys: { publicKey: process.env.VAPID_PUBLIC_KEY?.trim() || null, privateKey: process.env.VAPID_PRIVATE_KEY?.trim() || null },
  vapidSubject: process.env.VAPID_SUBJECT?.trim() || undefined,
  replayEmbedOrigins: parseOrigins(process.env.REPLAY_EMBED_ORIGINS),
  replayLinkSecret: process.env.REPLAY_LINK_SECRET?.trim() || null,
  globalStats: globalStatsOptions(),
  botAgent: botAgentOptions(),
  metaPack: metaPackOptions(),
};

/**
 * GLOBAL_STATS_SYNC: de quantas em quantas horas o servidor busca as estatísticas das filas do
 * TCG Matchmaking (padrão 6). "off" desliga. Nunca roda nos testes.
 */
export function globalStatsSyncHours(env = process.env): number | null {
  if (off(env.GLOBAL_STATS_SYNC) || env.NODE_ENV === 'test' || env.VITEST) return null;
  const hours = Number(env.GLOBAL_STATS_SYNC ?? 6);
  return Number.isFinite(hours) && hours > 0 ? hours : 6;
}

/**
 * SPOILER_SYNC: de quantas em quantas horas o servidor procura na API as cartas de
 * spoiler que viraram oficiais (padrão 6). "off" desliga. Nunca roda nos testes.
 */
/**
 * CARD_RELEASE_SOURCE: no dia do lançamento, a coleção que a optcgapi ainda não publicou vira
 * oficial pela lista oficial da Bandai em inglês (padrão "bandai"). "off" desliga: a coleção
 * continua em spoiler até a optcgapi publicar.
 */
export function releaseFromOfficialList(env = process.env): boolean {
  return !off(env.CARD_RELEASE_SOURCE);
}

export function spoilerSyncHours(env = process.env): number | null {
  if (off(env.SPOILER_SYNC) || env.NODE_ENV === 'test' || env.VITEST) return null;
  const hours = Number(env.SPOILER_SYNC ?? 6);
  return Number.isFinite(hours) && hours > 0 ? hours : 6;
}
