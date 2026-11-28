import { BOARD_COLS, BOARD_ROWS, type Cell } from './board';
import { PIECE_CHARS, type Placement } from './layout';
import {
  normalize,
  orientations,
  PIECE_IDS,
  PIECES,
  type PieceId,
  type Shape,
  shapeKey,
} from './pieces';

/**
 * Estado de uma partida e as ações do jogador (colocar, mover, devolver, girar, espelhar).
 * Funções puras: cada ação recebe o estado e devolve um estado novo (ou o mesmo, se a ação
 * não for possível).
 */

/** Posição de uma peça no tabuleiro: orientação + linha/coluna do canto superior esquerdo. */
export type Pose = { orientation: number; row: number; col: number };

export type GameState = {
  /** Peças no tabuleiro. Peças ausentes estão fora dele (na coluna de peças). */
  poses: Partial<Record<PieceId, Pose>>;
  /** Orientação de cada peça enquanto está fora do tabuleiro. */
  trayOrientation: Record<PieceId, number>;
  /** Peça inicial do desafio, que não pode ser movida, girada nem espelhada. */
  locked: PieceId | null;
  /** Movimentos feitos: soltar uma peça numa posição nova, girar ou espelhar no tabuleiro. */
  moves: number;
  /** Momento (ms) do primeiro movimento; o tempo da partida conta a partir daqui. */
  startedAt: number | null;
  /** Momento (ms) em que o tabuleiro ficou completo. */
  completedAt: number | null;
};

// ───────────── Orientações ─────────────

/** Orientações distintas de cada peça. A de índice 0 é a orientação de referência. */
export const ORIENTATIONS: Record<PieceId, Shape[]> = Object.fromEntries(
  PIECE_IDS.map((id) => [id, orientations(PIECES[id])]),
) as Record<PieceId, Shape[]>;

function transformIndex(id: PieceId, o: number, fn: (c: Cell) => Cell): number {
  const shape = ORIENTATIONS[id][o] ?? PIECES[id];
  const key = shapeKey(normalize(shape.map(fn)));
  const index = ORIENTATIONS[id].findIndex((s) => shapeKey(s) === key);
  return index < 0 ? o : index;
}

/** Orientação resultante de girar 90° no sentido horário. */
export function rotatedOrientation(id: PieceId, o: number): number {
  return transformIndex(id, o, (c) => ({ row: c.col, col: -c.row }));
}

/** Orientação resultante de espelhar na horizontal. */
export function flippedOrientation(id: PieceId, o: number): number {
  return transformIndex(id, o, (c) => ({ row: c.row, col: -c.col }));
}

/** Altura e largura (em células) de uma orientação. */
export function shapeSize(id: PieceId, o: number): { rows: number; cols: number } {
  const shape = ORIENTATIONS[id][o] ?? PIECES[id];
  return {
    rows: Math.max(...shape.map((c) => c.row)) + 1,
    cols: Math.max(...shape.map((c) => c.col)) + 1,
  };
}

/**
 * Orientação inicial fora do tabuleiro: a mais estreita (peça em pé), para ocupar pouca largura
 * na coluna de peças à esquerda do tabuleiro.
 */
export function trayDefaultOrientation(id: PieceId): number {
  let best = 0;
  ORIENTATIONS[id].forEach((_, o) => {
    if (shapeSize(id, o).cols < shapeSize(id, best).cols) best = o;
  });
  return best;
}

// ───────────── Posições ─────────────

/** Células ocupadas por uma peça numa pose. */
export function poseCells(id: PieceId, pose: Pose): Cell[] {
  const shape = ORIENTATIONS[id][pose.orientation] ?? PIECES[id];
  return shape.map((c) => ({ row: c.row + pose.row, col: c.col + pose.col }));
}

/** Pose equivalente a uma peça posicionada por células (ex.: a peça do botão aleatório). */
export function poseFromPlacement(placement: Placement): Pose {
  const row = Math.min(...placement.cells.map((c) => c.row));
  const col = Math.min(...placement.cells.map((c) => c.col));
  const key = shapeKey(placement.cells);
  const orientation = ORIENTATIONS[placement.piece].findIndex((s) => shapeKey(s) === key);
  if (orientation < 0) throw new Error(`Células não formam a peça "${placement.piece}"`);
  return { orientation, row, col };
}

/** Pose mais próxima de uma posição contínua (em células), usada ao soltar uma peça arrastada. */
export function nearestPose(orientation: number, row: number, col: number): Pose {
  // `+ 0` normaliza -0 (ex.: Math.round(-0.1)) para 0.
  return { orientation, row: Math.round(row) + 0, col: Math.round(col) + 0 };
}

const key = (c: Cell) => `${c.row},${c.col}`;

/** A peça cabe nessa pose? (dentro do tabuleiro e sem sobrepor outras peças, exceto ela mesma) */
export function canPlace(state: GameState, id: PieceId, pose: Pose): boolean {
  const occupied = new Set<string>();
  for (const other of PIECE_IDS) {
    const p = state.poses[other];
    if (other !== id && p) for (const c of poseCells(other, p)) occupied.add(key(c));
  }
  return poseCells(id, pose).every(
    (c) =>
      c.row >= 0 && c.row < BOARD_ROWS && c.col >= 0 && c.col < BOARD_COLS && !occupied.has(key(c)),
  );
}

// ───────────── Partida ─────────────

/** Nova partida: tudo fora do tabuleiro, ou com a peça inicial já colocada e travada. */
export function newGame(start?: Placement): GameState {
  const trayOrientation = Object.fromEntries(
    PIECE_IDS.map((id) => [id, trayDefaultOrientation(id)]),
  ) as Record<PieceId, number>;
  const poses: GameState['poses'] = {};
  if (start) poses[start.piece] = poseFromPlacement(start);
  return {
    poses,
    trayOrientation,
    locked: start?.piece ?? null,
    moves: 0,
    startedAt: null,
    completedAt: null,
  };
}

export function isComplete(state: GameState): boolean {
  return PIECE_IDS.every((id) => state.poses[id] !== undefined);
}

/** Registra um movimento: conta, inicia o relógio e marca a conclusão. */
function withMove(state: GameState, poses: GameState['poses'], now: number): GameState {
  const next: GameState = {
    ...state,
    poses,
    moves: state.moves + 1,
    startedAt: state.startedAt ?? now,
  };
  return { ...next, completedAt: isComplete(next) ? now : null };
}

/** Coloca (ou move) uma peça no tabuleiro. Sem efeito se não couber ou se for a peça travada. */
export function placePiece(state: GameState, id: PieceId, pose: Pose, now: number): GameState {
  if (state.locked === id || state.completedAt !== null) return state;
  const current = state.poses[id];
  if (
    current &&
    current.row === pose.row &&
    current.col === pose.col &&
    current.orientation === pose.orientation
  ) {
    return state;
  }
  if (!canPlace(state, id, pose)) return state;
  return withMove(state, { ...state.poses, [id]: pose }, now);
}

/** Tira uma peça do tabuleiro (volta para a coluna de peças), mantendo a orientação. Não conta movimento. */
export function removePiece(state: GameState, id: PieceId): GameState {
  const pose = state.poses[id];
  if (!pose || state.locked === id || state.completedAt !== null) return state;
  const poses = { ...state.poses };
  delete poses[id];
  return {
    ...state,
    poses,
    trayOrientation: { ...state.trayOrientation, [id]: pose.orientation },
  };
}

/**
 * Aplica uma nova orientação. Fora do tabuleiro, sempre funciona. No tabuleiro, mantém o centro da peça
 * no mesmo lugar e, se não couber, tenta posições vizinhas; sem espaço, não faz nada.
 */
function reorient(
  state: GameState,
  id: PieceId,
  next: (o: number) => number,
  now: number,
): GameState {
  if (state.locked === id || state.completedAt !== null) return state;
  const pose = state.poses[id];
  if (!pose) {
    const orientation = next(state.trayOrientation[id]);
    return { ...state, trayOrientation: { ...state.trayOrientation, [id]: orientation } };
  }
  const orientation = next(pose.orientation);
  if (orientation === pose.orientation) return state;
  const before = shapeSize(id, pose.orientation);
  const after = shapeSize(id, orientation);
  const row = Math.round(pose.row + (before.rows - after.rows) / 2);
  const col = Math.round(pose.col + (before.cols - after.cols) / 2);
  const candidates: Pose[] = [];
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      candidates.push({ orientation, row: row + dr, col: col + dc });
    }
  }
  candidates.sort(
    (a, b) =>
      Math.abs(a.row - row) +
      Math.abs(a.col - col) -
      (Math.abs(b.row - row) + Math.abs(b.col - col)),
  );
  const fit = candidates.find((p) => canPlace(state, id, p));
  return fit ? withMove(state, { ...state.poses, [id]: fit }, now) : state;
}

export function rotatePiece(state: GameState, id: PieceId, now: number): GameState {
  return reorient(state, id, (o) => rotatedOrientation(id, o), now);
}

export function flipPiece(state: GameState, id: PieceId, now: number): GameState {
  return reorient(state, id, (o) => flippedOrientation(id, o), now);
}

// ───────────── Conversões ─────────────

/** Peças no tabuleiro como `Placement` (para renderizar). */
export function boardPlacements(state: GameState): Placement[] {
  return PIECE_IDS.flatMap((id) => {
    const pose = state.poses[id];
    return pose ? [{ piece: id, cells: poseCells(id, pose) }] : [];
  });
}

/** Tabuleiro como layout em texto (formato de `core/layout.ts`), usado no histórico. */
export function toLayout(state: GameState): string[] {
  const charOf = Object.fromEntries(Object.entries(PIECE_CHARS).map(([ch, id]) => [id, ch]));
  const grid = Array.from({ length: BOARD_ROWS }, () => Array<string>(BOARD_COLS).fill('.'));
  for (const { piece, cells } of boardPlacements(state)) {
    for (const c of cells) {
      const row = grid[c.row];
      if (row) row[c.col] = charOf[piece] ?? '?';
    }
  }
  return grid.map((row) => row.join(''));
}
