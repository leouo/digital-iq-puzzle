import type { Cell } from './board';

/**
 * Peças do jogo: 12 poliominós (1 de 3 células, 3 de 4 e 8 de 5), somando 55 células,
 * exatamente a área do tabuleiro 5 × 11.
 *
 * Os ids correspondem às cores das peças físicas. A cor em si é responsabilidade da UI.
 */
export const PIECE_IDS = [
  'pink',
  'lime',
  'magenta',
  'red',
  'navy',
  'cream',
  'sky',
  'green',
  'gray',
  'yellow',
  'purple',
  'orange',
] as const;

export type PieceId = (typeof PIECE_IDS)[number];

export type Shape = readonly Cell[];

/** Desenho de cada peça em uma orientação de referência (`#` = célula ocupada). */
const PIECE_ART: Record<PieceId, readonly string[]> = {
  pink: ['###', '#..'],
  lime: ['####'],
  magenta: ['##.', '###'],
  red: ['##', '.#', '##'],
  navy: ['.##', '##.', '#..'],
  cream: ['.#.', '###', '.#.'],
  sky: ['###.', '..##'],
  green: ['.#..', '####'],
  gray: ['..#', '..#', '###'],
  yellow: ['.#', '##'],
  purple: ['#...', '####'],
  orange: ['##', '##'],
};

/** Converte um desenho ASCII em lista de células. */
export function shapeFromArt(art: readonly string[]): Shape {
  const cells: Cell[] = [];
  art.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      if (ch === '#') cells.push({ row, col });
      else if (ch !== '.') throw new Error(`Caractere inválido no desenho: "${ch}"`);
    });
  });
  if (cells.length === 0) throw new Error('Desenho de peça vazio');
  return normalize(cells);
}

export const PIECES: Record<PieceId, Shape> = Object.fromEntries(
  PIECE_IDS.map((id) => [id, shapeFromArt(PIECE_ART[id])]),
) as Record<PieceId, Shape>;

/** Translada para que a menor linha e a menor coluna sejam 0, e ordena as células. */
export function normalize(cells: readonly Cell[]): Shape {
  const minRow = Math.min(...cells.map((c) => c.row));
  const minCol = Math.min(...cells.map((c) => c.col));
  return cells
    .map((c) => ({ row: c.row - minRow, col: c.col - minCol }))
    .sort((a, b) => a.row - b.row || a.col - b.col);
}

/** Chave canônica de uma forma normalizada, útil para comparar formas. */
export function shapeKey(shape: Shape): string {
  return normalize(shape)
    .map((c) => `${c.row},${c.col}`)
    .join(';');
}

/** Todas as orientações distintas (4 rotações × espelhamento) de uma forma. */
export function orientations(shape: Shape): Shape[] {
  const result = new Map<string, Shape>();
  let current: Cell[] = [...shape];
  for (let flip = 0; flip < 2; flip++) {
    for (let rot = 0; rot < 4; rot++) {
      const normalized = normalize(current);
      result.set(shapeKey(normalized), normalized);
      current = current.map((c) => ({ row: c.col, col: -c.row }));
    }
    current = current.map((c) => ({ row: c.row, col: -c.col }));
  }
  return [...result.values()];
}

/** Indica se `cells` tem a forma da peça `id`, em qualquer orientação. */
export function matchesPiece(id: PieceId, cells: readonly Cell[]): boolean {
  const key = shapeKey(cells);
  return orientations(PIECES[id]).some((o) => shapeKey(o) === key);
}
