// Detalhamento do deck no construtor (plano Capitão): a taxa de vitória de cada carta
// (com a carta comprada, sem ela e jogada) e contra cada Líder. Os números vêm do servidor
// (`GET /api/decks/:id/details`, com as partidas do deck salvo); sem o plano, o painel convida a apoiar.
// A curva de custo continua livre para todos, no topo do construtor e no modo "Curva".

import type { CardData } from '@gumgum/engine';
import { useEffect, useState } from 'react';
import { api, ApiError, type DeckDetails } from '../api';
import { useAuth } from '../auth';
import { useT } from '../i18n';
import { Icon } from './Icons';
import { SupportModal } from './Support';

/** Abaixo disso, a taxa é mostrada esmaecida e com asterisco (amostra pequena), como nas Estatísticas. */
export const MIN_GAMES = 10;

/** Taxa de vitória em porcentagem ("—" sem partidas). */
const pct = (wins: number, games: number) => (games ? `${Math.round((wins / games) * 100)}%` : '—');

/** Célula de taxa: com poucas partidas, esmaecida, com asterisco e o número de partidas na dica. */
function Rate({ wins, games }: { wins: number; games: number }) {
  const t = useT();
  const small = games > 0 && games < MIN_GAMES;
  return (
    <td className={['num', small ? 'small-sample' : ''].join(' ')} title={games ? t('decks.details.rateTitle', { n: games }) : undefined}>
      {pct(wins, games)}
      {small && '*'}
    </td>
  );
}

export function DeckDetailsPanel({ deckId, refreshKey, byId }: { deckId: string; refreshKey: string; byId: Map<string, CardData> }) {
  const t = useT();
  const { config } = useAuth();
  const [data, setData] = useState<DeckDetails | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'locked' | 'error'>('loading');
  const [support, setSupport] = useState(false);

  useEffect(() => {
    let live = true;
    setState('loading');
    api
      .deckDetails(deckId)
      .then((r) => {
        if (!live) return;
        setData(r);
        setState('ok');
      })
      .catch((e) => live && setState(e instanceof ApiError && e.errorCode === 'deckDetailsNeedsPlan' ? 'locked' : 'error'));
    return () => {
      live = false;
    };
  }, [deckId, refreshKey]);

  const name = (id: string) => byId.get(id)?.name ?? id;

  return (
    <div className="deck-details">
      {state === 'loading' && <p className="muted small">{t('decks.details.loading')}</p>}
      {state === 'error' && <p className="muted small">{t('decks.details.error')}</p>}
      {state === 'locked' && (
        <div className="deck-details-locked">
          <p className="small">
            <Icon name="lock" size={14} /> {t('decks.details.locked')}
          </p>
          {config?.support && (
            <button className="btn small primary" onClick={() => setSupport(true)}>
              {t('support.aaLockedCta')}
            </button>
          )}
          {support && <SupportModal onClose={() => setSupport(false)} />}
        </div>
      )}
      {state === 'ok' && data && (
        <>
          <p className="small">
            {data.games ? t('decks.details.summary', { n: data.games, pct: pct(data.wins, data.games) }) : t('decks.details.empty')}
          </p>
          {data.games > 0 && <p className="muted small">{t('decks.details.smallSample', { n: MIN_GAMES })}</p>}
          {data.leaders.length > 0 && (
            <>
              <h4 className="small">{t('decks.details.vsLeaders')}</h4>
              <table className="stats-table small">
                <thead>
                  <tr>
                    <th>{t('decks.details.colLeader')}</th>
                    <th className="num">{t('decks.details.colGames')}</th>
                    <th className="num">{t('decks.details.colWinRate')}</th>
                    <th className="num">{t('decks.details.colFirst')}</th>
                    <th className="num">{t('decks.details.colSecond')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.leaders.map((l) => (
                    <tr key={l.leader}>
                      <td>{name(l.leader)}</td>
                      <td className="num">{l.games}</td>
                      <Rate wins={l.wins} games={l.games} />
                      <Rate wins={l.firstWins} games={l.first} />
                      <Rate wins={l.wins - l.firstWins} games={l.games - l.first} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {data.cards.length > 0 && (
            <>
              <h4 className="small">{t('decks.details.byCard')}</h4>
              <p className="muted small">{t('decks.details.byCardHelp')}</p>
              <table className="stats-table small">
                <thead>
                  <tr>
                    <th>{t('decks.details.colCard')}</th>
                    <th className="num">{t('decks.details.colGames')}</th>
                    <th className="num">{t('decks.details.colDrawn')}</th>
                    <th className="num">{t('decks.details.colNotDrawn')}</th>
                    <th className="num">{t('decks.details.colPlayed')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cards.map((c) => (
                    <tr key={c.id}>
                      <td>{name(c.id)}</td>
                      <td className="num">{c.games}</td>
                      <Rate wins={c.drawnWins} games={c.drawn} />
                      <Rate wins={c.wins - c.drawnWins} games={c.games - c.drawn} />
                      <Rate wins={c.playedWins} games={c.played} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </>
      )}
    </div>
  );
}
