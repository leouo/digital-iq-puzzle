import { useId } from 'preact/hooks';
import { boardCells, centerColumns, columnSection } from '../core/board';
import type { Placement } from '../core/layout';
import { PIECE_IDS } from '../core/pieces';
import { mix, PIECE_COLORS, PIECE_NAMES } from './palette';

type BoardProps = {
  rows: number;
  cols: number;
  placements?: readonly Placement[];
  /** Classe extra (ex.: `board--mini` para a miniatura do histórico). */
  class?: string;
};

/*
 * Geometria (unidades do viewBox). Regras de alinhamento:
 * - O passo entre furos é uniforme em todo o tabuleiro (as peças atravessam as seções).
 * - A borda do painel central passa exatamente no meio do vão entre furos, então a folga
 *   entre a borda e os furos é igual nos quatro lados: (CELL - 2 * HOLE_R) / 2.
 * - Os cantos arredondados são concêntricos aos furos dos cantos: raio = distância do
 *   centro do furo do canto até a borda.
 */
const CELL = 10;
const HOLE_R = 3.9;
const BALL_R = 4.75;
const LINK_WIDTH = 2.6;
/** Margem entre a grade de células e a borda externa do tabuleiro. */
const PADDING = 3;
/** Espessura da borda externa, desenhada inteira dentro do viewBox. */
const RIM = 0.6;

const cx = (col: number) => PADDING + col * CELL + CELL / 2;
const cy = (row: number) => PADDING + row * CELL + CELL / 2;

/** Gradientes compartilhados: buracos (laterais brilhantes, centrais foscos) e uma bola por cor. */
function Defs({ ids }: { ids: string }) {
  return (
    <defs>
      <radialGradient id={`${ids}hole-side`} cx="58%" cy="66%" r="62%">
        <stop offset="0%" stop-color="#3a3a40" />
        <stop offset="55%" stop-color="#25252a" />
        <stop offset="100%" stop-color="#0e0e10" />
      </radialGradient>
      <radialGradient id={`${ids}hole-center`} cx="55%" cy="62%" r="65%">
        <stop offset="0%" stop-color="#2c2c30" />
        <stop offset="70%" stop-color="#202023" />
        <stop offset="100%" stop-color="#121214" />
      </radialGradient>
      {PIECE_IDS.map((id) => {
        const base = PIECE_COLORS[id];
        return (
          <radialGradient key={id} id={`${ids}ball-${id}`} cx="36%" cy="32%" r="72%">
            <stop offset="0%" stop-color={mix(base, '#ffffff', 0.7)} />
            <stop offset="22%" stop-color={mix(base, '#ffffff', 0.18)} />
            <stop offset="62%" stop-color={base} />
            <stop offset="100%" stop-color={mix(base, '#000000', 0.45)} />
          </radialGradient>
        );
      })}
    </defs>
  );
}

function Hole({ row, col, ids }: { row: number; col: number; ids: string }) {
  const section = columnSection(col);
  const x = cx(col);
  const y = cy(row);
  return (
    <g class={`board__hole board__hole--${section}`}>
      <circle cx={x} cy={y} r={HOLE_R} fill={`url(#${ids}hole-${section})`} />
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

function Piece({ placement, ids }: { placement: Placement; ids: string }) {
  const { piece, cells } = placement;
  const occupied = new Set(cells.map((c) => `${c.row},${c.col}`));
  const linkColor = mix(PIECE_COLORS[piece], '#000000', 0.15);
  const links = cells.flatMap(({ row, col }) =>
    [
      [row, col + 1],
      [row + 1, col],
    ]
      .filter(([r, c]) => occupied.has(`${r},${c}`))
      .map(([r = 0, c = 0]) => (
        <line
          key={`${row},${col}-${r},${c}`}
          x1={cx(col)}
          y1={cy(row)}
          x2={cx(c)}
          y2={cy(r)}
          stroke={linkColor}
          stroke-width={LINK_WIDTH}
        />
      )),
  );
  return (
    <g class="piece" data-piece={piece}>
      <title>{`Peça ${PIECE_NAMES[piece]}`}</title>
      {links}
      {cells.map(({ row, col }) => (
        <circle
          key={`${row},${col}`}
          cx={cx(col)}
          cy={cy(row)}
          r={BALL_R}
          fill={`url(#${ids}ball-${piece})`}
        />
      ))}
    </g>
  );
}

export function Board({ rows, cols, placements = [], class: extraClass }: BoardProps) {
  // Prefixo único dos ids de gradiente: permite vários tabuleiros na mesma página.
  const ids = `b${useId()}-`;
  const width = cols * CELL + PADDING * 2;
  const height = rows * CELL + PADDING * 2;
  const center = centerColumns();
  return (
    <svg
      class={extraClass ? `board ${extraClass}` : 'board'}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Tabuleiro ${rows} por ${cols}`}
    >
      <Defs ids={ids} />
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
        <Hole key={`${row}-${col}`} row={row} col={col} ids={ids} />
      ))}
      {placements.map((p) => (
        <Piece key={p.piece} placement={p} ids={ids} />
      ))}
    </svg>
  );
}
