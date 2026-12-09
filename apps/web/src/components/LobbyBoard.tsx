// Partes do lobby do torneio (TournamentLobby.tsx) que mostram o torneio como um todo, com a página
// do torneio (`TournamentDetail`, que o Tournaments.tsx já consulta) por trás:
//  - o banner: nome do torneio, situação (ao vivo, inscrições, encerrado), formato, inscritos, o progresso
//    das rodadas e, como imagem, os Líderes do pódio (ou dos primeiros inscritos), o booster da coleção do
//    torneio e a rosa dos ventos do playmat;
//  - "Você no torneio": a posição de quem vê, os pontos, a campanha rodada a rodada e a mesa dele;
//  - a classificação, com a linha de quem vê em destaque (e trazida para baixo do top quando está longe);
//  - a premiação, com as fotos.
// As animações seguem a opção "Animações" do jogador pela classe `anim-*` na raiz do lobby (ver styles.css).

import { useState, type ReactNode } from 'react';
import { modeLabel, TOURNAMENT_STATUS_LABEL, type LobbyPlayer, type TournamentDetail, type TournamentLobby as Lobby, type TournamentStanding } from '../api';
import compass from '../assets/playmat-compass.svg';
import { useT } from '../i18n';
import { boosterArt } from './BoosterPack';
import { CrewName } from './CrewBadge';
import { LeaderArt } from './LeaderArt';
import { virtualName } from './Tournaments';

/** Quantos da classificação aparecem antes de "Ver todos". */
const TOP_ROWS = 8;

/** O Líder de cada inscrito (o lobby manda; na Sala do Tempo a classificação traz o dos virtuais). */
type Leaders = Map<string, Pick<LobbyPlayer, 'leaderName' | 'leaderImage' | 'colors'>>;

export function leadersOf(lobby: Lobby, detail: TournamentDetail | null): Leaders {
  const map: Leaders = new Map();
  for (const s of detail?.standings ?? []) if (s.leaderName || s.leaderImage) map.set(s.userId, { leaderName: s.leaderName ?? null, leaderImage: s.leaderImage ?? null, colors: s.colors ?? [] });
  for (const p of lobby.players) map.set(p.userId, p);
  return map;
}

function Face({ id, name, leaders, size }: { id: string; name: string; leaders: Leaders; size?: 'small' | 'tiny' }) {
  const l = leaders.get(id);
  return <LeaderArt name={l?.leaderName ?? name} image={l?.leaderImage} colors={l?.colors} size={size} />;
}

/** A coleção que dá a arte do banner: a do Selado/Draft ou a de spoiler aceita (Pack Rush e Cubo ficam sem). */
function heroSet(d: TournamentDetail | null): string | null {
  const set = d?.format === 'sealed' ? d.sealedSet : d?.spoilers ? d.spoilerSet : null;
  return set && /^[A-Z]+\d+$/i.test(set) ? set : null;
}

export function LobbyHero({
  lobby,
  detail,
  leaders,
  phase,
  phaseNote,
  children,
}: {
  lobby: Lobby;
  detail: TournamentDetail | null;
  leaders: Leaders;
  /** A situação da rodada ("Rodada 3 em andamento") e o detalhe dela ("iniciada às 14:29"). */
  phase: string;
  phaseNote: string | null;
  /** O que vem embaixo, dentro do banner (o horário de início, na inscrição). */
  children?: ReactNode;
}) {
  const tr = useT();
  const [artFailed, setArtFailed] = useState(false);
  // As rodadas previstas (suíço + top cut, ou a chave): uma bolinha por rodada, a atual acesa.
  // Encerrado: só as rodadas jogadas (o torneio pode ter acabado antes do previsto).
  const rounds = lobby.status === 'registration' ? 0 : lobby.status === 'finished' ? lobby.round : Math.max(detail?.totalRounds ?? 0, lobby.round);
  const set = heroSet(detail);
  const standings = detail?.standings ?? [];
  const champion = lobby.status === 'finished' ? standings[0] : undefined;
  // Os rostos do banner: o pódio quando já há pontos; antes, os primeiros inscritos.
  const scored = standings.some((s) => s.points > 0 || s.wins > 0);
  const faces = scored ? standings.slice(0, 3).map((s) => ({ id: s.userId, name: virtualName(tr, s) })) : lobby.players.filter((p) => !p.dropped).slice(0, 5).map((p) => ({ id: p.userId, name: p.name }));
  const count = detail?.players.length ?? lobby.players.length;
  return (
    <section className={['lobby-hero', lobby.status, set && !artFailed ? 'has-art' : ''].join(' ')}>
      <img className="lobby-hero-compass" src={compass} alt="" aria-hidden="true" />
      {set && !artFailed && <img className="lobby-hero-pack" src={boosterArt(set)} alt="" aria-hidden="true" onError={() => setArtFailed(true)} />}
      <div className="lobby-hero-body">
        <div className="lobby-hero-tags">
          <span className={['lobby-hero-status', lobby.status].join(' ')}>
            {lobby.status === 'running' && <i className="lobby-live-dot" aria-hidden="true" />}
            {lobby.status === 'running' ? tr('lobby.live') : tr(TOURNAMENT_STATUS_LABEL[lobby.status])}
          </span>
          {detail && <span className="lobby-hero-chip">{modeLabel(detail, tr)}</span>}
          <span className="lobby-hero-chip">{tr('lobby.heroPlayers', { n: count })}</span>
          {detail?.organizerName && <span className="lobby-hero-chip">{tr('lobby.heroBy', { name: detail.organizerName })}</span>}
        </div>
        <h1 className="lobby-hero-title">{lobby.name}</h1>
        <p className="lobby-hero-phase">
          <strong>{phase}</strong>
          {phaseNote && <span>{phaseNote}</span>}
        </p>
        {rounds > 0 && (
          <ol className="lobby-rounds" aria-label={tr('lobby.roundsProgress', { n: Math.min(lobby.round, rounds), total: rounds })}>
            {Array.from({ length: rounds }, (_, i) => {
              const n = i + 1;
              const done = n < lobby.round || (n === lobby.round && (lobby.roundComplete || lobby.status === 'finished'));
              const now = n === lobby.round && !done;
              return (
                <li key={n} className={done ? 'done' : now ? 'now' : ''}>
                  <span>{n}</span>
                </li>
              );
            })}
          </ol>
        )}
        {children}
      </div>
      {champion ? (
        <div className="lobby-hero-champion">
          <span className="lobby-hero-crown" aria-hidden="true">
            🏆
          </span>
          <Face id={champion.userId} name={champion.name} leaders={leaders} />
          <span className="lobby-hero-champion-name">
            <small>{tr('lobby.championLabel')}</small>
            <b>
              <CrewName crew={champion.crew}>{virtualName(tr, champion)}</CrewName>
            </b>
          </span>
        </div>
      ) : (
        faces.length > 0 && (
          <div className={['lobby-hero-faces', scored ? 'podium' : ''].join(' ')} aria-label={scored ? tr('lobby.podium') : undefined} role={scored ? 'img' : undefined}>
            {faces.map((f, i) => (
              <span key={f.id} className={`lobby-hero-face p${i + 1}`} title={f.name}>
                <Face id={f.id} name={f.name} leaders={leaders} />
                {scored && <b>{i + 1}</b>}
              </span>
            ))}
          </div>
        )
      )}
      {detail?.sponsor?.logoUrl && (
        <span className="lobby-hero-sponsor" title={detail.sponsor.name}>
          <small>{tr('tour.sponsorLabel')}</small>
          <img src={detail.sponsor.logoUrl} alt={detail.sponsor.name} />
        </span>
      )}
    </section>
  );
}

/** A campanha de um jogador: uma ficha por rodada jogada (V, D, bye, em jogo). */
function campaign(detail: TournamentDetail, me: string) {
  return detail.rounds
    .map((r) => {
      const m = r.matches.find((x) => x.p1.userId === me || x.p2?.userId === me);
      if (!m) return null;
      const opp = m.p1.userId === me ? m.p2 : m.p1;
      const res: 'w' | 'l' | 'bye' | 'live' =
        m.result === null ? 'live' : m.result === 'bye' ? 'bye' : m.result === 'none' || m.result === 'loss' ? 'l' : m.winner === me ? 'w' : 'l';
      return { round: r.round, label: r.label, opp, res };
    })
    .filter((x) => x !== null);
}

export function LobbyYou({
  lobby,
  detail,
  me,
  leaders,
  children,
}: {
  lobby: Lobby;
  detail: TournamentDetail | null;
  me: string;
  leaders: Leaders;
  /** A mesa de quem vê nesta rodada (o mesmo cartão das outras mesas, com os botões). */
  children?: ReactNode;
}) {
  const tr = useT();
  const player = lobby.players.find((p) => p.userId === me);
  if (!player) return null;
  const standing = detail?.standings.find((s) => s.userId === me);
  const total = detail?.standingsTotal ?? detail?.standings.length ?? 0;
  const games = detail ? campaign(detail, me) : [];
  const apt = !lobby.checkIn || player.checkedIn;
  return (
    <section className={['lobby-you', children ? 'with-table' : ''].join(' ')} aria-label={tr('lobby.youTitle')}>
      <div className="lobby-you-card">
        <div className="lobby-you-head">
          <Face id={me} name={player.name} leaders={leaders} />
          <span className="lobby-you-name">
            <small>{tr('lobby.youTitle')}</small>
            <b>{player.name}</b>
            {player.leaderName && <span className="muted small">{player.leaderName}</span>}
          </span>
        </div>
        {lobby.status === 'registration' ? (
          <p className={['lobby-you-checkin', apt ? 'ok' : ''].join(' ')}>{apt ? tr('lobby.checkedIn') : tr('lobby.notCheckedIn')}</p>
        ) : (
          standing && (
            <div className="lobby-you-stats">
              <div className={['lobby-you-rank', standing.rank <= 3 ? `top${standing.rank}` : ''].join(' ')}>
                <small>{tr('lobby.yourRank')}</small>
                <b>{tr('lobby.rankN', { n: standing.rank })}</b>
                {total > 0 && <span>{tr('lobby.rankOf', { n: total })}</span>}
              </div>
              <div className="lobby-you-stat">
                <small>{tr('lobby.pointsLabel')}</small>
                <b>{standing.points}</b>
              </div>
              <div className="lobby-you-stat">
                <small>{tr('tour.colRecord')}</small>
                <b>
                  {standing.wins}-{standing.losses}
                </b>
              </div>
              {standing.dropped && <span className="tour-badge">{tr('tour.badgeDropped')}</span>}
              {standing.inElim && !standing.alive && !standing.dropped && <span className="tour-badge">{tr('tour.badgeEliminated')}</span>}
            </div>
          )
        )}
        {games.length > 0 && (
          <ol className="lobby-you-games" aria-label={tr('lobby.yourMatches')}>
            {games.map((g) => (
              <li key={g.round} className={g.res} title={`${g.label}${g.opp ? ` · ${tr('tour.vs')} ${g.opp.name}` : ''}`}>
                <span className="lobby-you-game-round">{tr('lobby.roundShort', { n: g.round })}</span>
                <b>{g.res === 'w' ? 'W' : g.res === 'l' ? 'L' : g.res === 'bye' ? '✓' : '…'}</b>
                <span className="lobby-you-game-opp">{g.opp ? g.opp.name : tr('tour.bye')}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
      {children && (
        <div className="lobby-you-table">
          <h3>{tr('lobby.yourMatch')}</h3>
          {children}
        </div>
      )}
    </section>
  );
}

export function LobbyStandings({ detail, me, leaders }: { detail: TournamentDetail; me: string | null; leaders: Leaders }) {
  const tr = useT();
  const [all, setAll] = useState(false);
  const rows = detail.standings;
  if (!rows.length) return null;
  const mine = rows.findIndex((s) => s.userId === me);
  const cut = detail.structure === 'swiss' && detail.topCut && detail.stage !== 'elim' && detail.status !== 'finished' ? detail.topCut : null;
  // Fechado: o top e, se quem vê está mais para baixo, a linha dele depois de "…".
  const shown: Array<TournamentStanding | 'gap'> = all || rows.length <= TOP_ROWS + 1 ? rows : [...rows.slice(0, TOP_ROWS), ...(mine >= TOP_ROWS ? (['gap', rows[mine]] as const) : [])];
  const champion = detail.status === 'finished' ? rows[0]?.userId : null;
  return (
    <section className="lobby-panel lobby-standings">
      <h3>
        <span aria-hidden="true">📊</span> {tr('lobby.standingsTitle')}
      </h3>
      <ol className="lobby-rank-list">
        {shown.map((s, i) =>
          s === 'gap' ? (
            <li key={`gap${i}`} className="lobby-rank-gap" aria-hidden="true">
              ⋯
            </li>
          ) : (
            <li
              key={s.userId}
              className={['lobby-rank-row', s.userId === me ? 'me' : '', s.rank <= 3 ? `top${s.rank}` : '', s.dropped || (s.inElim && !s.alive) ? 'out' : '', cut && s.rank === cut ? 'cut' : ''].join(' ')}
              aria-current={s.userId === me ? 'true' : undefined}
            >
              <span className="lobby-rank-n">{s.rank}</span>
              <Face id={s.userId} name={s.name} leaders={leaders} size="tiny" />
              <span className="lobby-rank-name">
                <span className="lobby-rank-nick">
                  <CrewName crew={s.crew}>{virtualName(tr, s)}</CrewName>
                </span>
                {s.userId === me && <span className="lobby-you-tag">{tr('lobby.you')}</span>}
                {s.userId === champion && <span className="tour-badge gold">{tr('tour.badgeChampion')}</span>}
                {s.dropped && <span className="tour-badge">{tr('tour.badgeDropped')}</span>}
              </span>
              <span className="lobby-rank-rec">
                {s.wins}-{s.losses}
              </span>
              <span className="lobby-rank-pts">{s.points}</span>
            </li>
          ),
        )}
      </ol>
      {cut && rows.length > cut && <p className="muted small lobby-cut-note">{tr('lobby.cutLine', { n: cut })}</p>}
      {rows.length > TOP_ROWS + 1 && (
        <button type="button" className="btn small lobby-rank-more" onClick={() => setAll((v) => !v)} aria-expanded={all}>
          {all ? tr('lobby.showLess') : tr('lobby.showAll', { n: rows.length })}
        </button>
      )}
    </section>
  );
}

export function LobbyPrizes({ detail }: { detail: TournamentDetail }) {
  const tr = useT();
  const prizes = detail.prizes ?? [];
  if (!prizes.length) return null;
  return (
    <section className="lobby-panel lobby-prizes">
      <h3>
        <span aria-hidden="true">🏆</span> {tr('tour.prizesTitle')}
      </h3>
      <ul>
        {prizes.map((p) => (
          <li key={p.id}>
            <span className={['lobby-prize-photo', p.imageUrl ? '' : 'empty'].join(' ')}>{p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" /> : <span aria-hidden="true">🎁</span>}</span>
            <span className="lobby-prize-text">
              {p.place && <small>{p.place}</small>}
              {p.url ? (
                <a className="text-link" href={p.url} target="_blank" rel="noopener noreferrer">
                  {p.title}
                </a>
              ) : (
                <b>{p.title}</b>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
