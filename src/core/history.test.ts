import { describe, expect, it } from 'vitest';
import { formatDuration, isHistoryEntry } from './history';

describe('formatDuration', () => {
  it.each([
    [0, '0:00'],
    [999, '0:00'],
    [65_000, '1:05'],
    [3_600_000, '1:00:00'],
    [3_725_000, '1:02:05'],
    [-5, '0:00'],
  ])('%i ms → %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });
});

describe('isHistoryEntry', () => {
  const valid = {
    id: 'a',
    completedAt: '2026-11-28T12:00:00.000Z',
    durationMs: 1000,
    moves: 12,
    layout: ['AAABBBBCCDD'],
  };

  it('aceita um registro válido', () => {
    expect(isHistoryEntry(valid)).toBe(true);
  });

  it.each([
    null,
    'texto',
    { ...valid, id: 1 },
    { ...valid, completedAt: 'ontem' },
    { ...valid, durationMs: -1 },
    { ...valid, moves: '3' },
    { ...valid, layout: [1] },
  ])('rejeita dados inválidos (%#)', (value) => {
    expect(isHistoryEntry(value)).toBe(false);
  });
});
