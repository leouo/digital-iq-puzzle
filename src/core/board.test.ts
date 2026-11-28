import { describe, expect, it } from 'vitest';
import { boardCells } from './board';

describe('boardCells', () => {
  it('gera rows * cols células em ordem de linha', () => {
    const cells = boardCells(2, 3);
    expect(cells).toHaveLength(6);
    expect(cells[0]).toEqual({ row: 0, col: 0 });
    expect(cells[3]).toEqual({ row: 1, col: 0 });
  });

  it('rejeita dimensões inválidas', () => {
    expect(() => boardCells(0, 3)).toThrow(RangeError);
    expect(() => boardCells(2, 1.5)).toThrow(RangeError);
  });
});
