import { useEffect, useRef, useState } from 'preact/hooks';
import { BOARD_COLS, BOARD_ROWS } from '../core/board';
import {
  boardPlacements,
  canPlace,
  type GameState,
  nearestPose,
  ORIENTATIONS,
  type Pose,
  poseCells,
  shapeSize,
} from '../core/game';
import { PIECE_IDS, type PieceId } from '../core/pieces';
import { Board, type DropPreview } from './Board';
import { BOARD_VIEW_W, CELL, PADDING } from './geometry';
import { PieceShape } from './PieceShape';
import { TRAY_HEIGHT_CELLS, TRAY_SLOT_COLS, Tray } from './Tray';

type GameAreaProps = {
  game: GameState;
  selected: PieceId | null;
  shake: PieceId | null;
  onPlace: (piece: PieceId, pose: Pose) => void;
  /** Peça sai do tabuleiro: solta fora dele ou com toque longo. */
  onRemove: (piece: PieceId) => void;
  onTap: (piece: PieceId) => void;
  /** Toque numa peça travada (para feedback). */
  onLockedTap?: (piece: PieceId) => void;
};

/** Distância (px) que o dedo precisa andar para um toque virar arrasto. */
const DRAG_THRESHOLD = 6;
/** No toque, a peça flutua acima do dedo (em células), para o dedo não cobri-la. */
const TOUCH_LIFT = 1;
/** Durante o arrasto, a peça aparece um pouco menor que no tabuleiro, para não esconder os buracos. */
export const DRAG_SCALE = 0.82;
/** Segurar parado (ms) uma peça encaixada a devolve para a coluna de peças. */
export const LONG_PRESS_MS = 450;

type Drag = {
  piece: PieceId;
  orientation: number;
  source: 'board' | 'tray';
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  /** Ponto da peça (em células, a partir do canto superior esquerdo) onde o dedo pegou. */
  grabRow: number;
  grabCol: number;
  active: boolean;
  x: number;
  y: number;
};

/** Medidas do tabuleiro na tela, em px. */
function boardMetrics(svg: SVGSVGElement) {
  const rect = svg.getBoundingClientRect();
  const scale = rect.width / BOARD_VIEW_W;
  return {
    cellPx: CELL * scale,
    originX: rect.left + PADDING * scale,
    originY: rect.top + PADDING * scale,
  };
}

/**
 * Coluna de peças + tabuleiro, com arrastar e soltar.
 * - Arrastar da coluna de peças para o tabuleiro coloca a peça; os buracos de destino acendem.
 * - Arrastar uma peça do tabuleiro a move; soltar fora do tabuleiro a devolve para a coluna.
 * - Soltar numa posição inválida sobre o tabuleiro não muda nada.
 * - Tocar sem arrastar chama `onTap` (girar).
 * - Toque longo numa peça encaixada e parada a devolve para a coluna (nunca durante um arrasto).
 */
export function GameArea({
  game,
  selected,
  shake,
  onPlace,
  onRemove,
  onTap,
  onLockedTap,
}: GameAreaProps) {
  const boardRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** Ponteiro cujo gesto já terminou por toque longo: os eventos seguintes dele são ignorados. */
  const consumed = useRef<number | null>(null);

  const startDrag = (
    piece: PieceId,
    event: PointerEvent,
    source: Drag['source'],
    grab: { row: number; col: number },
    orientation: number,
  ) => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    consumed.current = null;
    setDrag({
      piece,
      orientation,
      source,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      grabRow: grab.row,
      grabCol: grab.col,
      active: false,
      x: event.clientX,
      y: event.clientY,
    });
  };

  const onBoardPiecePointerDown = (piece: PieceId, event: PointerEvent) => {
    if (drag) return;
    if (piece === game.locked) {
      onLockedTap?.(piece);
      return;
    }
    const pose = game.poses[piece];
    const svg = boardRef.current;
    if (!pose || !svg) return;
    const m = boardMetrics(svg);
    startDrag(
      piece,
      event,
      'board',
      {
        row: (event.clientY - m.originY) / m.cellPx - pose.row,
        col: (event.clientX - m.originX) / m.cellPx - pose.col,
      },
      pose.orientation,
    );
  };

  const onTrayPiecePointerDown = (piece: PieceId, event: PointerEvent, svg: SVGSVGElement) => {
    if (drag) return;
    const orientation = game.trayOrientation[piece];
    const { cols } = shapeSize(piece, orientation);
    const rect = svg.getBoundingClientRect();
    const trayCellPx = rect.width / cols;
    startDrag(
      piece,
      event,
      'tray',
      {
        row: (event.clientY - rect.top) / trayCellPx,
        col: (event.clientX - rect.left) / trayCellPx,
      },
      orientation,
    );
  };

  /**
   * Onde a peça arrastada cairia, ou `null` se estiver fora do tabuleiro.
   * Usa o centro da peça desenhada (menor, em volta do dedo): a peça em tamanho real com o mesmo
   * centro é arredondada para a grade.
   */
  const dropTarget = (d: Drag): { pose: Pose; valid: boolean } | null => {
    const svg = boardRef.current;
    if (!svg || !d.active) return null;
    const m = boardMetrics(svg);
    const size = m.cellPx * DRAG_SCALE;
    const liftPx = d.pointerType === 'touch' ? TOUCH_LIFT * m.cellPx : 0;
    const { rows, cols } = shapeSize(d.piece, d.orientation);
    const centerX = d.x + (cols / 2 - d.grabCol) * size;
    const centerY = d.y - liftPx + (rows / 2 - d.grabRow) * size;
    const row = (centerY - m.originY) / m.cellPx - rows / 2;
    const col = (centerX - m.originX) / m.cellPx - cols / 2;
    // Centro da peça fora do tabuleiro (com meia célula de tolerância): não há destino.
    const centerRow = row + rows / 2;
    const centerCol = col + cols / 2;
    if (centerRow < -0.5 || centerRow > BOARD_ROWS + 0.5) return null;
    if (centerCol < -0.5 || centerCol > BOARD_COLS + 0.5) return null;
    // A posição arredondada; se não couber, a vizinha válida mais próxima (até 1 célula),
    // para o encaixe ser tolerante a pequenas imprecisões do dedo.
    const nearest = nearestPose(d.orientation, row, col);
    if (canPlace(game, d.piece, nearest)) return { pose: nearest, valid: true };
    const candidates: Pose[] = [];
    for (const r of [Math.floor(row), Math.ceil(row)]) {
      for (const c of [Math.floor(col), Math.ceil(col)]) {
        candidates.push(nearestPose(d.orientation, r, c));
      }
    }
    const fit = candidates
      .filter((p) => canPlace(game, d.piece, p))
      .sort(
        (a, b) => Math.hypot(a.row - row, a.col - col) - Math.hypot(b.row - row, b.col - col),
      )[0];
    return fit ? { pose: fit, valid: true } : { pose: nearest, valid: false };
  };

  // Toque longo numa peça encaixada e parada: volta para a coluna de peças.
  const longPressArmed = drag !== null && drag.source === 'board' && !drag.active;
  useEffect(() => {
    if (!longPressArmed || !drag) return;
    const { piece, pointerId } = drag;
    const timer = window.setTimeout(() => {
      consumed.current = pointerId;
      setDrag(null);
      onRemove(piece);
    }, LONG_PRESS_MS);
    return () => window.clearTimeout(timer);
  }, [longPressArmed, drag?.pointerId]);

  useEffect(() => {
    if (!drag) return;
    const onMove = (event: PointerEvent) => {
      if (consumed.current === event.pointerId || event.pointerId !== drag.pointerId) return;
      const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      const active = drag.active || moved > DRAG_THRESHOLD;
      setDrag({ ...drag, x: event.clientX, y: event.clientY, active });
    };
    const onUp = (event: PointerEvent) => {
      if (consumed.current === event.pointerId) {
        consumed.current = null;
        return;
      }
      if (event.pointerId !== drag.pointerId) return;
      if (!drag.active) {
        onTap(drag.piece);
      } else {
        const target = dropTarget({ ...drag, x: event.clientX, y: event.clientY });
        if (target?.valid) onPlace(drag.piece, target.pose);
        else if (!target && drag.source === 'board') onRemove(drag.piece);
      }
      setDrag(null);
    };
    const onCancel = (event: PointerEvent) => {
      if (event.pointerId === drag.pointerId) setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  });

  const active = drag?.active ? drag : null;
  const target = active ? dropTarget(active) : null;
  const preview: DropPreview | null = target
    ? { cells: poseCells(active?.piece ?? 'red', target.pose), valid: target.valid }
    : null;
  const trayPieces = PIECE_IDS.filter((id) => !game.poses[id]).map((piece) => ({
    piece,
    orientation: game.trayOrientation[piece],
  }));

  return (
    <div
      class="play"
      style={{ '--tray-height-cells': TRAY_HEIGHT_CELLS, '--tray-slot-cols': TRAY_SLOT_COLS }}
    >
      <Tray
        pieces={trayPieces}
        selected={selected}
        hidden={active?.source === 'tray' ? active.piece : null}
        onPiecePointerDown={onTrayPiecePointerDown}
      />
      <Board
        svgRef={boardRef}
        rows={BOARD_ROWS}
        cols={BOARD_COLS}
        placements={boardPlacements(game)}
        preview={preview}
        selected={selected}
        locked={game.locked}
        hidden={active?.source === 'board' ? active.piece : null}
        pressing={longPressArmed ? (drag?.piece ?? null) : null}
        shake={shake}
        onPiecePointerDown={onBoardPiecePointerDown}
      />
      {active && boardRef.current && <FloatingPiece drag={active} board={boardRef.current} />}
    </div>
  );
}

/**
 * A peça que acompanha o dedo, um pouco menor que no tabuleiro (`DRAG_SCALE`), reduzida em volta
 * do ponto pego: o dedo continua sobre o mesmo ponto da peça. O destino é calculado com o tamanho
 * real, e a prévia nos buracos mostra onde ela vai cair.
 */
function FloatingPiece({ drag, board }: { drag: Drag; board: SVGSVGElement }) {
  const { cellPx } = boardMetrics(board);
  const size = cellPx * DRAG_SCALE;
  const { rows, cols } = shapeSize(drag.piece, drag.orientation);
  const lift = drag.pointerType === 'touch' ? TOUCH_LIFT : 0;
  return (
    <svg
      class="floating-piece"
      data-piece={drag.piece}
      viewBox={`0 0 ${cols * CELL} ${rows * CELL}`}
      style={{
        left: `${drag.x - drag.grabCol * size}px`,
        top: `${drag.y - lift * cellPx - drag.grabRow * size}px`,
        width: `${cols * size}px`,
        height: `${rows * size}px`,
      }}
      aria-hidden="true"
    >
      <PieceShape piece={drag.piece} cells={ORIENTATIONS[drag.piece][drag.orientation] ?? []} />
    </svg>
  );
}
