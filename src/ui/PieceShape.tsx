import type { Cell } from '../core/board';
import { PIECE_IDS, type PieceId } from '../core/pieces';
import { BALL_R, CELL, LINK_WIDTH } from './geometry';
import { mix, PIECE_COLORS, PIECE_NAMES } from './palette';

/** Prefixo dos ids de gradiente definidos uma única vez em `<SharedDefs />`. */
const GRADIENT = 'iqp-';

/**
 * Gradientes usados por todos os SVGs da página (tabuleiro, coluna de peças, peça arrastada, histórico).
 * Renderizado uma vez, fora do `<main>`, num SVG de tamanho zero — não com `display: none`,
 * que impediria o navegador de usar os gradientes.
 */
export function SharedDefs() {
  return (
    <svg class="shared-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${GRADIENT}hole-side`} cx="58%" cy="66%" r="62%">
          <stop offset="0%" stop-color="#3a3a40" />
          <stop offset="55%" stop-color="#25252a" />
          <stop offset="100%" stop-color="#0e0e10" />
        </radialGradient>
        <radialGradient id={`${GRADIENT}hole-center`} cx="55%" cy="62%" r="65%">
          <stop offset="0%" stop-color="#2c2c30" />
          <stop offset="70%" stop-color="#202023" />
          <stop offset="100%" stop-color="#121214" />
        </radialGradient>
        {PIECE_IDS.map((id) => (
          <BallGradient key={id} id={`${GRADIENT}ball-${id}`} piece={id} />
        ))}
      </defs>
    </svg>
  );
}

/** Gradiente de uma bola: brilho no canto superior esquerdo, cor base e sombra. */
function BallGradient({ id, piece }: { id: string; piece: PieceId }) {
  const base = PIECE_COLORS[piece];
  return (
    <radialGradient id={id} cx="36%" cy="32%" r="72%">
      <stop offset="0%" stop-color={mix(base, '#ffffff', 0.7)} />
      <stop offset="22%" stop-color={mix(base, '#ffffff', 0.18)} />
      <stop offset="62%" stop-color={base} />
      <stop offset="100%" stop-color={mix(base, '#000000', 0.45)} />
    </radialGradient>
  );
}

export const holeFill = (section: 'side' | 'center') => `url(#${GRADIENT}hole-${section})`;

type PieceShapeProps = {
  piece: PieceId;
  cells: readonly Cell[];
  /** Origem (em unidades do viewBox) da célula (0, 0). */
  x?: number;
  y?: number;
  selected?: boolean;
  locked?: boolean;
  /** Animação curta de "não dá" (ex.: giro sem espaço). */
  shake?: boolean;
  /** Toque longo em andamento: a peça afunda aos poucos até sair do tabuleiro. */
  pressing?: boolean;
  /** Invisível (ex.: sendo arrastada), mas continua na página. */
  hidden?: boolean;
  /** Retângulo invisível cobrindo a peça inteira, para facilitar o toque (coluna de peças). */
  hitArea?: { width: number; height: number };
  onPointerDown?: (event: PointerEvent) => void;
};

/** Uma peça: bolas da cor da peça ligadas por conectores entre vizinhas. */
export function PieceShape({
  piece,
  cells,
  x = 0,
  y = 0,
  selected = false,
  locked = false,
  shake = false,
  pressing = false,
  hidden = false,
  hitArea,
  onPointerDown,
}: PieceShapeProps) {
  const cx = (col: number) => x + col * CELL + CELL / 2;
  const cy = (row: number) => y + row * CELL + CELL / 2;
  const occupied = new Set(cells.map((c) => `${c.row},${c.col}`));
  const linkColor = mix(PIECE_COLORS[piece], '#000000', 0.15);
  const classes = ['piece'];
  if (selected) classes.push('piece--selected');
  if (locked) classes.push('piece--locked');
  if (shake) classes.push('piece--shake');
  if (pressing) classes.push('piece--pressing');
  if (hidden) classes.push('piece--hidden');

  return (
    <g class={classes.join(' ')} data-piece={piece} onPointerDown={onPointerDown}>
      <title>{`Peça ${PIECE_NAMES[piece]}${locked ? ' (fixa)' : ''}`}</title>
      {hitArea && (
        <rect
          class="piece__hit"
          x={x}
          y={y}
          width={hitArea.width}
          height={hitArea.height}
          fill="transparent"
        />
      )}
      {cells.flatMap(({ row, col }) =>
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
      )}
      {cells.map(({ row, col }) => (
        <circle
          key={`${row},${col}`}
          class="piece__ball"
          cx={cx(col)}
          cy={cy(row)}
          r={BALL_R}
          fill={`url(#${GRADIENT}ball-${piece})`}
        />
      ))}
      {/* Peça fixa: um pino discreto no centro de cada bola. */}
      {locked &&
        cells.map(({ row, col }) => (
          <circle key={`pin-${row},${col}`} class="piece__pin" cx={cx(col)} cy={cy(row)} r={0.8} />
        ))}
    </g>
  );
}
