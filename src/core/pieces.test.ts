import { describe, expect, it } from 'vitest';
import { BOARD_COLS, BOARD_ROWS } from './board';
import { matchesPiece, orientations, PIECE_IDS, PIECES, shapeFromArt } from './pieces';

describe('PIECES', () => {
  it('tem 12 peças que somam exatamente a área do tabuleiro', () => {
    expect(PIECE_IDS).toHaveLength(12);
    const total = PIECE_IDS.reduce((sum, id) => sum + PIECES[id].length, 0);
    expect(total).toBe(BOARD_ROWS * BOARD_COLS);
  });

  it('não tem duas peças com a mesma forma', () => {
    for (const a of PIECE_IDS) {
      for (const b of PIECE_IDS) {
        if (a !== b) expect(matchesPiece(a, PIECES[b])).toBe(false);
      }
    }
  });
});

describe('orientations', () => {
  it.each([
    ['orange', 1],
    ['cream', 1],
    ['lime', 2],
    ['red', 4],
    ['gray', 4],
    ['yellow', 4],
    ['navy', 4],
    ['pink', 8],
    ['magenta', 8],
    ['sky', 8],
    ['green', 8],
    ['purple', 8],
  ] as const)('%s tem %i orientações distintas', (id, count) => {
    expect(orientations(PIECES[id])).toHaveLength(count);
  });
});

describe('shapeFromArt', () => {
  it('normaliza e rejeita desenhos inválidos', () => {
    expect(shapeFromArt(['..#'])).toEqual([{ row: 0, col: 0 }]);
    expect(() => shapeFromArt(['#x'])).toThrow();
    expect(() => shapeFromArt(['...'])).toThrow();
  });
});
