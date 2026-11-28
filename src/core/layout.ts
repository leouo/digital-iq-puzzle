import { BOARD_COLS, BOARD_ROWS, type Cell } from './board';
import { matchesPiece, PIECE_IDS, type PieceId } from './pieces';

/** Peça colocada no tabuleiro, com as células absolutas que ocupa. */
export type Placement = { piece: PieceId; cells: Cell[] };

/** Letra usada para cada peça nos layouts em texto (`.` = buraco vazio). */
export const PIECE_CHARS: Record<string, PieceId> = {
  A: 'pink',
  B: 'lime',
  C: 'magenta',
  D: 'red',
  E: 'navy',
  F: 'cream',
  G: 'sky',
  H: 'green',
  I: 'gray',
  J: 'yellow',
  K: 'purple',
  L: 'orange',
};

/**
 * Converte um layout em texto (uma string por linha do tabuleiro) em peças posicionadas.
 * Valida dimensões, caracteres, peças repetidas e se cada peça tem a forma correta.
 */
export function parseLayout(rows: readonly string[]): Placement[] {
  if (rows.length !== BOARD_ROWS) {
    throw new Error(`Layout deve ter ${BOARD_ROWS} linhas, tem ${rows.length}`);
  }
  const byPiece = new Map<PieceId, Cell[]>();
  rows.forEach((line, row) => {
    if (line.length !== BOARD_COLS) {
      throw new Error(`Linha ${row} deve ter ${BOARD_COLS} colunas, tem ${line.length}`);
    }
    [...line].forEach((ch, col) => {
      if (ch === '.') return;
      const piece = PIECE_CHARS[ch];
      if (!piece) throw new Error(`Caractere desconhecido "${ch}" em (${row}, ${col})`);
      const cells = byPiece.get(piece) ?? [];
      cells.push({ row, col });
      byPiece.set(piece, cells);
    });
  });

  const placements: Placement[] = [];
  for (const piece of PIECE_IDS) {
    const cells = byPiece.get(piece);
    if (!cells) continue;
    if (!matchesPiece(piece, cells)) {
      throw new Error(`As células da peça "${piece}" não formam a peça correta`);
    }
    placements.push({ piece, cells });
  }
  return placements;
}

/** Uma solução completa do tabuleiro, igual à disposição da foto de referência. */
export const EXAMPLE_SOLUTION: readonly string[] = [
  'AAABBBBCCDD',
  'AEEFGGGCCCD',
  'EEFFFHGGIDD',
  'EJKFHHHHILL',
  'JJKKKKIIILL',
];
