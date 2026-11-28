import { boardCells } from '../core/board';

type BoardProps = { rows: number; cols: number };

const CELL = 10;
const GAP = 1;

export function Board({ rows, cols }: BoardProps) {
  const width = cols * CELL;
  const height = rows * CELL;
  return (
    <svg
      class="board"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Tabuleiro ${rows} por ${cols}`}
    >
      {boardCells(rows, cols).map(({ row, col }) => (
        <circle
          key={`${row}-${col}`}
          cx={col * CELL + CELL / 2}
          cy={row * CELL + CELL / 2}
          r={CELL / 2 - GAP}
          class="board__hole"
        />
      ))}
    </svg>
  );
}
