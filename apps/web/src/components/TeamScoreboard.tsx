// Placar do Bot do Time contra o Time (roadmap D18, docs/plano-bot-competitivo.md, seção 4.2), na Oficina, só para o
// Dev: vitórias e derrotas do Bot do Time contra quem é do Time nos últimos 30 dias, por deck do bot e por Líder de
// quem jogou, com a nota média que o Time deu às partidas. É a linha de base que diz se o bot ganha de gente.

import { useEffect, useState } from 'react';
import { api, type BotScoreboard, type ScoreLine } from '../api';
import { type Locale, useLocale, useT } from '../i18n';
import { fmtDate, fmtNumber } from '../i18n/format';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const pct = (x: number, locale: Locale) => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(x);
/** Abaixo disto, a taxa de um recorte é só indício (o intervalo passa de ±20 pontos). */
const FEW = 20;

export function TeamScoreboard() {
  const t = useT();
  const locale = useLocale();
  const [board, setBoard] = useState<BotScoreboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stop = false;
    api.bot
      .scoreboard(30)
      .then((b) => !stop && setBoard(b))
      .catch((e) => !stop && setError(errorText(e)));
    return () => {
      stop = true;
    };
  }, []);
  const leaderName = (id: string) => board?.leaders[id]?.name ?? id;
  const total = board?.total;
  return (
    <section className="menu-card team-scoreboard">
      <h3>{t('teambot.score')}</h3>
      <p className="muted small">{t('teambot.scoreHelp')}</p>
      {error && <div className="error">{error}</div>}
      {!board && !error && <p className="muted">{t('common.loading')}</p>}
      {board && total && total.games === 0 && <p className="muted">{t('teambot.scoreEmpty', { n: board.days })}</p>}
      {board && total && total.games > 0 && (
        <>
          <p>
            {t('teambot.scoreSummary', {
              n: total.games,
              players: board.players,
              date: fmtDate(`${board.since.replace(' ', 'T')}Z`, locale),
              wins: total.botWins,
              losses: total.botLosses,
            })}{' '}
            {total.winRate !== null && <b>{rateText(total, locale, t)}</b>}
            {total.draws > 0 && <span className="muted"> · {t('teambot.scoreDraws', { n: total.draws })}</span>}
          </p>
          <ScoreTable title={t('teambot.scoreByDeck')} first={t('teambot.colBotDeck')} rows={board.byDeck.map((d) => ({ key: `${d.deckId}|${d.leader}`, label: d.deckName ?? d.deckId ?? leaderName(d.leader), sub: leaderName(d.leader), line: d }))} />
          <ScoreTable title={t('teambot.scoreByLeader')} first={t('teambot.colPlayerLeader')} rows={board.byLeader.map((l) => ({ key: l.leader, label: leaderName(l.leader), sub: l.leader, line: l }))} />
          <p className="muted small">{t('teambot.scoreFew', { n: FEW })}</p>
        </>
      )}
    </section>
  );
}

/** A taxa do bot com o intervalo de 95%; `short`: só os números (na tabela, a coluna já diz de quem é). */
function rateText(l: ScoreLine, locale: Locale, t: ReturnType<typeof useT>, short = false) {
  if (l.winRate === null) return '—';
  return t(short ? 'teambot.scoreRateShort' : 'teambot.scoreRate', { rate: pct(l.winRate, locale), low: pct(l.low ?? 0, locale), high: pct(l.high ?? 1, locale) });
}

function ScoreTable({ title, first, rows }: { title: string; first: string; rows: Array<{ key: string; label: string; sub: string; line: ScoreLine }> }) {
  const t = useT();
  const locale = useLocale();
  return (
    <>
      <h4>{title}</h4>
      <div className="table-scroll">
        <table className="admin-table team-score-table">
          <thead>
            <tr>
              <th>{first}</th>
              <th>{t('teambot.colGames')}</th>
              <th>{t('teambot.colRecord')}</th>
              <th>{t('teambot.colBotRate')}</th>
              <th>{t('teambot.colAvgRating')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, label, sub, line }) => (
              <tr key={key} className={line.botWins + line.botLosses < FEW ? 'team-score-few' : undefined}>
                <td>
                  <b>{label}</b> <span className="muted small">({sub})</span>
                </td>
                <td>{fmtNumber(line.games, locale)}</td>
                <td>
                  {line.botWins}–{line.botLosses}
                  {line.draws > 0 && <span className="muted small"> ({t('teambot.scoreDraws', { n: line.draws })})</span>}
                </td>
                <td>{rateText(line, locale, t, true)}</td>
                <td>{line.avgRating === null ? '—' : t('teambot.scoreRating', { avg: line.avgRating.toFixed(1), n: line.rated })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
