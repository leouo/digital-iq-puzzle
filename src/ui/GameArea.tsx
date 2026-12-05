import { PinchGesture } from '@use-gesture/vanilla';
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
  rotatedOrientation,
  shapeSize,
} from '../core/game';
import { PIECE_IDS, type PieceId } from '../core/pieces';
import { Board, type DropPreview } from './Board';
import { debugLive, debugLog } from './debugLog';
import { CELL, PADDING } from './geometry';
import { PieceShape } from './PieceShape';
import { rotateVector, svgFrame } from './svgFrame';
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
  /**
   * Durante o arrasto (ou o giro de dois dedos), a peça passou a caber numa posição nova: os
   * buracos acendem em claro. Chamado uma vez por posição (para a resposta tátil).
   */
  onPreviewFits?: () => void;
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
  /** Giro visual (graus, horário) enquanto dois dedos giram a peça; assenta em 90° ao terminar. */
  angle: number;
  /**
   * A peça flutua acima do dedo (toque). Uma peça levantada no lugar pelo gesto de dois dedos não
   * sobe, para não pular.
   */
  lift: boolean;
  /** Dois dedos estão girando a peça agora. */
  twisting: boolean;
  /** Houve gesto de dois dedos neste arrasto (desarma o toque longo). */
  twisted: boolean;
  /** Segurou parado tempo suficiente: ao soltar (sem arrastar nem girar), volta para a coluna. */
  longPressReady: boolean;
};

/**
 * Quantos quartos de volta um giro de `angle` graus representa (arredonda para o ângulo reto mais
 * próximo). Positivo = horário.
 */
export function twistTurns(angle: number): number {
  return Math.round(angle / 90);
}

/**
 * Gira a peça em arrasto em quartos de volta, mantendo o dedo sobre o mesmo ponto dela: o ponto
 * pego (em células) acompanha o giro da forma.
 */
export function turnGrab(
  d: { piece: PieceId; orientation: number; grabRow: number; grabCol: number },
  turns: number,
): { orientation: number; grabRow: number; grabCol: number } {
  let { orientation, grabRow, grabCol } = d;
  const steps = ((turns % 4) + 4) % 4; // anti-horário = 3 quartos no sentido horário
  for (let i = 0; i < steps; i++) {
    const { rows } = shapeSize(d.piece, orientation);
    [grabRow, grabCol] = [grabCol, rows - grabRow];
    orientation = rotatedOrientation(d.piece, orientation);
  }
  return { orientation, grabRow, grabCol };
}

/**
 * Troca o dedo que segura a peça (ex.: o primeiro dedo saiu e o segundo continua) sem a peça se
 * mover na tela: o ponto pego passa a ser o ponto da peça sob o novo dedo. `size` é o tamanho de
 * uma célula da peça desenhada (px), `angle` o giro total dela na tela e `liftPx` quanto ela
 * flutuava acima do dedo antigo.
 */
export function handOver<D extends { x: number; y: number; grabRow: number; grabCol: number }>(
  d: D,
  x: number,
  y: number,
  size: number,
  angle: number,
  liftPx: number,
): D {
  const dx = x - d.x;
  const dy = y - (d.y - liftPx);
  const r = (-angle * Math.PI) / 180;
  return {
    ...d,
    x,
    y,
    grabCol: d.grabCol + (dx * Math.cos(r) - dy * Math.sin(r)) / size,
    grabRow: d.grabRow + (dx * Math.sin(r) + dy * Math.cos(r)) / size,
  };
}

/** Diferença de ângulo normalizada para (-180, 180]. */
function angleDelta(from: number, to: number): number {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Medidas do tabuleiro na tela. Funciona com a área do jogo girada (celular em pé): `angle` é o
 * giro do tabuleiro na tela, e `toCell` converte um ponto da tela em células (linha, coluna).
 */
function boardMetrics(svg: SVGSVGElement) {
  const frame = svgFrame(svg);
  return {
    cellPx: CELL * frame.scale,
    angle: frame.angle,
    toCell: (x: number, y: number) => {
      const local = frame.toLocal(x, y);
      return { row: (local.y - PADDING) / CELL, col: (local.x - PADDING) / CELL };
    },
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
  onPreviewFits,
}: GameAreaProps) {
  const boardRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const startDrag = (
    piece: PieceId,
    event: PointerEvent,
    source: Drag['source'],
    grab: { row: number; col: number },
    orientation: number,
  ) => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    longPressReadyFor.current = null;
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
      angle: 0,
      lift: event.pointerType === 'touch',
      twisting: false,
      twisted: false,
      longPressReady: false,
    });
    debugLog(`arrasto: pegou ${piece} (${source})`);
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
    const at = boardMetrics(svg).toCell(event.clientX, event.clientY);
    startDrag(
      piece,
      event,
      'board',
      { row: at.row - pose.row, col: at.col - pose.col },
      pose.orientation,
    );
  };

  const onTrayPiecePointerDown = (piece: PieceId, event: PointerEvent, svg: SVGSVGElement) => {
    if (drag) return;
    const orientation = game.trayOrientation[piece];
    // Ponto pego, em células da peça (o SVG da miniatura usa CELL unidades por célula).
    const local = svgFrame(svg).toLocal(event.clientX, event.clientY);
    startDrag(piece, event, 'tray', { row: local.y / CELL, col: local.x / CELL }, orientation);
  };

  /**
   * Onde a peça arrastada cairia, ou `null` se estiver fora do tabuleiro.
   * Usa o centro da peça desenhada (menor, em volta do dedo): a peça em tamanho real com o mesmo
   * centro é arredondada para a grade.
   */
  const dropTarget = (dragged: Drag): { pose: Pose; valid: boolean } | null => {
    const svg = boardRef.current;
    if (!svg || !dragged.active) return null;
    // Durante o giro de dois dedos, o destino é o da peça já assentada no ângulo reto mais próximo:
    // é onde ela cairia se fosse solta agora (mesma conta do soltar).
    const d =
      dragged.angle === 0
        ? dragged
        : { ...dragged, ...turnGrab(dragged, twistTurns(dragged.angle)), angle: 0 };
    const m = boardMetrics(svg);
    const size = m.cellPx * DRAG_SCALE;
    const liftPx = d.lift ? TOUCH_LIFT * m.cellPx : 0;
    const { rows, cols } = shapeSize(d.piece, d.orientation);
    // Centro da peça desenhada na tela: ponto pego + vetor até o centro, girado como o tabuleiro.
    const toCenter = rotateVector(
      (cols / 2 - d.grabCol) * size,
      (rows / 2 - d.grabRow) * size,
      m.angle,
    );
    const center = m.toCell(d.x + toCenter.x, d.y - liftPx + toCenter.y);
    const row = center.row - rows / 2;
    const col = center.col - cols / 2;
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

  // Toque longo numa peça encaixada e parada: depois de LONG_PRESS_MS ela fica "pronta" (afundada)
  // e, ao soltar, volta para a coluna. Só age ao soltar para não conflitar com o giro de dois
  // dedos, que também começa segurando a peça parada: o segundo dedo pode chegar depois do tempo.
  const longPressArmed = drag !== null && drag.source === 'board' && !drag.active && !drag.twisted;
  /** Ponteiro cujo toque longo ficou pronto (síncrono: o soltar pode vir antes de a tela atualizar). */
  const longPressReadyFor = useRef<number | null>(null);
  useEffect(() => {
    if (!longPressArmed || !drag) return;
    const { pointerId } = drag;
    const timer = window.setTimeout(() => {
      longPressReadyFor.current = pointerId;
      setDrag((d) => (d && d.pointerId === pointerId ? { ...d, longPressReady: true } : d));
      debugLog('toque longo: pronto (solte para devolver)');
    }, LONG_PRESS_MS);
    return () => window.clearTimeout(timer);
  }, [longPressArmed, drag?.pointerId]);

  // Estado do arrasto acessível pelo gesto de dois dedos (que vive fora do ciclo do Preact).
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;

  /** Assenta o giro no ângulo reto mais próximo (orientação nova, ângulo visual zerado). */
  const settleTwist = (d: Drag): Drag => {
    const turns = twistTurns(d.angle);
    debugLog(`giro: assentou ${Math.round(d.angle)}° → ${turns * 90}°`);
    debugLive('giro', null);
    return { ...d, ...turnGrab(d, turns), angle: 0, twisting: false };
  };

  // Giro com dois dedos via @use-gesture (pinça): usa eventos de toque no celular, que entregam
  // os dois dedos de forma confiável no iOS. Só vale com uma peça sendo arrastada; observa a
  // página inteira porque o segundo dedo pode cair em qualquer lugar.
  useEffect(() => {
    const twist = { last: 0, total: 0 };
    const pinch = new PinchGesture(
      document.body,
      ({ first, last, da: [, angle] }) => {
        const current = dragRef.current;
        if (!current) return;
        if (first) {
          twist.last = angle;
          twist.total = current.angle;
          debugLog(`giro: começou (arrasto ${current.active ? 'ativo' : 'parado'})`);
          if (!current.active) {
            // Peça parada (no tabuleiro ou na coluna): é levantada no lugar, sem subir acima do
            // dedo, e passa a girar como num arrasto. Também desarma o toque longo.
            setDrag((d) =>
              d ? { ...d, active: true, lift: false, twisted: true, twisting: true } : d,
            );
            debugLog(`giro: levantou ${current.piece} no lugar`);
            return;
          }
        }
        twist.total += angleDelta(twist.last, angle);
        twist.last = angle;
        debugLive('giro', `${Math.round(twist.total)}°`);
        if (last) {
          setDrag((d) => (d ? settleTwist({ ...d, angle: twist.total }) : d));
          return;
        }
        setDrag((d) => (d ? { ...d, angle: twist.total, twisting: true, twisted: true } : d));
      },
      { pointer: { touch: true } },
    );
    return () => pinch.destroy();
  }, []);

  // Todos os dedos/ponteiros na tela, acompanhados desde a montagem (fase de captura), para não
  // depender de o arrasto já ter atualizado a tela: se o dedo que segura a peça sair, outro dedo
  // na tela assume a peça, que só é solta quando nenhum dedo estiver na tela.
  const pointersOnScreen = useRef(new Map<number, { x: number; y: number }>());

  useEffect(() => {
    const onScreen = pointersOnScreen.current;
    const track = (event: PointerEvent) => {
      if (event.type === 'pointerdown' || onScreen.has(event.pointerId)) {
        onScreen.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }
    };
    const untrack = (event: PointerEvent) => {
      onScreen.delete(event.pointerId);
    };
    window.addEventListener('pointerdown', track, true);
    window.addEventListener('pointermove', track, true);
    window.addEventListener('pointerup', untrack, true);
    window.addEventListener('pointercancel', untrack, true);
    return () => {
      window.removeEventListener('pointerdown', track, true);
      window.removeEventListener('pointermove', track, true);
      window.removeEventListener('pointerup', untrack, true);
      window.removeEventListener('pointercancel', untrack, true);
    };
  }, []);

  useEffect(() => {
    if (!drag) return;
    /** Outro dedo ainda na tela (que não o que segura a peça), se houver. */
    const anotherPointer = () =>
      [...pointersOnScreen.current.entries()].find(([id]) => id !== drag.pointerId);
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== drag.pointerId) return;
      const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      const active = drag.active || moved > DRAG_THRESHOLD;
      setDrag({ ...drag, x: event.clientX, y: event.clientY, active });
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== drag.pointerId) return;
      const next = anotherPointer();
      if (next && drag.active) {
        // O dedo que segurava a peça saiu, mas há outro na tela: ele assume a peça, sem ela pular.
        const [pointerId, at] = next;
        const svg = boardRef.current;
        if (svg) {
          const m = boardMetrics(svg);
          const liftPx = drag.lift ? TOUCH_LIFT * m.cellPx : 0;
          const moved = handOver(
            drag,
            at.x,
            at.y,
            m.cellPx * DRAG_SCALE,
            m.angle + drag.angle,
            liftPx,
          );
          setDrag({ ...moved, pointerId, lift: false, startX: at.x, startY: at.y });
          debugLog(`arrasto: dedo #${pointerId} assumiu ${drag.piece}`);
          return;
        }
      }
      if (!drag.active) {
        if (drag.twisted) {
          // Gesto de dois dedos sem giro efetivo: não é toque nem toque longo.
        } else if (longPressReadyFor.current === drag.pointerId) {
          debugLog(`toque longo: devolveu ${drag.piece}`);
          onRemove(drag.piece);
        } else {
          onTap(drag.piece);
        }
      } else {
        const settled = drag.twisting || drag.angle !== 0 ? settleTwist(drag) : drag;
        const target = dropTarget({ ...settled, x: event.clientX, y: event.clientY });
        debugLog(
          `arrasto: soltou ${drag.piece} → ${target ? (target.valid ? 'encaixou' : 'inválido') : 'fora'}`,
        );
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

  // Posição nova onde a peça cabe: avisa uma vez (resposta tátil), mesmo que o dedo siga mexendo.
  const fitsKey =
    preview?.valid && active
      ? `${active.piece}:${preview.cells.map(({ row, col }) => `${row},${col}`).join(';')}`
      : null;
  const lastFitsKey = useRef<string | null>(null);
  useEffect(() => {
    if (fitsKey !== null && fitsKey !== lastFitsKey.current) onPreviewFits?.();
    lastFitsKey.current = fitsKey;
  }, [fitsKey, onPreviewFits]);
  const trayPieces = PIECE_IDS.filter((id) => !game.poses[id]).map((piece) => ({
    piece,
    orientation: game.trayOrientation[piece],
  }));

  // `.play-frame` reserva o espaço da área do jogo; com o celular em pé, `.play` gira 90° dentro
  // dela (ver styles.css). A peça arrastada fica fora de `.play`: dentro de um elemento girado,
  // `position: fixed` passaria a ser relativo a ele, não à tela.
  return (
    <div class="play-frame">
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
      </div>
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
  const { cellPx, angle } = boardMetrics(board);
  const size = cellPx * DRAG_SCALE;
  const { rows, cols } = shapeSize(drag.piece, drag.orientation);
  const lift = drag.lift ? TOUCH_LIFT : 0;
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
        // Girada como o tabuleiro (celular em pé), em volta do ponto pego.
        transform: angle + drag.angle ? `rotate(${angle + drag.angle}deg)` : undefined,
        transformOrigin: `${drag.grabCol * size}px ${drag.grabRow * size}px`,
      }}
      aria-hidden="true"
    >
      <PieceShape piece={drag.piece} cells={ORIENTATIONS[drag.piece][drag.orientation] ?? []} />
    </svg>
  );
}
