import { describe, expect, it } from 'vitest';
import { BOARD_COLS, BOARD_ROWS } from './board';
import { EXAMPLE_SOLUTION, parseLayout } from './layout';
import { PIECE_IDS } from './pieces';

describe('parseLayout', () => {
  it('a solução de exemplo usa cada peça uma vez e cobre o tabuleiro inteiro', () => {
    const placements = parseLayout(EXAMPLE_SOLUTION);
    expect(placements.map((p) => p.piece).sort()).toEqual([...PIECE_IDS].sort());
    const covered = new Set(placements.flatMap((p) => p.cells.map((c) => `${c.row},${c.col}`)));
    expect(covered.size).toBe(BOARD_ROWS * BOARD_COLS);
  });

  it('aceita buracos vazios', () => {
    const empty = Array.from({ length: BOARD_ROWS }, () => '.'.repeat(BOARD_COLS));
    expect(parseLayout(empty)).toEqual([]);
  });

  it('rejeita dimensões, caracteres e formas inválidas', () => {
    expect(() => parseLayout(EXAMPLE_SOLUTION.slice(1))).toThrow(/linhas/);
    expect(() => parseLayout(EXAMPLE_SOLUTION.map((r) => r.slice(1)))).toThrow(/colunas/);
    expect(() => parseLayout(['Z'.padEnd(BOARD_COLS, '.'), ...EXAMPLE_SOLUTION.slice(1)])).toThrow(
      /desconhecido/,
    );
    const broken = ['B.BBB......', ...Array.from({ length: 4 }, () => '.'.repeat(BOARD_COLS))];
    expect(() => parseLayout(broken)).toThrow(/lime/);
  });
});
