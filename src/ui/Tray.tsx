import { ORIENTATIONS, shapeSize, trayDefaultOrientation } from '../core/game';
import { PIECE_IDS, type PieceId } from '../core/pieces';
import { CELL } from './geometry';
import { PieceShape } from './PieceShape';
import { PIECE_NAMES } from './palette';

export type TrayPiece = { piece: PieceId; orientation: number };

/** Largura de cada coluna de peças, em células (a peça em pé mais larga tem 3). */
export const TRAY_SLOT_COLS = 3;

/**
 * Distribuição fixa das peças em 2 colunas, equilibrando a altura (peças em pé).
 * É calculada uma vez para o conjunto completo, então cada peça tem sempre o mesmo lugar
 * e a largura da coluna não muda durante a partida.
 */
export const TRAY_COLUMNS: PieceId[][] = (() => {
  const height = (id: PieceId) => shapeSize(id, trayDefaultOrientation(id)).rows;
  const columns: PieceId[][] = [[], []];
  const totals = [0, 0];
  // Mais altas primeiro (equilibra melhor); dentro da coluna, mantém a ordem das peças.
  const byHeight = [...PIECE_IDS].sort((a, b) => height(b) - height(a));
  for (const id of byHeight) {
    const target = (totals[0] ?? 0) <= (totals[1] ?? 0) ? 0 : 1;
    columns[target]?.push(id);
    totals[target] = (totals[target] ?? 0) + height(id);
  }
  return columns.map((column) =>
    [...column].sort((a, b) => PIECE_IDS.indexOf(a) - PIECE_IDS.indexOf(b)),
  );
})();

/** Altura da coluna mais alta, em células, com os espaços entre peças (meia célula cada). */
export const TRAY_HEIGHT_CELLS = Math.max(
  ...TRAY_COLUMNS.map(
    (column) =>
      column.reduce((sum, id) => sum + shapeSize(id, trayDefaultOrientation(id)).rows, 0) +
      (column.length - 1) * 0.5,
  ),
);

type TrayProps = {
  pieces: readonly TrayPiece[];
  selected?: PieceId | null;
  /** Peça sendo arrastada: o espaço dela continua reservado, mas invisível. */
  hidden?: PieceId | null;
  onPiecePointerDown?: (piece: PieceId, event: PointerEvent, svg: SVGSVGElement) => void;
};

/**
 * Coluna de peças à esquerda do tabuleiro: as peças ainda não colocadas, em miniatura e em pé,
 * em 2 colunas. O tamanho de uma célula vem da variável CSS `--tray-cell`.
 * Cada peça tem um lugar de tamanho fixo: o da peça em pé (sua orientação mais alta), com a
 * largura da coluna. Girar a peça ou colocá-la no tabuleiro não muda o tamanho do lugar, então as
 * outras peças nunca mudam de posição. A peça fica centralizada no lugar e, se girada ficar mais
 * larga que a coluna, é reduzida para caber.
 */
export function Tray({ pieces, selected, hidden, onPiecePointerDown }: TrayProps) {
  const orientationOf = new Map(pieces.map((p) => [p.piece, p.orientation]));
  return (
    <section class="tray" aria-label="Peças fora do tabuleiro">
      {TRAY_COLUMNS.map((column) => (
        <ul key={column.join()} class="tray__column">
          {column.map((piece) => {
            const slot = shapeSize(piece, trayDefaultOrientation(piece));
            const slotStyle = {
              width: `calc(var(--tray-cell) * ${TRAY_SLOT_COLS})`,
              height: `calc(var(--tray-cell) * ${slot.rows})`,
            };
            const orientation = orientationOf.get(piece);
            if (orientation === undefined) {
              return (
                <li
                  key={piece}
                  class="tray__slot tray__slot--empty"
                  aria-hidden="true"
                  style={slotStyle}
                />
              );
            }
            const { rows, cols } = shapeSize(piece, orientation);
            const scale = Math.min(1, TRAY_SLOT_COLS / cols, slot.rows / rows);
            const cells = ORIENTATIONS[piece][orientation] ?? [];
            return (
              <li
                key={piece}
                class="tray__slot"
                style={{ ...slotStyle, visibility: piece === hidden ? 'hidden' : undefined }}
              >
                <svg
                  class="tray__piece"
                  role="img"
                  aria-label={`Peça ${PIECE_NAMES[piece]}`}
                  viewBox={`0 0 ${cols * CELL} ${rows * CELL}`}
                  style={{
                    width: `calc(var(--tray-cell) * ${cols * scale})`,
                    height: `calc(var(--tray-cell) * ${rows * scale})`,
                  }}
                >
                  <PieceShape
                    piece={piece}
                    cells={cells}
                    selected={piece === selected}
                    hitArea={{ width: cols * CELL, height: rows * CELL }}
                    onPointerDown={(event) => {
                      const svg = (event.currentTarget as SVGGraphicsElement).ownerSVGElement;
                      if (svg) onPiecePointerDown?.(piece, event, svg);
                    }}
                  />
                </svg>
              </li>
            );
          })}
        </ul>
      ))}
    </section>
  );
}
