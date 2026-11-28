/**
 * Modelo do tabuleiro. Este módulo (e todo `src/core/`) é TypeScript puro:
 * sem DOM, sem Preact, sem efeitos colaterais — para ser testável isoladamente.
 */

export const BOARD_ROWS = 5;
export const BOARD_COLS = 11;

/** Larguras (em colunas) das seções do tabuleiro, da esquerda para a direita. */
export const BOARD_SECTIONS = [3, 5, 3] as const;

export type Cell = { row: number; col: number };

export type Section = 'side' | 'center';

/** Lista todas as células de um tabuleiro retangular, linha por linha. */
export function boardCells(rows: number, cols: number): Cell[] {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows <= 0 || cols <= 0) {
    throw new RangeError(`Dimensões inválidas: ${rows}x${cols}`);
  }
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      cells.push({ row, col });
    }
  }
  return cells;
}

/** Faixa de colunas `[start, end)` da seção central do tabuleiro padrão. */
export function centerColumns(): { start: number; end: number } {
  const [left, center] = BOARD_SECTIONS;
  return { start: left, end: left + center };
}

/** Seção a que uma coluna do tabuleiro padrão pertence. */
export function columnSection(col: number): Section {
  if (!Number.isInteger(col) || col < 0 || col >= BOARD_COLS) {
    throw new RangeError(`Coluna fora do tabuleiro: ${col}`);
  }
  const { start, end } = centerColumns();
  return col >= start && col < end ? 'center' : 'side';
}
