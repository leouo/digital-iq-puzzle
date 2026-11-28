import { describe, expect, it } from 'vitest';
import { BOARD_COLS, BOARD_ROWS } from './board';
import { EXAMPLE_SOLUTION, parseLayout } from './layout';
import { matchesPiece, PIECE_IDS } from './pieces';
import { allPlacements, solve } from './solver';

const key = (c: { row: number; col: number }) => `${c.row},${c.col}`;

describe('allPlacements', () => {
  it('gera só posições dentro do tabuleiro e com a forma da peça', () => {
    for (const id of PIECE_IDS) {
      const placements = allPlacements(id);
      expect(placements.length).toBeGreaterThan(0);
      for (const cells of placements) {
        expect(matchesPiece(id, cells)).toBe(true);
        for (const c of cells) {
          expect(c.row).toBeGreaterThanOrEqual(0);
          expect(c.row).toBeLessThan(BOARD_ROWS);
          expect(c.col).toBeGreaterThanOrEqual(0);
          expect(c.col).toBeLessThan(BOARD_COLS);
        }
      }
    }
  });

  it('conta as posições do quadrado laranja (1 orientação, 4 × 10)', () => {
    expect(allPlacements('orange')).toHaveLength(4 * 10);
  });
});

describe('solve', () => {
  it('completa o tabuleiro vazio usando cada peça uma vez, sem sobreposição', () => {
    const solution = solve([]);
    expect(solution).not.toBeNull();
    const placements = solution ?? [];
    expect(placements.map((p) => p.piece).sort()).toEqual([...PIECE_IDS].sort());
    const cells = placements.flatMap((p) => p.cells.map(key));
    expect(new Set(cells).size).toBe(BOARD_ROWS * BOARD_COLS);
  });

  it('respeita peças já colocadas', () => {
    const [first, second] = parseLayout(EXAMPLE_SOLUTION);
    if (!first || !second) throw new Error('layout de exemplo incompleto');
    const solution = solve([first, second]) ?? [];
    expect(solution).toHaveLength(10);
    const fixed = new Set([...first.cells, ...second.cells].map(key));
    for (const p of solution) for (const c of p.cells) expect(fixed.has(key(c))).toBe(false);
  });

  it('retorna null quando não há solução', () => {
    // Peça amarela isolando o canto superior esquerdo: sobra um buraco sozinho.
    const yellow = {
      piece: 'yellow' as const,
      cells: [
        { row: 0, col: 1 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
      ],
    };
    expect(solve([yellow])).toBeNull();
  });

  it('retorna null para peças sobrepostas', () => {
    const cells = [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
      { row: 1, col: 1 },
    ];
    expect(
      solve([
        { piece: 'orange', cells },
        { piece: 'lime', cells },
      ]),
    ).toBeNull();
  });
});
