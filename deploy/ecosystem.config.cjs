// Configuração do pm2 para o GumGum Fight na VM.
// Lida a cada deploy (pm2 startOrReload), a partir do release recém-ativado.
// Porta, Node e opções vêm de <APP_DIR>/shared/deploy.env, criado por deploy/setup-vm.sh.

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const APP_DIR = process.env.GUMGUM_APP_DIR || path.join(os.homedir(), 'apps', 'gumgumfight');
const SHARED = path.join(APP_DIR, 'shared');
// Caminho estável via symlink "current": o pm2 guarda este caminho e, a cada
// reload, o Node resolve o symlink para o release ativo naquele momento.
// (O pm2 não troca o caminho do script num reload, então ele não pode ser o do release.)
const RELEASE = path.join(APP_DIR, 'current');

function readEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

const env = readEnv(path.join(SHARED, 'deploy.env'));

module.exports = {
  apps: [
    {
      name: 'gumgumfight',
      cwd: RELEASE,
      script: path.join(RELEASE, 'server', 'index.mjs'),
      interpreter: env.NODE_BIN || 'node',
      node_args: '--disable-warning=ExperimentalWarning',
      exec_mode: 'fork',
      autorestart: true,
      // Reinicia se passar disto (derruba os canais SSE por alguns segundos: as salas voltam do banco).
      // A VPS de produção tem 4 GB; num servidor menor, defina PM2_MAX_MEMORY em shared/deploy.env.
      max_memory_restart: env.PM2_MAX_MEMORY || '1500M',
      time: true,
      env: {
        NODE_ENV: 'production',
        // 127.0.0.1 (Nginx no host) ou 0.0.0.0 (Nginx Proxy Manager em Docker, protegido pelo firewall)
        HOST: env.HOST || '127.0.0.1',
        PORT: env.PORT || '3310',
        DB_PATH: path.join(SHARED, 'gumgum.db'),
        WEB_DIST: path.join(RELEASE, 'web'),
        DATA_DIR: path.join(RELEASE, 'data'),
        CARD_IMAGES: env.CARD_IMAGES || 'on',
        // Fontes das cartas em ordem de prioridade (vazio = optcgapi / optcgleaks). Ex.: cardkaizoku,optcgapi
        CARD_SOURCES: env.CARD_SOURCES || '',
        PUNK_RECORDS_BASE: env.PUNK_RECORDS_BASE || '',
        PUNK_RECORDS_LANG: env.PUNK_RECORDS_LANG || '',
        // CDN própria das imagens (Cloudflare R2): endereço público + credenciais do bucket (segredos só aqui).
        CARD_CDN_URL: env.CARD_CDN_URL || '',
        R2_ACCOUNT_ID: env.R2_ACCOUNT_ID || '',
        R2_BUCKET: env.R2_BUCKET || '',
        R2_ACCESS_KEY_ID: env.R2_ACCESS_KEY_ID || '',
        R2_SECRET_ACCESS_KEY: env.R2_SECRET_ACCESS_KEY || '',
        // Só para buckets com jurisdição (ex.: https://<id>.eu.r2.cloudflarestorage.com).
        R2_ENDPOINT: env.R2_ENDPOINT || '',
        // Listas oficiais da Bandai para as cartas sem imagem (vazio = inglês, inglês da Ásia e japonês; off desliga).
        CARD_IMAGE_SOURCES: env.CARD_IMAGE_SOURCES || '',
        // Fontes dos spoilers em ordem de prioridade (vazio = optcgleaks). Ex.: cardkaizoku,optcgleaks,optcggg (optcggg: só imagens)
        SPOILER_SOURCES: env.SPOILER_SOURCES || '',
        // No dia do lançamento, a coleção que a optcgapi ainda não publicou vira oficial pela lista da Bandai (off desliga).
        CARD_RELEASE_SOURCE: env.CARD_RELEASE_SOURCE || '',
        // Horas entre as buscas dos spoilers (padrão 6); off desliga.
        SPOILER_SYNC: env.SPOILER_SYNC || '',
        // Meta global (TCG Matchmaking pela OPTCG Logpose API): chave (segredo, só aqui), x-client-name,
        // endereço e horas entre as buscas (padrão 6; off desliga). Sem a chave, o escopo Global some.
        GLOBAL_STATS_API_KEY: env.GLOBAL_STATS_API_KEY || '',
        GLOBAL_STATS_CLIENT: env.GLOBAL_STATS_CLIENT || '',
        GLOBAL_STATS_API_URL: env.GLOBAL_STATS_API_URL || '',
        GLOBAL_STATS_SYNC: env.GLOBAL_STATS_SYNC || '',
        // Client ID do login com Google (vazio = login desligado).
        GOOGLE_CLIENT_ID: env.GOOGLE_CLIENT_ID || '',
        // Contas Google que viram Admin ao entrar (e-mails separados por vírgula).
        ADMIN_EMAILS: env.ADMIN_EMAILS || '',
        // off: desliga o treino online contra o bot do servidor (teste do modo espectador).
        ONLINE_BOT_ROOMS: env.ONLINE_BOT_ROOMS || 'on',
        // Tetos de salas ativas (todas / só treino contra o bot); vazio = padrões do app.
        ONLINE_MAX_ROOMS: env.ONLINE_MAX_ROOMS || '',
        ONLINE_MAX_BOT_ROOMS: env.ONLINE_MAX_BOT_ROOMS || '',
        // Apoio ao projeto (Pix, Apoia.se, meta do mês, contato das lojas); vazio = item "Apoiar" escondido.
        SUPPORT_PIX_KEY: env.SUPPORT_PIX_KEY || '',
        SUPPORT_PIX_NAME: env.SUPPORT_PIX_NAME || '',
        SUPPORT_PIX_CITY: env.SUPPORT_PIX_CITY || '',
        SUPPORT_COFFEE_URL: env.SUPPORT_COFFEE_URL || '',
        SUPPORT_MONTHLY_URL: env.SUPPORT_MONTHLY_URL || '',
        SUPPORT_GOAL_BRL: env.SUPPORT_GOAL_BRL || '',
        SUPPORT_CONTACT_URL: env.SUPPORT_CONTACT_URL || '',
        // Segredos: só aqui no deploy.env da VM, nunca no repositório nem nas Variables do GitHub.
        // Apoia.se: chave e segredo da API (o plano mensal vem de lá pelo e-mail da conta).
        APOIASE_API_KEY: env.APOIASE_API_KEY || '',
        APOIASE_API_SECRET: env.APOIASE_API_SECRET || '',
        APOIASE_API_URL: env.APOIASE_API_URL || '',
        // Horas entre as reconsultas na Apoia.se (padrão 6); off desliga.
        APOIASE_SYNC: env.APOIASE_SYNC || '',
        // Ko-fi (opcional, para quando houver público de fora do Brasil).
        KOFI_WEBHOOK_TOKEN: env.KOFI_WEBHOOK_TOKEN || '',
        // Replay embutido: sites que podem pôr /replay/<id> num iframe (vírgula); vazio = só o próprio site.
        REPLAY_EMBED_ORIGINS: env.REPLAY_EMBED_ORIGINS || '',
        // Segredo dos links de replay (vazio = gerado na primeira vez e guardado no banco).
        REPLAY_LINK_SECRET: env.REPLAY_LINK_SECRET || '',
        // Rotina do meta: off desliga o pacote semanal; dia (0 = domingo), hora e fuso (vazio = segunda, 01h,
        // America/Sao_Paulo); e a senha com que a sessão agendada lê o pacote (segredo, 24 caracteres ou mais).
        // Lida daqui, e não do shell do deploy, para a senha valer como está escrita (com $, # ou outros símbolos).
        META_PACK: env.META_PACK || '',
        META_PACK_WEEKDAY: env.META_PACK_WEEKDAY || '',
        META_PACK_HOUR: env.META_PACK_HOUR || '',
        META_PACK_TZ: env.META_PACK_TZ || '',
        META_PACK_TOKEN: env.META_PACK_TOKEN || '',
      },
    },
  ],
};
