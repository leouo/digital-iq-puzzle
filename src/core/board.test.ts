import { describe, expect, it } from 'vitest';
import { boardCells, columnSection } from './board';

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

describe('columnSection', () => {
  it('divide o tabuleiro em 3 colunas laterais, 5 centrais e 3 laterais', () => {
    const sections = Array.from({ length: 11 }, (_, col) => columnSection(col));
    expect(sections).toEqual([
      ...Array(3).fill('side'),
      ...Array(5).fill('center'),
      ...Array(3).fill('side'),
    ]);
  });

  it('rejeita colunas fora do tabuleiro', () => {
    expect(() => columnSection(-1)).toThrow(RangeError);
    expect(() => columnSection(11)).toThrow(RangeError);
  });
});
