import { useEffect, useState } from 'react';
import { api, type HandsDelay, type LiveRoom, modeLabel, ROLE_LABEL, type WatchTarget } from '../api';
import { useAuth } from '../auth';
import { useT } from '../i18n';
import { poll } from '../poll';
import { LeaderArt } from './LeaderArt';
import { QUEUE_LABEL, tierName } from './Online';
import { PageMenu } from './AppShell';

const HANDS_PREF = 'gumgum.watchHands';
/** Atrasos oferecidos a quem vê as mãos (s); 0 = ao vivo, só onde o organizador liberou as mãos ao vivo. */
const DELAYS = [0, 60, 120, 180, 300, 600];

function savedHands(): boolean {
  try {
    return localStorage.getItem(HANDS_PREF) === '1';
  } catch {
    return false;
  }
}

/** Lista das partidas online em andamento para assistir (modo espectador). */
export function Watch({ onExit, onWatch }: { onExit: () => void; onWatch: (t: WatchTarget) => void }) {
  const t = useT();
  const { user } = useAuth();
  const [rooms, setRooms] = useState<LiveRoom[] | null>(null);
  const [canHands, setCanHands] = useState(false);
  const [hands, setHands] = useState(savedHands);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  /** Atraso da mesa de quem vê as mãos (só para quem tem o perfil). */
  const [delay, setDelay] = useState<HandsDelay | null>(null);
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));

  // A lista muda sozinha (partidas começam e terminam): atualiza a cada 5 s (ver `poll`).
  useEffect(() => {
    let stop = false;
    const cancel = poll(
      () =>
        api.online.live().then(
          (r) => {
            if (stop) return;
            setRooms(r.rooms);
            setCanHands(r.hands);
          },
          (e) => {
            if (!stop) setError(e instanceof Error ? e.message : String(e));
            throw e;
          },
        ),
      5000,
    );
    return () => {
      stop = true;
      cancel();
    };
  }, [user?.id]);
  useEffect(() => {
    if (!canHands) return setDelay(null);
    api.online.handsDelay().then(setDelay, fail);
  }, [canHands, user?.id]);

  const toggleHands = (on: boolean) => {
    setHands(on);
    try {
      localStorage.setItem(HANDS_PREF, on ? '1' : '0');
    } catch {
      /* sem armazenamento */
    }
  };
  // As mãos só aparecem no torneio e nas salas privadas liberadas, e nunca na própria partida.
  const watch = (r: Pick<LiveRoom, 'id' | 'mine' | 'handsAllowed'>) => onWatch({ roomId: r.id, hands: canHands && hands && !r.mine && Boolean(r.handsAllowed) });
  const chooseDelay = (delayS: number) => {
    setError(null);
    setDelay((d) => (d ? { ...d, delayS } : d));
    api.online.setHandsDelay(delayS).then(setDelay, fail);
  };
  const minutes = (sec: number) => Math.round((sec / 60) * 10) / 10;

  /** Sala privada pelo código. */
  const byCode = async () => {
    setError(null);
    try {
      watch(await api.online.byCode(code));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="coverage watch">
      <header className="builder-header">
        <button className="btn small" onClick={onExit}>
          {t('watch.menu')}
        </button>
        <h2>{t('watch.title')}</h2>
        <PageMenu />
      </header>
      <div className="coverage-body">
        {error && <div className="error">{error}</div>}

        {canHands ? (
          <label className="check watch-hands">
            <input type="checkbox" checked={hands} onChange={(e) => toggleHands(e.target.checked)} /> {t('watch.showHands')}
            <span className="muted small"> {t('watch.handsRole', { role: user ? t(ROLE_LABEL[user.role]) : t('labels.role.streamer') })}</span>
          </label>
        ) : (
          <p className="muted small">{t('watch.noHandsHint')}</p>
        )}

        {delay && (
          <label className="watch-delay">
            {t('watch.handsDelay')}{' '}
            <select value={delay.delayS} onChange={(e) => chooseDelay(Number(e.target.value))}>
              {[...new Set([...DELAYS, delay.delayS])]
                .sort((a, b) => a - b)
                .map((sec) => (
                  <option key={sec} value={sec}>
                    {sec ? t('watch.delayMin', { n: minutes(sec) }) : t('watch.delayNone')}
                  </option>
                ))}
            </select>
            <span className="muted small"> {t('watch.handsDelayHint', { n: minutes(delay.minDelayS) })}</span>
          </label>
        )}

        <div className="watch-list">
          {rooms === null && !error && <p className="muted">{t('common.loading')}</p>}
          {rooms?.length === 0 && <p className="muted">{t('watch.empty')}</p>}
          {rooms?.map((r) => (
            <LiveRoomRow key={r.id} room={r} onClick={() => watch(r)} />
          ))}
        </div>

        <div className="field">
          <label>{t('watch.privateRoom')}</label>
          <p className="muted small">{t('watch.privateHint')}</p>
          <div className="join-row">
            <input
              className="code-input"
              value={code}
              maxLength={6}
              placeholder={t('watch.codePlaceholder')}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
            <button className="btn" disabled={code.length !== 6} onClick={() => void byCode()}>
              {t('watch.watch')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Linha de uma partida ao vivo: tipo de sala (ou torneio), formato, turno, espectadores e os dois jogadores.
 * `short`: dentro do grupo do torneio (painel de quem transmite), só a rodada e o jogo. `current`: a partida assistida agora.
 */
export function LiveRoomRow({ room: r, onClick, short, current }: { room: LiveRoom; onClick: () => void; short?: boolean; current?: boolean }) {
  const t = useT();
  const tour = r.tournament;
  const game = tour && tour.bestOf > 1 ? t('watch.tourGame', { n: tour.game }) : '';
  return (
    <button className={['watch-room', current ? 'current' : ''].join(' ')} onClick={onClick} aria-current={current ? 'true' : undefined}>
      <div className="watch-meta">
        <span className="watch-queue">{tour ? (short ? `${tour.label}${game}` : `${t('watch.tourLine', { name: tour.name, label: tour.label })}${game}`) : t(QUEUE_LABEL[r.queue])}</span>
        {current && <span className="watch-current">{t('watch.current')}</span>}
        {r.mine && (
          <span className="muted small" title={t('watch.mineTitle')}>
            {t('watch.mine')}
          </span>
        )}
        <span className="muted small">
          {modeLabel(r)} · {r.turn ? t('watch.turn', { n: r.turn }) : t('watch.openingHand')}
          {r.spectators ? ` · 👁 ${r.spectators}` : ''}
        </span>
      </div>
      <div className="watch-players">
        {r.players.map((p, i) => (
          <div key={i} className={['watch-player', i === 1 ? 'right' : ''].join(' ')}>
            <LeaderArt name={p.leaderName ?? p.leader} image={p.leaderImage} colors={p.colors} size="small" />
            <span className="watch-name">
              <b>{p.bot ? '🤖 ' : ''}{p.name}</b>
              <span className="muted small">
                {r.queue === 'ranked' ? `${tierName(t, p.tier)} · ` : ''}❤ {p.life} · ✋ {p.hand}
              </span>
            </span>
          </div>
        ))}
        <span className="vs-badge">{t('watch.vs')}</span>
      </div>
    </button>
  );
}

