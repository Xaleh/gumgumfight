// Layout da mesa no desktop: os quatro modelos prontos que o jogador escolhe em Configurações › Layout da
// mesa. O padrão é a mesa do GumGum Fight (`Board`, cada lado numa faixa só); os outros três são a mesa em
// pé (`UprightBoard`), de proporções fixas. Daqui saem o que muda de um modelo para o outro e as medidas
// que dimensionam as cartas para a mesa nunca sair da tela. Funções puras, sem React.

/**
 * A mesa de quem joga no desktop:
 * - `classic`: a do app (cada lado numa faixa só, a mão embaixo); o padrão;
 * - `upright`: em pé, como um playmat (Personagens, fileira do Líder, DON!!), a mão embaixo de tudo;
 * - `leader`: a mesma, com a fileira do Líder junto do centro da mesa e os Personagens atrás dela;
 * - `side`: a mesma, com as mãos nos cantos, ao lado da mesa (o hover de um lado, o histórico do outro).
 */
export type BoardStyle = 'classic' | 'upright' | 'leader' | 'side';
export const BOARD_STYLES: readonly BoardStyle[] = ['classic', 'upright', 'leader', 'side'];
export const DEFAULT_STYLE: BoardStyle = 'classic';

/** O que muda entre os modelos da mesa em pé. */
export interface UprightModel {
  /** A sua mão: embaixo da mesa (o leque, como quem segura as cartas) ou num canto, ao lado dela. */
  hand: 'bottom' | 'corner';
  /** A fileira do Líder (Líder, Stage, Deck) junto do centro da mesa, e os Personagens atrás dela. */
  leaderFront: boolean;
}

/** O modelo da mesa em pé de um estilo (`null` na mesa padrão, que é outra mesa: `Board`). */
export function uprightModel(style: BoardStyle): UprightModel | null {
  switch (style) {
    case 'upright':
      return { hand: 'bottom', leaderFront: false };
    case 'leader':
      return { hand: 'bottom', leaderFront: true };
    case 'side':
      return { hand: 'corner', leaderFront: false };
    default:
      return null;
  }
}

/**
 * O painel lateral (carta em detalhe e histórico) existe neste estilo? Com as mãos nos cantos, o hover e o
 * histórico ficam ao lado da mesa, e o painel não tem o que mostrar.
 */
export function hasSidePanel(style: BoardStyle): boolean {
  return uprightModel(style)?.hand !== 'corner';
}

/**
 * O estilo salvo. Qualquer valor desconhecido volta ao padrão. Quem salvou quando a mesa era montada bloco a
 * bloco (`custom`, com o `boardLayout` dos blocos) passa ao modelo mais parecido: com a mão embaixo da
 * mesa, a mesa em pé; senão, a de mãos nos cantos.
 */
export function parseStyle(raw: unknown, legacyLayout?: unknown): BoardStyle {
  if (BOARD_STYLES.includes(raw as BoardStyle)) return raw as BoardStyle;
  if (raw !== 'custom') return DEFAULT_STYLE;
  const hand = (legacyLayout as { hand?: { position?: unknown } } | null | undefined)?.hand?.position;
  return hand === 'bottom' ? 'upright' : 'side';
}

// ------------------------------------------------------------------ medidas

/** Proporções da mesa em pé, em larguras de carta (`--cw`); o CSS (`.up-*`) usa os mesmos números. */
export const UPRIGHT = {
  /** Proporção altura/largura de uma carta. */
  ratio: 1.396,
  /** Largura da mesa: a Vida numa ponta, os cinco Personagens, o Deck na outra. */
  boardW: 10,
  /** Altura de cada metade: Personagens, fileira do Líder e fileira de DON!!, com as folgas. */
  halfH: 4.39,
  /** A sua mão embaixo da mesa: o quanto do leque fica acima da borda da tela, e a ponta da mão do oponente. */
  handShown: 1.22,
  oppPeek: 0.42,
  /** Largura de cada lateral com as mãos nos cantos: a mínima e a máxima (a sobra da tela as alarga). */
  side: 2.7,
  sideMax: 4.4,
} as const;

export interface UprightMeasure {
  /** Altura ocupada, em `--cw`. */
  rows: number;
  /** Altura fixa ocupada, em px (faixa do meio, barra da mão, folgas). */
  fixedPx: number;
  /** Largura ocupada, em `--cw`: a mesa e, com as mãos nos cantos, as duas laterais. */
  cols: number;
  /** Largura fixa ocupada, em px (folgas; com a mão embaixo, o lugar dos botões do canto). */
  fixedW: number;
  /** Largura mínima de cada lateral, em `--cw` (0 = sem laterais). */
  side: number;
}

/**
 * Quanto a mesa em pé ocupa, para o CSS calcular o `--cw`:
 * `--cw = min((altura - fixedPx) / rows, (largura - fixedW) / cols, teto)`. A mesa ainda mede o resultado
 * e aperta se algo passar (ver `UprightBoard`).
 */
export function measureUpright(m: UprightModel): UprightMeasure {
  const board = 2 * UPRIGHT.halfH;
  if (m.hand === 'bottom') {
    return {
      rows: board + UPRIGHT.oppPeek + UPRIGHT.handShown,
      // faixa do meio (64), barra da mão (26), a faixa do oponente (8) e as folgas entre os blocos
      fixedPx: 64 + 26 + 8 + 30,
      cols: UPRIGHT.boardW,
      // os botões do canto (menu, histórico, Auto) ficam à esquerda da mesa: numa janela estreita ela cede o lugar
      fixedW: 128,
      side: 0,
    };
  }
  // faixa do meio (64), as folgas de cima e de baixo (16) e as entre as metades
  return { rows: board, fixedPx: 64 + 16 + 16, cols: UPRIGHT.boardW + 2 * UPRIGHT.side, fixedW: 56, side: UPRIGHT.side };
}
