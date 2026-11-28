/**
 * Modelo do tabuleiro. Este módulo (e todo `src/core/`) é TypeScript puro:
 * sem DOM, sem Preact, sem efeitos colaterais — para ser testável isoladamente.
 */

export const BOARD_ROWS = 5;
export const BOARD_COLS = 11;

export type Cell = { row: number; col: number };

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
