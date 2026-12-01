// "Como a mesa terminou": o que cada jogador tinha no fim da partida e a mesa não mostra — a mão, as cartas
// da Vida (do topo para baixo) e a próxima carta que compraria (o topo do deck). Aparece no resumo do fim de
// jogo sempre que a visão traz essas cartas: nas partidas comuns (o fim revela tudo) e, nas de torneio, para
// os dois jogadores e o Judge depois de a partida (a série) estar decidida; ali o resto do deck segue fechado.

import { type GameState, HIDDEN_REF, type PlayerId } from '@gumgum/engine';
import { useEffect } from 'react';
import { useT } from '../i18n';
import { CardBack, CardView } from './CardView';

const known = (uid: string | undefined): uid is string => uid !== undefined && !uid.startsWith(HIDDEN_REF);

/** A visão do fim da partida traz o que a mesa não mostrava (a próxima carta de algum deck)? */
export function hasFinalTable(state: GameState): boolean {
  return state.phase === 'gameover' && state.players.some((ps) => known(ps.deck[0]));
}

interface FinalTableProps {
  state: GameState;
  /** Quem vê (o lado dele vem por último); null = espectador. */
  human: PlayerId | null;
  /** Partida de torneio: o resto do deck e a lista continuam fechados. */
  sealed: boolean;
  onCard: (uid: string) => void;
  onHover?: (uid: string | null) => void;
}

/** A janela de "Como a mesa terminou", por cima do resumo do fim da partida (como a da decklist do oponente). */
export function FinalTableSheet({ onClose, ...table }: FinalTableProps & { onClose: () => void }) {
  const t = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop sheet-backdrop page-sheet centered deck-backdrop" onClick={onClose}>
      <div className="sheet final-sheet" role="dialog" aria-modal="true" aria-label={t('final.button')} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3>{t('final.button')}</h3>
          <button className="zoom-close static" onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          <FinalTable {...table} />
        </div>
      </div>
    </div>
  );
}

function FinalTable({ state, human, sealed, onCard, onHover }: FinalTableProps) {
  const t = useT();
  const order: PlayerId[] = human === 0 ? [1, 0] : [0, 1];
  const cards = (uids: string[]) =>
    uids.length ? (
      <div className="card-list">
        {uids.map((uid, i) => (known(uid) ? <CardView key={uid} state={state} uid={uid} onClick={() => onCard(uid)} onHover={onHover} /> : <CardBack key={`${uid}:${i}`} />))}
      </div>
    ) : (
      <p className="muted small">{t('final.none')}</p>
    );
  return (
    <div className="final-table">
      <p className="muted small">{t('final.intro')}</p>
      {order.map((p) => {
        const ps = state.players[p];
        return (
          <section key={p} className="final-side">
            <h4>{ps.name}</h4>
            <h5>{t('final.hand', { n: ps.hand.length })}</h5>
            {cards(ps.hand)}
            <h5>{t('final.life', { n: ps.life.length })}</h5>
            {cards([...ps.life].reverse())}
            <h5>{t('final.nextDraw')}</h5>
            {cards(ps.deck.slice(0, 1))}
          </section>
        );
      })}
      {sealed && <p className="muted small">{t('final.sealedNote')}</p>}
    </div>
  );
}
