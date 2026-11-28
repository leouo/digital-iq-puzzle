import { BOARD_COLS, BOARD_ROWS } from '../core/board';

/*
 * Geometria do tabuleiro e das peças (unidades do viewBox SVG). Regras de alinhamento:
 * - O passo entre furos é uniforme em todo o tabuleiro (as peças atravessam as seções).
 * - A borda do painel central passa exatamente no meio do vão entre furos, então a folga
 *   entre a borda e os furos é igual nos quatro lados: (CELL - 2 * HOLE_R) / 2.
 * - Os cantos arredondados são concêntricos aos furos dos cantos: raio = distância do
 *   centro do furo do canto até a borda.
 */

/** Passo entre células (centro a centro). */
export const CELL = 10;
export const HOLE_R = 3.9;
export const BALL_R = 4.75;
export const LINK_WIDTH = 2.6;
/** Margem entre a grade de células e a borda externa do tabuleiro. */
export const PADDING = 3;
/** Espessura da borda externa, desenhada inteira dentro do viewBox. */
export const RIM = 0.6;

/** Tamanho do viewBox do tabuleiro padrão (5 × 11): 116 × 56. */
export const BOARD_VIEW_W = BOARD_COLS * CELL + PADDING * 2;
export const BOARD_VIEW_H = BOARD_ROWS * CELL + PADDING * 2;
