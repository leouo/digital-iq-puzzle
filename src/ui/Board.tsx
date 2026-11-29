import type { Ref } from 'preact';
import { boardCells, type Cell, centerColumns, columnSection } from '../core/board';
import type { Placement } from '../core/layout';
import type { PieceId } from '../core/pieces';
import { CELL, HOLE_R, PADDING, RIM } from './geometry';
import { holeFill, PieceShape } from './PieceShape';

/** Destaque dos buracos onde a peça arrastada cairia. */
export type DropPreview = { cells: readonly Cell[]; valid: boolean };

type BoardProps = {
  rows: number;
  cols: number;
  placements?: readonly Placement[];
  /** Classe extra (ex.: `board--mini` para a miniatura do histórico). */
  class?: string;
  preview?: DropPreview | null;
  selected?: PieceId | null;
  locked?: PieceId | null;
  /**
   * Peça sendo arrastada: fica invisível no tabuleiro enquanto a cópia acompanha o dedo. Continua
   * na página (não é removida): no iOS, os toques de um dedo seguem indo para o elemento onde
   * começaram, e um elemento removido deixa de repassá-los à página (quebrava o giro de dois dedos).
   */
  hidden?: PieceId | null;
  /** Peça sendo segurada (toque longo em andamento): afunda aos poucos. */
  pressing?: PieceId | null;
  shake?: PieceId | null;
  onPiecePointerDown?: (piece: PieceId, event: PointerEvent) => void;
  svgRef?: Ref<SVGSVGElement>;
};

const cx = (col: number) => PADDING + col * CELL + CELL / 2;
const cy = (row: number) => PADDING + row * CELL + CELL / 2;

function Hole({ row, col }: { row: number; col: number }) {
  const section = columnSection(col);
  const x = cx(col);
  const y = cy(row);
  return (
    <g class={`board__hole board__hole--${section}`}>
      <circle cx={x} cy={y} r={HOLE_R} fill={holeFill(section)} />
      {section === 'side' && (
        <ellipse
          cx={x - 1.3}
          cy={y - 1.6}
          rx={1.5}
          ry={0.8}
          fill="#ffffff"
          opacity={0.14}
          transform={`rotate(-30 ${x - 1.3} ${y - 1.6})`}
        />
      )}
    </g>
  );
}

export function Board({
  rows,
  cols,
  placements = [],
  class: extraClass,
  preview,
  selected,
  locked,
  hidden,
  pressing,
  shake,
  onPiecePointerDown,
  svgRef,
}: BoardProps) {
  const width = cols * CELL + PADDING * 2;
  const height = rows * CELL + PADDING * 2;
  const center = centerColumns();
  return (
    <svg
      ref={svgRef}
      class={extraClass ? `board ${extraClass}` : 'board'}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Tabuleiro ${rows} por ${cols}`}
    >
      <rect
        class="board__surface"
        x={RIM / 2}
        y={RIM / 2}
        width={width - RIM}
        height={height - RIM}
        rx={PADDING + CELL / 2 - RIM / 2}
        stroke-width={RIM}
      />
      <rect
        class="board__center"
        x={PADDING + center.start * CELL}
        y={PADDING}
        width={(center.end - center.start) * CELL}
        height={rows * CELL}
        rx={CELL / 2}
      />
      {boardCells(rows, cols).map(({ row, col }) => (
        <Hole key={`${row}-${col}`} row={row} col={col} />
      ))}
      {preview?.cells.map(({ row, col }) => (
        <circle
          key={`preview-${row},${col}`}
          class={`board__preview ${preview.valid ? 'board__preview--valid' : 'board__preview--invalid'}`}
          cx={cx(col)}
          cy={cy(row)}
          r={HOLE_R}
        />
      ))}
      {placements.map((p) => (
        <PieceShape
          key={p.piece}
          piece={p.piece}
          cells={p.cells}
          x={PADDING}
          y={PADDING}
          selected={p.piece === selected}
          locked={p.piece === locked}
          shake={p.piece === shake}
          hidden={p.piece === hidden}
          pressing={p.piece === pressing}
          onPointerDown={
            onPiecePointerDown ? (event) => onPiecePointerDown(p.piece, event) : undefined
          }
        />
      ))}
    </svg>
  );
}
