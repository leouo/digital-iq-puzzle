import { BOARD_COLS, BOARD_ROWS, type Cell } from './board';
import type { Placement } from './layout';
import { orientations, PIECE_IDS, PIECES, type PieceId } from './pieces';

/**
 * Solver de encaixe exato: preenche os buracos vazios com as peças restantes.
 *
 * Estratégia:
 * - Sempre preenche o primeiro buraco vazio (ordem de leitura), tentando só as posições de
 *   peça cuja célula "âncora" (primeira em ordem de leitura) cai nele.
 * - Depois de cada encaixe, descarta o ramo se alguma região vazia conectada tiver um tamanho
 *   que não pode ser formado somando tamanhos das peças restantes (ex.: regiões de 1, 2 ou 6).
 */

const CELLS = BOARD_ROWS * BOARD_COLS;
const index = (c: Cell) => c.row * BOARD_COLS + c.col;
const cellOf = (i: number): Cell => ({ row: Math.floor(i / BOARD_COLS), col: i % BOARD_COLS });

/** Vizinhos ortogonais de cada célula, pré-calculados. */
const NEIGHBORS: number[][] = Array.from({ length: CELLS }, (_, i) => {
  const row = Math.floor(i / BOARD_COLS);
  const col = i % BOARD_COLS;
  const n: number[] = [];
  if (row > 0) n.push(i - BOARD_COLS);
  if (row < BOARD_ROWS - 1) n.push(i + BOARD_COLS);
  if (col > 0) n.push(i - 1);
  if (col < BOARD_COLS - 1) n.push(i + 1);
  return n;
});

/** Todas as posições possíveis de uma peça no tabuleiro (orientações × translações). */
export function allPlacements(piece: PieceId): Cell[][] {
  const result: Cell[][] = [];
  for (const shape of orientations(PIECES[piece])) {
    const height = Math.max(...shape.map((c) => c.row)) + 1;
    const width = Math.max(...shape.map((c) => c.col)) + 1;
    for (let row = 0; row + height <= BOARD_ROWS; row++) {
      for (let col = 0; col + width <= BOARD_COLS; col++) {
        result.push(shape.map((c) => ({ row: c.row + row, col: c.col + col })));
      }
    }
  }
  return result;
}

/** Posições de cada peça agrupadas pela célula âncora, como listas de índices. */
const BY_ANCHOR: number[][][][] = PIECE_IDS.map((piece) => {
  const byAnchor: number[][][] = Array.from({ length: CELLS }, () => []);
  for (const cells of allPlacements(piece)) {
    const indices = cells.map(index).sort((a, b) => a - b);
    byAnchor[indices[0] ?? 0]?.push(indices);
  }
  return byAnchor;
});

const SIZES = PIECE_IDS.map((id) => PIECES[id].length);

/** Tamanhos de região que podem ser formados somando peças do conjunto `mask`. */
function reachableSizes(mask: number): boolean[] {
  const reachable = new Array<boolean>(CELLS + 1).fill(false);
  reachable[0] = true;
  SIZES.forEach((size, p) => {
    if (!(mask & (1 << p))) return;
    for (let s = CELLS; s >= size; s--) if (reachable[s - size]) reachable[s] = true;
  });
  return reachable;
}

/** Cache por conjunto de peças restantes (máscara de bits, 2^12 combinações). */
const REACHABLE_CACHE = new Map<number, boolean[]>();
function reachableFor(mask: number): boolean[] {
  let r = REACHABLE_CACHE.get(mask);
  if (!r) {
    r = reachableSizes(mask);
    REACHABLE_CACHE.set(mask, r);
  }
  return r;
}

export type SolveOptions = {
  /**
   * Limite de nós da busca. Provar que uma posição NÃO tem solução pode exigir uma busca muito
   * longa; com limite, a busca desiste e retorna `null` (sem solução encontrada a tempo).
   */
  maxNodes?: number;
};

/**
 * Procura uma forma de completar o tabuleiro a partir das peças já colocadas.
 * @returns as posições das peças que faltam, ou `null` se não houver solução
 *   (ou se o limite `maxNodes` for atingido antes de encontrar uma).
 */
export function solve(fixed: readonly Placement[], options: SolveOptions = {}): Placement[] | null {
  const maxNodes = options.maxNodes ?? Number.POSITIVE_INFINITY;
  let nodes = 0;
  const filled = new Uint8Array(CELLS);
  let remainingMask = (1 << PIECE_IDS.length) - 1;
  for (const { piece, cells } of fixed) {
    remainingMask &= ~(1 << PIECE_IDS.indexOf(piece));
    for (const c of cells) {
      const i = index(c);
      if (filled[i]) return null; // peças sobrepostas
      filled[i] = 1;
    }
  }

  const seen = new Uint32Array(CELLS);
  const stack = new Int32Array(CELLS);
  let stamp = 0;

  /** Toda região vazia tem tamanho formável pelas peças restantes? */
  const regionsOk = (mask: number): boolean => {
    const reachable = reachableFor(mask);
    stamp++;
    for (let start = 0; start < CELLS; start++) {
      if (filled[start] || seen[start] === stamp) continue;
      let size = 0;
      let top = 0;
      stack[top++] = start;
      seen[start] = stamp;
      while (top > 0) {
        const i = stack[--top] ?? 0;
        size++;
        for (const n of NEIGHBORS[i] ?? []) {
          if (!filled[n] && seen[n] !== stamp) {
            seen[n] = stamp;
            stack[top++] = n;
          }
        }
      }
      if (!reachable[size]) return false;
    }
    return true;
  };

  if (!regionsOk(remainingMask)) return null;

  const chosen: number[][] = [];
  const chosenPiece: number[] = [];

  const search = (from: number, mask: number): boolean => {
    if (++nodes > maxNodes) return false;
    let empty = from;
    while (empty < CELLS && filled[empty]) empty++;
    if (empty === CELLS) return true;

    for (let p = 0; p < PIECE_IDS.length; p++) {
      if (!(mask & (1 << p))) continue;
      for (const indices of BY_ANCHOR[p]?.[empty] ?? []) {
        let fits = true;
        for (const i of indices) {
          if (filled[i]) {
            fits = false;
            break;
          }
        }
        if (!fits) continue;

        for (const i of indices) filled[i] = 1;
        const next = mask & ~(1 << p);
        if ((next === 0 || regionsOk(next)) && search(empty + 1, next)) {
          chosen.push(indices);
          chosenPiece.push(p);
          return true;
        }
        for (const i of indices) filled[i] = 0;
      }
    }
    return false;
  };

  if (!search(0, remainingMask)) return null;
  return chosen.map((indices, k) => ({
    piece: PIECE_IDS[chosenPiece[k] ?? 0] ?? 'red',
    cells: indices.map(cellOf),
  }));
}
