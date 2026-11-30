// Pódio da liga encerrada (roadmap E5, fase 2): os 3 primeiros jogadores e os 3 primeiros bandos do resultado
// congelado, e a arte para compartilhar (feed ou stories), desenhada como as peças do kit de divulgação.

import { useEffect, useState } from 'react';
import type { LeagueDetail } from '../api';
import { fmtLeagueDay, fmtPoints } from '../crewLink';
import { useLocale, useT } from '../i18n';
import { errorText, loadFonts, loadLogo, release, toBlob } from '../recap/assets';
import { drawLeaguePodium, FORMAT_SIZE, type LeaguePodium as Podium, type RecapFormat } from '../recap/draw';
import { saveFile } from '../recap/export';
import { slug } from '../recap/layout';
import { CrewBadge, CrewName } from './CrewBadge';

const MEDALS = ['🥇', '🥈', '🥉'];

export function LeaguePodium({ league, onCrew }: { league: LeagueDetail; onCrew: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const [format, setFormat] = useState<RecapFormat>('feed');
  const [output, setOutput] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const players = league.standings.players.filter((p) => p.rank <= 3);
  const crews = league.standings.crews.filter((c) => c.rank !== null && c.rank <= 3);

  // Desenha a arte (de novo ao trocar o formato ou o idioma) e guarda o PNG para baixar.
  useEffect(() => {
    let alive = true;
    let made: { blob: Blob; url: string } | null = null;
    setOutput(null);
    setError(null);
    void (async () => {
      try {
        const [, logo] = await Promise.all([loadFonts(), loadLogo()]);
        const podium: Podium = {
          name: league.name,
          period: t('league.period', { from: fmtLeagueDay(league.startsOn, locale), to: fmtLeagueDay(league.endsOn, locale) }),
          players: players.map((p) => ({ rank: p.rank, name: p.name, crew: p.crew ? { name: p.crew.name, emblem: p.crew.emblem } : null, points: t('league.podiumPoints', { points: fmtPoints(p.points, locale) }) })),
          crews: crews.map((c) => ({ rank: c.rank!, name: c.crew.name, emblem: c.crew.emblem, color: c.crew.color, points: t('league.podiumPoints', { points: fmtPoints(c.points, locale) }) })),
        };
        const { width, height } = FORMAT_SIZE[format];
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        drawLeaguePodium(canvas.getContext('2d')!, format, podium, { kicker: t('league.podiumKicker'), players: t('league.tabPlayers'), crews: t('league.tabCrews'), site: window.location.host }, { logo });
        const blob = await toBlob(canvas, 'image/png').finally(() => release(canvas));
        if (!alive) return;
        made = { blob, url: URL.createObjectURL(blob) };
        setOutput(made);
      } catch (e) {
        if (alive) setError(t('recap.renderError', { reason: errorText(e) }));
      }
    })();
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made.url);
    };
    // A liga congelada não muda: basta o id, o formato e o idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [league.id, format, locale, t]);

  if (!players.length && !crews.length) return null;
  return (
    <section className="menu-card league-podium">
      <h3>{t('league.podiumTitle')}</h3>
      <p className="muted small">{t('league.podiumHint')}</p>
      <div className="league-podium-cols">
        {players.length > 0 && (
          <ol className="league-podium-list">
            {players.map((p) => (
              <li key={p.userId}>
                <span className="league-podium-medal" aria-label={t('league.podiumPlace', { rank: p.rank })}>
                  {MEDALS[p.rank - 1]}
                </span>
                <span className="league-podium-name">
                  <CrewName crew={p.crew} onOpen={onCrew}>
                    <b>{p.name}</b>
                  </CrewName>
                </span>
                <span className="league-points">{fmtPoints(p.points, locale)}</span>
              </li>
            ))}
          </ol>
        )}
        {crews.length > 0 && (
          <ol className="league-podium-list">
            {crews.map((c) => (
              <li key={c.crew.id}>
                <span className="league-podium-medal" aria-label={t('league.podiumPlace', { rank: c.rank! })}>
                  {MEDALS[c.rank! - 1]}
                </span>
                <span className="league-podium-name crew-name">
                  <CrewBadge crew={c.crew} onOpen={onCrew} />
                  <b>{c.crew.name}</b>
                </span>
                <span className="league-points">{fmtPoints(c.points, locale)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="league-podium-share">
        <div className="seg small" role="group" aria-label={t('league.podiumFormat')}>
          <button type="button" className={format === 'feed' ? 'on' : ''} onClick={() => setFormat('feed')}>
            {t('league.podiumFeed')}
          </button>
          <button type="button" className={format === 'story' ? 'on' : ''} onClick={() => setFormat('story')}>
            {t('league.podiumStory')}
          </button>
        </div>
        <button className="btn primary" disabled={!output} onClick={() => output && saveFile(output.blob, `liga-${slug(league.name)}-${format}.png`)}>
          {t('league.podiumDownload')}
        </button>
      </div>
      {error && <div className="error">{error}</div>}
      {!error && !output && <p className="muted small">{t('recap.rendering')}</p>}
      {output && (
        <figure className="league-podium-preview">
          <img src={output.url} alt={t('league.podiumTitle')} />
        </figure>
      )}
    </section>
  );
}
