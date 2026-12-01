// Chat de quem assiste: uma conversa só entre os espectadores da partida (os jogadores não a recebem).
// Fica numa aba do painel lateral de quem assiste no desktop e, no celular, numa folha aberta pelo botão ao lado
// do histórico. Qualquer espectador lê; escreve quem entrou com a conta, que dá o nome à mensagem.
//
// As mensagens chegam pelo canal da partida (`useOnlineGame`): a sala manda as últimas a quem chega e as novas
// quando saem. Sem animações: nada aqui se move sozinho.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth';
import type { OnlineGame } from '../../game/useOnlineGame';
import { useLocale, useT } from '../../i18n';
import { fmtTime } from '../../i18n/format';
import { CrewName } from '../CrewBadge';

/** O mesmo teto do servidor (`SPECTATOR_CHAT_MAX_LENGTH`, em online/room.ts). */
const MAX_LENGTH = 200;
/** Distância do fim da conversa (px) até onde ela ainda acompanha as mensagens novas. */
const STICK_PX = 48;

/**
 * Quantas mensagens dos outros chegaram desde a última vez que a conversa esteve à vista (`shown`). O que já
 * estava na conversa quando a pessoa chegou não conta.
 */
export function useSpectatorChatUnread(online: OnlineGame | undefined, shown: boolean): number {
  const me = useAuth().user?.id ?? null;
  const messages = online?.spectatorChat;
  const lastId = messages?.length ? messages[messages.length - 1].id : 0;
  const [seen, setSeen] = useState(0);
  useEffect(() => {
    if (shown) setSeen((cur) => Math.max(cur, lastId));
  }, [shown, lastId]);
  if (!messages || shown) return 0;
  const from = Math.max(seen, online?.spectatorChatFrom ?? 0);
  return messages.filter((m) => m.id > from && m.userId !== me).length;
}

export function SpectatorChat({ online }: { online: OnlineGame }) {
  const t = useT();
  const locale = useLocale();
  const me = useAuth().user?.id ?? null;
  const messages = online.spectatorChat;
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Chegou mensagem enquanto a pessoa lia o começo da conversa. */
  const [newBelow, setNewBelow] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** A conversa está no fim (acompanha as mensagens novas). */
  const stick = useRef(true);

  // Mensagem nova: a conversa desce junto se já estava no fim; senão, avisa que há mensagens abaixo.
  const lastId = messages.length ? messages[messages.length - 1].id : 0;
  const prevLast = useRef(0);
  useLayoutEffect(() => {
    const el = logRef.current;
    if (!el) return;
    if (stick.current) el.scrollTop = el.scrollHeight;
    else if (lastId > prevLast.current) setNewBelow(true);
    prevLast.current = lastId;
  }, [lastId]);

  const toEnd = () => {
    const el = logRef.current;
    stick.current = true;
    setNewBelow(false);
    if (el) el.scrollTop = el.scrollHeight;
  };
  const onScroll = () => {
    const el = logRef.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_PX;
    if (stick.current) setNewBelow(false);
  };

  const submit = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    stick.current = true;
    try {
      await online.sendSpectatorChat(text);
      setDraft('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setSending(false);
    inputRef.current?.focus();
  };

  return (
    <div className="spectator-chat">
      <p className="muted small spectator-chat-note">{t('spectatorChat.note')}</p>
      <div className="lobby-chat-body">
        <div className="lobby-chat-log" ref={logRef} onScroll={onScroll} aria-live="polite">
          {messages.length === 0 && <p className="muted small">{t('spectatorChat.empty')}</p>}
          {messages.map((m) => (
            <div key={m.id} className={['lobby-chat-msg', m.userId === me ? 'mine' : ''].join(' ')}>
              <p>
                <time className="muted" dateTime={new Date(m.at).toISOString()}>
                  {fmtTime(m.at, locale)}
                </time>{' '}
                <b className="lobby-chat-who">
                  <CrewName crew={m.crew}>{m.name}</CrewName>
                </b>
                <span className="lobby-chat-text">{m.text}</span>
              </p>
            </div>
          ))}
        </div>
        {newBelow && (
          <button type="button" className="btn small lobby-chat-new" onClick={toEnd}>
            {t('lobbyChat.newMessages')}
          </button>
        )}
      </div>
      {error && (
        <div className="error small" role="alert" onClick={() => setError(null)}>
          {error}
        </div>
      )}
      {me ? (
        <form
          className="chat-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <input
            ref={inputRef}
            className="chat-input"
            value={draft}
            maxLength={MAX_LENGTH}
            placeholder={t('spectatorChat.placeholder')}
            aria-label={t('spectatorChat.messageLabel')}
            autoComplete="off"
            enterKeyHint="send"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="btn small primary" disabled={!draft.trim() || sending}>
            {t('online.send')}
          </button>
        </form>
      ) : (
        <p className="muted small lobby-chat-hint">{t('lobbyChat.loginHint')}</p>
      )}
    </div>
  );
}
