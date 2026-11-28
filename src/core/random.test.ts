import { describe, expect, it } from 'vitest';
import { matchesPiece, PIECE_IDS } from './pieces';
import { randomStart, seededRng, shuffle } from './random';
import { solve } from './solver';

describe('seededRng', () => {
  it('é determinístico e fica em [0, 1)', () => {
    const a = seededRng(42);
    const b = seededRng(42);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('shuffle', () => {
  it('mantém os mesmos elementos sem alterar o original', () => {
    const items = [1, 2, 3, 4, 5];
    const shuffled = shuffle(items, seededRng(1));
    expect([...shuffled].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('randomStart', () => {
  it.each(PIECE_IDS)('coloca a peça %s numa posição que tem solução', (piece) => {
    const placement = randomStart(piece, seededRng(7));
    expect(placement.piece).toBe(piece);
    expect(matchesPiece(piece, placement.cells)).toBe(true);
    expect(solve([placement])).not.toBeNull();
  });

  it('com "random", varia a peça escolhida', () => {
    const rng = seededRng(3);
    const pieces = new Set(Array.from({ length: 30 }, () => randomStart('random', rng).piece));
    expect(pieces.size).toBeGreaterThan(3);
  });
});
