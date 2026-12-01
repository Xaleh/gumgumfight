// A mesa em pé do desktop, como um playmat: cada metade com a Vida numa ponta, os cinco Personagens e, na
// outra ponta, os contadores de DON!! e o Deck; a fileira do Líder (Líder e Stage) e a de DON!! (deck de
// DON!!, área de custo e Descarte). O oponente é a mesma mesa girada. São três modelos, escolhidos em
// Configurações › Layout da mesa (`game/boardLayout.ts`): a sua mão embaixo de tudo, a mesma com a fileira
// do Líder junto do centro, e a de mãos nos cantos (o hover de um lado da mesa, o histórico do outro).
// As proporções são fixas: nenhum bloco muda de tamanho ou de lugar fora desses modelos.
//
// Reaproveita as zonas da mesa padrão (`Board.tsx`), com o mesmo markup: o CSS das cartas, as âncoras das
// animações (`data-anchor`) e os alvos do arrasto (`data-drop`, `.don-row.bottom`, `.hand.bottom`)
// continuam os mesmos.

import { MAX_CHARACTERS, type GameState, type PlayerId } from '@gumgum/engine';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { measureUpright, UPRIGHT, type UprightModel } from '../game/boardLayout';
import { useT } from '../i18n';
import {
  type BoardHandlers,
  DeckPile,
  DonCards,
  DonDeck,
  DonRow,
  DonStats,
  FieldCard,
  Hand,
  LeaderZone,
  LifeZone,
  PlayerBanner,
  StageZone,
  TrashPile,
  vars,
} from './Board';

export interface UprightBoardProps extends BoardHandlers {
  state: GameState;
  bottom: PlayerId;
  revealTop: boolean;
  revealBottom: boolean;
  model: UprightModel;
  /** Botões do canto superior esquerdo (menu, histórico, Auto). */
  corner?: ReactNode;
  /** Botões perto da sua mesa (chat online, treinador). */
  tools?: ReactNode;
  /** A faixa do meio: turno, confronto, Encerrar turno (CenterBand). */
  center: ReactNode;
  bannerExtra?: (player: PlayerId) => ReactNode;
  handOrder?: string[];
  lifted?: string | null;
  ghost?: string | null;
  onExpandHand?: () => void;
  onSortHand?: () => void;
  turnPulse?: boolean;
  handHint?: ReactNode;
  /** Mãos nos cantos: a carta em detalhe ao lado da mesa (à esquerda) e o histórico (à direita). */
  sideLeft?: ReactNode;
  sideRight?: ReactNode;
  /** Prévia (escolha do layout): a mesa não responde a cliques. */
  inert?: boolean;
}

function Half({
  state,
  player,
  position,
  tools,
  h,
}: {
  state: GameState;
  player: PlayerId;
  position: 'top' | 'bottom';
  tools?: ReactNode;
  h: BoardHandlers;
}) {
  const ps = state.players[player];
  const isActive = state.activePlayer === player && state.phase === 'main';
  const slots = Array.from({ length: MAX_CHARACTERS }, (_, i) => ps.characters[i] ?? null);
  return (
    <section className={['up-half', position, isActive ? 'active-side' : '', h.fieldDrop(player) ? 'drop-ok' : ''].join(' ')}>
      <div className="up-life">
        <LifeZone state={state} player={player} h={h} />
      </div>
      <div className="field-row up-field">
        {slots.map((fc, i) => (
          <div key={fc?.uid ?? `empty${i}`} className="slot">
            {fc ? <FieldCard state={state} uid={fc.uid} fc={fc} h={h} /> : <div className="slot-empty" />}
          </div>
        ))}
      </div>
      <div className="up-stats">
        <DonStats state={state} player={player} />
      </div>
      <div className="up-base">
        {tools && <div className="side-tools up-tools">{tools}</div>}
        <LeaderZone state={state} player={player} h={h} />
        <StageZone state={state} player={player} h={h} />
      </div>
      <div className="up-deck">
        <DeckPile state={state} player={player} h={h} />
      </div>
      <DonRow state={state} player={player} position={position} className="up-don" h={h}>
        <DonDeck state={state} player={player} />
        <DonCards state={state} player={player} h={h} />
      </DonRow>
      <div className="up-trash">
        <TrashPile state={state} player={player} h={h} />
      </div>
    </section>
  );
}

/** Até quantas vezes a mesa aperta a conta quando, mesmo assim, algo passou da tela. */
const FIT_PASSES = 4;

/**
 * Quanto a mesa passou da tela, em px, pelas caixas de layout dos blocos: a coluna do meio (a mesa e as
 * faixas das mãos) contra a altura e a largura dela, e cada lateral (os botões, as mãos) contra a altura dela.
 *
 * Não usa `scrollHeight` / `scrollWidth` porque eles contam o que sai da caixa por `transform`: a carta da
 * mão erguida pelo mouse, o leque girado, uma carta em animação. Com eles, passar o mouse na mão encolhia
 * a mesa inteira. O hover e o histórico (o meio da lateral) cedem espaço e também não entram na conta.
 */
function overflow(mat: HTMLElement): { h: number; w: number } {
  let h = 0;
  let w = 0;
  const col = mat.querySelector<HTMLElement>(':scope > .up-col');
  if (col) {
    const cs = getComputedStyle(col);
    const blocks = Array.from(col.children) as HTMLElement[];
    const gap = parseFloat(cs.rowGap) || 0;
    const innerH = col.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const innerW = col.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    h = blocks.reduce((sum, el) => sum + el.offsetHeight, gap * Math.max(0, blocks.length - 1)) - innerH;
    // A largura que conta é a das metades da mesa (as faixas se ajustam à coluna).
    const halves = Array.from(col.querySelectorAll<HTMLElement>('.up-half'));
    w = Math.max(0, ...halves.map((el) => el.offsetWidth)) - innerW;
  }
  mat.querySelectorAll<HTMLElement>(':scope > .up-side').forEach((side) => {
    // Os blocos da lateral empilham de cima para baixo: o último é o que passa da borda de baixo.
    const last = side.lastElementChild as HTMLElement | null;
    if (last) h = Math.max(h, last.offsetTop + last.offsetHeight - side.clientHeight);
  });
  return { h, w };
}

export function UprightBoard({
  state,
  bottom,
  revealTop,
  revealBottom,
  model,
  corner,
  tools,
  center,
  bannerExtra,
  handOrder,
  lifted,
  ghost,
  onExpandHand,
  onSortHand,
  turnPulse,
  handHint,
  sideLeft,
  sideRight,
  inert,
  ...handlers
}: UprightBoardProps) {
  const t = useT();
  const top = (bottom === 0 ? 1 : 0) as PlayerId;
  const m = measureUpright(model);
  const root = useRef<HTMLDivElement>(null);
  /**
   * Rede de segurança: fator que aperta `rows`/`cols` quando a mesa medida passou da tela. Só recomeça
   * quando o modelo ou o tamanho da coluna mudam: nada do que acontece na partida (cartas na mão, a etapa
   * de Counter, o mouse numa carta) muda a altura dos blocos, então o tamanho das cartas não muda no meio dela.
   */
  const [fit, setFit] = useState({ rows: 1, cols: 1, pass: 0 });
  const fitKey = `${model.hand}/${model.leaderFront}`;
  const lastKey = useRef(fitKey);
  if (lastKey.current !== fitKey) {
    lastKey.current = fitKey;
    if (fit.pass !== 0) setFit({ rows: 1, cols: 1, pass: 0 });
  }
  // Antes de pintar: as passadas do aperto não aparecem na tela como cartas encolhendo aos poucos.
  useLayoutEffect(() => {
    const el = root.current;
    const col = el?.parentElement;
    if (!el || !col) return;
    // A coluna ainda sem medida (o useBoardSize dela é do pai e roda depois deste efeito): mede aqui, senão o --cw sairia da janela inteira.
    if (!col.style.getPropertyValue('--bh')) {
      col.style.setProperty('--bw', `${col.clientWidth}px`);
      col.style.setProperty('--bh', `${col.clientHeight}px`);
      col.toggleAttribute('data-landscape', col.clientWidth >= col.clientHeight);
    }
    // Sem espaço de verdade (a caixa ainda sem altura, uma aba escondida), não há o que medir.
    if (fit.pass >= FIT_PASSES || el.clientHeight < 120 || el.clientWidth < 240) return;
    const over = overflow(el);
    if (over.h <= 1 && over.w <= 1) return;
    // Aperta na proporção do que passou (no máximo o dobro por vez).
    const by = (px: number, size: number) => Math.min(2, 1 + px / size) * 1.02;
    setFit((f) => ({
      rows: over.h > 1 ? f.rows * by(over.h, el.clientHeight) : f.rows,
      cols: over.w > 1 ? f.cols * by(over.w, el.clientWidth) : f.cols,
      pass: f.pass + 1,
    }));
  });
  // A janela mudou de tamanho: a conta recomeça do zero (e mede de novo, mesmo sem aperto antes).
  useLayoutEffect(() => {
    const el = root.current?.parentElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let w = el.clientWidth;
    let h = el.clientHeight;
    const ro = new ResizeObserver(() => {
      // O observer avisa uma vez ao começar a observar, com o tamanho de sempre: não é mudança.
      if (el.clientWidth === w && el.clientHeight === h) return;
      w = el.clientWidth;
      h = el.clientHeight;
      setFit({ rows: 1, cols: 1, pass: 0 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handBottom = model.hand === 'bottom';
  const nHand = state.players[bottom].hand.length;
  const myHand = (
    <div className="up-hand mine" data-drop="hand">
      <div className="up-hand-bar">
        <PlayerBanner state={state} player={bottom} align="left" pulse={turnPulse} extra={bannerExtra?.(bottom)} />
        {handHint && <div className="hand-hint up-hand-hint">{handHint}</div>}
        {nHand > 0 && (onExpandHand || onSortHand) && (
          <div className="hand-tools up-hand-tools">
            {onSortHand && (
              <button className="hand-expand sort" onClick={onSortHand} title={t('board.sortTitle')}>
                {t('board.sort')}
              </button>
            )}
            {onExpandHand && (
              <button className="hand-expand" onClick={onExpandHand} title={t('board.expandTitle')}>
                {t('board.expand')} <b>{nHand}</b>
              </button>
            )}
          </div>
        )}
      </div>
      <div className="up-hand-box">
        <Hand state={state} player={bottom} reveal={revealBottom} position="bottom" order={handOrder} lifted={lifted} ghost={ghost} {...handlers} />
      </div>
    </div>
  );
  const oppHand = (
    <div className="up-hand opp">
      <Hand state={state} player={top} reveal={revealTop} position="top" {...handlers} />
    </div>
  );
  const oppBanner = <PlayerBanner state={state} player={top} align="right" extra={bannerExtra?.(top)} />;

  const style = vars({
    '--rows': m.rows * fit.rows,
    '--cols': m.cols * fit.cols,
    '--fixed': `${m.fixedPx}px`,
    '--fixedw': `${m.fixedW}px`,
    '--bwu': UPRIGHT.boardW,
    '--side': m.side,
    '--side-max': UPRIGHT.sideMax,
  });

  return (
    <div
      ref={root}
      className={['mat', 'up-mat', handBottom ? 'hand-bottom' : 'hand-corner', model.leaderFront ? 'leader-front' : '', inert ? 'inert' : ''].join(' ')}
      style={style}
    >
      {corner && handBottom && <div className="corner">{corner}</div>}
      <div className="up-col">
        {handBottom && (
          <div className="up-strip top">
            {oppHand}
            {oppBanner}
          </div>
        )}
        <div className="up-board" data-drop="field" data-anchor="arena">
          <Half state={state} player={top} position="top" h={handlers} />
          <div className="center-band up-center" data-drop="field">
            {center}
          </div>
          <Half state={state} player={bottom} position="bottom" tools={tools} h={handlers} />
        </div>
        {handBottom && <div className="up-strip bottom">{myHand}</div>}
      </div>
      {!handBottom && (
        <>
          <div className="up-side left">
            {/* Os botões do canto no topo da lateral, para não cobrirem a carta em detalhe. */}
            {corner && <div className="corner up-corner">{corner}</div>}
            <div className="up-middle">{sideLeft}</div>
            {myHand}
          </div>
          <div className="up-side right">
            {oppHand}
            <div className="up-opp-bar">{oppBanner}</div>
            <div className="up-middle">{sideRight}</div>
          </div>
        </>
      )}
    </div>
  );
}
