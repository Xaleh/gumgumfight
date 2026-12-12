import { type Action, cardDef, cardImage, deckOfPlayer, type GameState, type PlayerId } from '@gumgum/engine';
import { Fragment, type ReactNode } from 'react';
import { winReasonText } from '../game/engineText';
import { useT, useTryT } from '../i18n';
import { CardView } from './CardView';

interface Props {
  state: GameState;
  human: PlayerId | null;
  actions: Action[];
  /** Sem ele, sem o botão de saída (replay embutido num app parceiro). */
  onExit?: () => void;
  /** Texto do botão de saída (padrão "Voltar ao menu"). */
  exitLabel?: string;
  /** Sandbox: a segunda saída ("Sair do Sandbox"; a primeira volta ao editor da mesa). */
  onLeave?: () => void;
  leaveLabel?: string;
  onRematch?: () => void;
  /** Texto do botão de revanche (online: "Pedir revanche"). */
  rematchLabel?: string;
  /** Baixar o replay (não nas partidas de torneio: o replay fica na página do torneio, depois do fim). */
  onReplay?: () => void;
  onLog: () => void;
  /** Fecha o resumo e volta à mesa como ela terminou (no replay, para rever a partida voltando as ações). */
  onClose?: () => void;
  /** Texto do botão que fecha o resumo (padrão "Voltar para a mesa"). */
  closeLabel?: string;
  /** Informações a mais (online: recompensa da ranqueada). */
  extra?: ReactNode;
  /** Relatar um bug da partida (só para quem jogou uma partida gravada no servidor). */
  onReport?: () => void;
  /** Ver a decklist de um jogador (a do oponente; quem assiste vê as duas). */
  onDeck?: (player: PlayerId) => void;
  /** Bot do Time: a nota e o envio das jogadas marcadas (só para o Time, numa partida contra o bot gravada). */
  feedback?: ReactNode;
}

/** Resumo do fim da partida: resultado, carta do jogo e números. */
export function GameResult({ state, human, actions, onExit, exitLabel, onLeave, leaveLabel, onRematch, rematchLabel, onReplay, onLog, onClose, closeLabel, extra, onReport, onDeck, feedback }: Props) {
  const t = useT();
  const tryT = useTryT();
  const me: PlayerId = human ?? state.winner ?? 0;
  const opp = (me === 0 ? 1 : 0) as PlayerId;
  const won = state.winner === me;
  // Sem vencedor: os dois perderam juntos (9-2-1) ou houve um laço infinito (11-1).
  const draw = state.winner === null;
  const title = draw
    ? t('result.draw')
    : human === null
      ? t('result.playerWon', { name: state.players[state.winner ?? 0].name })
      : won
        ? t('result.victory')
        : t('result.defeat');

  const mine = actions.filter((a) => a.player === me);
  const attacks = mine.filter((a): a is Extract<Action, { type: 'attack' }> => a.type === 'attack');
  const played = mine.filter((a) => a.type === 'playCard').length;

  // Carta do jogo: a que mais atacou (empate: a mais recente); sem ataques, o Líder.
  const count = new Map<string, number>();
  for (const a of attacks) count.set(a.attacker, (count.get(a.attacker) ?? 0) + 1);
  let mvp = state.players[me].leader.uid;
  let best = 0;
  for (const [uid, n] of count) {
    if (n >= best) {
      best = n;
      mvp = uid;
    }
  }

  const oppLeader = cardDef(state, state.players[opp].leader.uid);
  const oppLeaderImage = cardImage(state, state.players[opp].leader.uid);
  const lifeOf = (p: PlayerId) => {
    const ps = state.players[p];
    const max = Math.max(cardDef(state, ps.leader.uid).life ?? 0, ps.life.length);
    return { left: ps.life.length, max };
  };
  const myLife = lifeOf(me);
  const oppLife = lifeOf(opp);
  // Decklists completas (a visão só traz todas as cartas do oponente com a partida encerrada;
  // numa partida de torneio, nem aí: a lista fica fechada até o fim do torneio e o botão não aparece).
  const decks: PlayerId[] = (human === null ? ([0, 1] as PlayerId[]) : [opp]).filter((p) => deckOfPlayer(state, p) !== null);
  const pips = ({ left, max }: { left: number; max: number }) => (
    <span className="pips">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < left ? 'on' : ''}>
          {i < left ? i + 1 : ''}
        </span>
      ))}
    </span>
  );

  return (
    <div className={['result', won ? 'won' : draw ? 'draw' : 'lost'].join(' ')}>
      <div className="result-sky" />
      <header className="result-head">
        <div className="result-avatar">
          {oppLeaderImage ? (
            <img src={oppLeaderImage} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span>{oppLeader.name.slice(0, 1)}</span>
          )}
        </div>
        <div className="result-vs">
          {t('result.vs', { name: state.players[opp].name, leader: oppLeader.name })}
        </div>
        <h1>{title}</h1>
      </header>

      <div className="result-body">
        <button className="btn small pill" onClick={onLog}>
          {t('result.history')}
        </button>
        <div className="mvp">
          <div className="laurel">
            <span className="crown">♛</span>
            <span>
              {/* Duas linhas, como no troféu. */}
              {t('result.mvp')
                .split('\n')
                .map((line, i) => (
                  <Fragment key={i}>
                    {i > 0 && <br />}
                    {line}
                  </Fragment>
                ))}
            </span>
          </div>
          <div className="mvp-card">
            <CardView state={state} uid={mvp} />
          </div>
        </div>

        <dl className="stats">
          <dt>{t('result.turnOrder')}</dt>
          <dd>{state.firstPlayer === me ? t('result.first') : t('result.second')}</dd>
          <dt>{t('result.turns')}</dt>
          <dd>{state.turn}</dd>
          <dt>{human === null ? t('result.lifeOf', { name: state.players[me].name }) : t('result.yourLife')}</dt>
          <dd>{pips(myLife)}</dd>
          <dt>{t('result.oppLife')}</dt>
          <dd>{pips(oppLife)}</dd>
          <dt>{t('result.attacks')}</dt>
          <dd>{attacks.length}</dd>
          <dt>{t('result.cardsPlayed')}</dt>
          <dd>{played}</dd>
        </dl>
        {state.winReason && <p className="muted small result-reason">{winReasonText(tryT, state)}</p>}
        {extra}
        {feedback}

        <div className="result-actions">
          {onRematch && (
            <button className="btn primary big" onClick={onRematch}>
              {rematchLabel ?? t('result.rematch')}
            </button>
          )}
          {onExit && (
            <button className="btn big" onClick={onExit}>
              {exitLabel ?? t('result.exit')}
            </button>
          )}
          {onLeave && (
            <button className="btn big" onClick={onLeave}>
              {leaveLabel ?? t('result.exit')}
            </button>
          )}
          {onClose && (
            <button className="btn big" onClick={onClose}>
              {closeLabel ?? t('result.backToTable')}
            </button>
          )}
          {onDeck &&
            decks.map((p) => (
              <button key={p} className="btn small pill" onClick={() => onDeck(p)}>
                {human === null ? t('matchDeck.of', { name: state.players[p].name }) : t('matchDeck.opponent')}
              </button>
            ))}
          {onReplay && (
            <button className="btn small pill" onClick={onReplay}>
              {t('result.download')}
            </button>
          )}
          {onReport && (
            <button className="btn small pill" onClick={onReport}>
              {t('result.reportBug')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
