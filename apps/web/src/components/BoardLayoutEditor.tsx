// Configurações › Layout da mesa: a prévia da mesa (viva: muda a cada toque) e os quatro modelos prontos,
// cada um num cartão com o desenho dele. Aberto nas Configurações (com uma partida de exemplo) ou no menu
// da partida (com a própria partida). A escolha só vale ao salvar.

import { type CardData, cardDef, createScenario, type GameState, type PlayerId } from '@gumgum/engine';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { BOARD_STYLES, type BoardStyle, DEFAULT_STYLE, hasSidePanel, uprightModel } from '../game/boardLayout';
import { buildSetup } from '../game/setup';
import { useBoardSize } from '../hooks/useBoardSize';
import { type MessageKey, useT } from '../i18n';
import { useSettings } from '../settings';
import { Board, type BoardHandlers } from './Board';
import { CardTextInfo } from './CardInfo';
import { CardView } from './CardView';
import { UprightBoard } from './UprightBoard';

/** A mesa da prévia não responde a nada. */
const INERT: BoardHandlers = {
  highlight: () => null,
  onCard: () => undefined,
  onCardDouble: () => undefined,
  onHover: () => undefined,
  onDon: () => undefined,
  donPicked: () => [],
  donHighlight: () => false,
  donDrop: () => false,
  onTrash: () => undefined,
  canDragHand: () => false,
  canDragAttacker: () => false,
  canDragDon: () => false,
  canDragAttached: () => false,
  fieldDrop: () => false,
};

/**
 * Uma partida de exemplo para a prévia fora da partida: o primeiro deck da lista (ou o primeiro pronto),
 * no turno 8, com Personagens em campo, DON!! na área de custo e algumas cartas no descarte.
 */
async function sampleState(): Promise<GameState> {
  const decks = await api.decks();
  const deck = decks.find((d) => d.kind === 'builtin' && d.valid) ?? decks[0];
  if (!deck) throw new Error('no decks');
  const setup = await buildSetup('bot', [deck.id, deck.id], ['Luffy', 'Bullnard'], 8, 'standard', 0);
  const cards = new Map<string, CardData>(setup.config.cards.map((c) => [c.id, c]));
  /** Cada lado tira as cartas do próprio deck: as cópias que sobram de cada id, para não pedir mais do que há. */
  const pool = () => {
    const left = new Map(setup.config.players[0].deck.cards.map((c) => [c.id, c.count]));
    const take = (n: number, category?: CardData['category']): string[] => {
      const out: string[] = [];
      for (const id of left.keys()) {
        if (category && cards.get(id)?.category !== category) continue;
        while (out.length < n && (left.get(id) ?? 0) > 0) {
          out.push(id);
          left.set(id, (left.get(id) ?? 0) - 1);
        }
        if (out.length >= n) break;
      }
      return out;
    };
    return take;
  };
  const mine = pool();
  const theirs = pool();
  const myChars = mine(3, 'character');
  const myTrash = [...mine(1, 'character'), ...mine(2, 'event')];
  const myHand = mine(7);
  const theirChars = theirs(3, 'character');
  const theirHand = theirs(6);
  try {
    return createScenario(setup.config, {
      turn: 8,
      active: 0,
      sides: [
        { characters: myChars, hand: myHand, donActive: 6, donRested: 1, life: 4, trash: myTrash },
        { characters: theirChars.map((id, i) => ({ id, rested: i === 1 })), hand: theirHand, donRested: 7, leader: { don: 1 }, life: 5 },
      ],
    });
  } catch {
    // Um deck sem cópias suficientes para o cenário: a partida recém-começada já serve para ver a mesa.
    return createScenario(setup.config, { turn: 1, active: 0, sides: [{}, {}] });
  }
}

/** Prévia do painel lateral (o de verdade mora no GameScreen): a carta em detalhe e o histórico. */
function PanelPreview({ state }: { state: GameState }) {
  const t = useT();
  return (
    <aside className="side-panel tabbed-panel player-panel layout-preview-panel" aria-hidden="true">
      <div className="panel-tabs">
        <div className="seg small">
          <button type="button" className="on">
            {t('game.log')}
          </button>
          <button type="button">{t('game.decklist')}</button>
        </div>
      </div>
      <DetailPreview state={state} />
      <LogPreview state={state} />
    </aside>
  );
}

function LogPreview({ state }: { state: GameState }) {
  const t = useT();
  return (
    <div className="log">
      {state.log.length ? (
        state.log.slice(-12).map((e, i) => (
          <div key={i} className={['log-line', e.player === null ? '' : `p${e.player}`].join(' ')}>
            {e.text}
          </div>
        ))
      ) : (
        <div className="log-line muted">{t('layout.logPlaceholder')}</div>
      )}
    </div>
  );
}

function DetailPreview({ state }: { state: GameState }) {
  const ps = state.players[0];
  const uid = ps.characters[0]?.uid ?? ps.leader.uid;
  return (
    <div className="detail">
      <div className="detail-card">
        <CardView state={state} uid={uid} />
      </div>
      <CardTextInfo def={cardDef(state, uid)} />
    </div>
  );
}

/**
 * O desenho de um modelo: a tela, as duas metades da mesa (o oponente em cima), o Líder, os Personagens, os
 * DON!! e as mãos. Só para reconhecer a mesa de relance; as proporções de verdade estão na prévia.
 */
function ModelThumb({ style }: { style: BoardStyle }) {
  const model = uprightModel(style);
  const cards = (x: number, y: number, n: number, w: number, h: number, gap: number, cls = 'lt-card') =>
    Array.from({ length: n }, (_, i) => <rect key={`${cls}${x}-${y}-${i}`} className={cls} x={x + i * (w + gap)} y={y} width={w} height={h} rx="1" />);
  let body: ReactNode;
  if (!model) {
    // A mesa padrão: cada lado numa faixa só (base, Personagens, DON!!), a sua mão embaixo e o painel à direita.
    body = (
      <>
        <rect className="lt-top" x="4" y="12" width="118" height="26" rx="3" />
        <rect className="lt-bottom" x="4" y="46" width="118" height="26" rx="3" />
        {cards(12, 18, 3, 6, 9, 2, 'lt-don')}
        {cards(40, 16, 5, 8, 12, 3)}
        <rect className="lt-leader" x="102" y="16" width="9" height="13" rx="1" />
        <rect className="lt-leader" x="15" y="52" width="9" height="13" rx="1" />
        {cards(40, 53, 5, 8, 12, 3)}
        {cards(98, 55, 3, 6, 9, 2, 'lt-don')}
        {cards(45, 4, 5, 6, 5, 1, 'lt-opp')}
        {cards(36, 77, 7, 7, 13, 1, 'lt-hand')}
        <rect className="lt-panel" x="128" y="4" width="28" height="82" rx="3" />
      </>
    );
  } else {
    const corner = model.hand === 'corner';
    // A mesa em pé: três fileiras por metade (Personagens, Líder e DON!!), a do oponente girada.
    const x = corner ? 46 : 34;
    const [field, base] = model.leaderFront ? [1, 0] : [0, 1];
    const top = corner ? 6 : 10;
    const rowH = corner ? 11 : 9;
    const halfH = 3 * rowH + 4;
    const row = (half: 'top' | 'bottom', i: number) => (half === 'bottom' ? top + halfH + 8 + 2 + i * rowH : top + 2 + (2 - i) * rowH);
    const half = (which: 'top' | 'bottom') => {
      const flip = which === 'top';
      return (
        <g key={which}>
          <rect className={`lt-${which}`} x={x} y={which === 'top' ? top : top + halfH + 8} width="68" height={halfH} rx="3" />
          <rect className="lt-card" x={flip ? x + 59 : x + 3} y={row(which, flip ? 1 : 0)} width="6" height={rowH * 2 - 3} rx="1" />
          {cards(x + 13, row(which, field), 5, 6, rowH - 3, 3)}
          <rect className="lt-leader" x={x + 31} y={row(which, base)} width="6" height={rowH - 3} rx="1" />
          <rect className="lt-card" x={flip ? x + 22 : x + 40} y={row(which, base)} width="6" height={rowH - 3} rx="1" />
          <rect className="lt-card" x={flip ? x + 3 : x + 59} y={row(which, base)} width="6" height={rowH - 3} rx="1" />
          {cards(flip ? x + 25 : x + 13, row(which, 2), 6, 4, rowH - 4, 1, 'lt-don')}
        </g>
      );
    };
    body = (
      <>
        {half('top')}
        {half('bottom')}
        {corner ? (
          <>
            {cards(6, 68, 5, 6, 14, 1, 'lt-hand')}
            <rect className="lt-panel" x="6" y="22" width="34" height="40" rx="3" />
            {cards(121, 6, 5, 5, 9, 1, 'lt-opp')}
            <rect className="lt-panel" x="120" y="20" width="34" height="64" rx="3" />
          </>
        ) : (
          <>
            {cards(54, 3, 5, 5, 5, 1, 'lt-opp')}
            {cards(41, 79, 7, 7, 11, 1, 'lt-hand')}
            <rect className="lt-panel" x="128" y="4" width="28" height="82" rx="3" />
          </>
        )}
      </>
    );
  }
  return (
    <svg className="layout-thumb" viewBox="0 0 160 90" aria-hidden="true">
      {body}
    </svg>
  );
}

/**
 * A tela. `state`: a partida em andamento (no menu da partida); sem ela, uma partida de exemplo.
 */
export function BoardLayoutEditor({ state, onClose }: { state?: GameState; onClose: () => void }) {
  const t = useT();
  const settings = useSettings();
  /** O modelo em edição (só vale ao salvar). */
  const [style, setStyle] = useState<BoardStyle>(settings.boardStyle);
  const [sample, setSample] = useState<GameState | null>(state ?? null);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState<MessageKey | null>(null);
  useEffect(() => {
    if (state) return;
    let cancelled = false;
    sampleState().then(
      (s) => !cancelled && setSample(s),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [state]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  // A prévia mede a própria coluna (--bw/--bh), como a mesa de verdade faz no GameScreen.
  const previewCol = useRef<HTMLDivElement>(null);
  useBoardSize(previewCol);
  const model = uprightModel(style);
  const dirty = style !== settings.boardStyle;
  const key = (k: string) => k as MessageKey;
  const save = () => {
    settings.update({ boardStyle: style });
    setToast('layout.saved');
  };
  const bottom: PlayerId = 0;

  // A coluna da prévia existe desde o primeiro render (mesmo sem a partida de exemplo ainda): o useBoardSize
  // mede a coluna ao montar e só avisa de novo quando o tamanho muda; se ela surgisse depois, ficaria sem medida.
  // A faixa do meio da prévia: só a etiqueta do turno, no centro (o lugar do círculo do turno e o de "Encerrar turno" vazios).
  const pill = sample && (
    <>
      <span />
      <div className="band-middle">
        <span className="hint-pill soft">{t('layout.previewTurn', { n: sample.turn })}</span>
      </div>
      <span />
    </>
  );
  // O painel lateral (carta em detalhe e histórico) abre e fecha pelo botão do histórico; com as mãos nos
  // cantos ele não existe: os dois ficam ao lado da mesa.
  const panelShown = Boolean(sample) && hasSidePanel(style) && settings.sidePanel;
  const preview: ReactNode = (
    <div className={['layout-preview', model ? '' : 'classic', panelShown ? '' : 'no-panel'].join(' ')}>
      <div className="board-col layout-preview-col" ref={previewCol}>
        {sample && !model ? (
          <Board state={sample} bottom={bottom} revealBottom revealTop={false} corner={null} center={pill} {...INERT} />
        ) : sample && model ? (
          <UprightBoard
            state={sample}
            bottom={bottom}
            revealBottom
            revealTop={false}
            model={model}
            center={pill}
            sideLeft={model.hand === 'corner' ? <DetailPreview state={sample} /> : undefined}
            sideRight={model.hand === 'corner' ? <LogPreview state={sample} /> : undefined}
            inert
            {...INERT}
          />
        ) : (
          <div className="layout-preview-wait">{failed ? t('layout.previewFailed') : t('common.loading')}</div>
        )}
      </div>
      {panelShown && sample && <PanelPreview state={sample} />}
    </div>
  );

  return (
    <div className="modal-backdrop sheet-backdrop page-sheet centered" onClick={onClose}>
      <div className="sheet layout-sheet" role="dialog" aria-label={t('layout.title')} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3>{t('layout.title')}</h3>
          <button className="zoom-close static" onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </div>
        <div className="sheet-body layout-body">
          <div className="layout-preview-note muted small">
            <span>{t('layout.previewHint')}</span>
            <span>
              {t(key(`layout.model.${style}`))}
              {dirty ? ` · ${t('layout.unsaved')}` : ''}
            </span>
          </div>
          {preview}
          <div className="layout-models" role="radiogroup" aria-label={t('layout.models')}>
            {BOARD_STYLES.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === style}
                className={['layout-model', id === style ? 'on' : ''].join(' ')}
                onClick={() => setStyle(id)}
              >
                <ModelThumb style={id} />
                <span className="layout-model-name">
                  {t(key(`layout.model.${id}`))}
                  {id === DEFAULT_STYLE && <span className="layout-tag">{t('layout.default')}</span>}
                </span>
                <span className="layout-hint">{t(key(`layout.modelHint.${id}`))}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="sheet-foot layout-foot">
          <span className="layout-toast" role="status">
            {toast ? t(toast) : ''}
          </span>
          <div className="layout-actions">
            <button className="btn" onClick={() => setStyle(settings.boardStyle)} disabled={!dirty}>
              {t('common.cancel')}
            </button>
            <button className="btn primary" onClick={save} disabled={!dirty}>
              {t('common.save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
