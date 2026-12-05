import type { ComponentChildren, FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BOARD_COLS, BOARD_ROWS, type Cell } from '../core/board';
import { EXAMPLE_SOLUTION, parseLayout } from '../core/layout';
import type { PieceId } from '../core/pieces';
import { Board } from './Board';
import { DiceIcon, FlipIcon, RotateIcon, SettingsIcon } from './icons';
import { holeFill, PieceShape } from './PieceShape';

/*
 * Cena das ilustrações (unidades do viewBox): coluna de peças à esquerda e um pedaço de
 * tabuleiro (4 × 5 buracos) à direita. As animações ficam em styles.css (classes `onb-*`) e,
 * paradas (movimento reduzido), cada cena mostra o estado final do gesto.
 */
const VIEW_W = 100;
const VIEW_H = 52;
const SCENE_ROWS = 4;
const SCENE_COLS = 5;
/** Origem da célula (0, 0) do pedaço de tabuleiro. */
const ORIGIN_X = 43;
const ORIGIN_Y = 6;
/** Centro da peça de exemplo no tabuleiro: é em volta dele que ela gira, espelha e encolhe. */
const PIVOT = { x: 63, y: 26 };
const PIVOT_STYLE = { transformOrigin: `${PIVOT.x}px ${PIVOT.y}px` };

/** Peça de exemplo (roxa, em L comprido), nas linhas 1–2 e colunas 0–3 do pedaço de tabuleiro. */
const L_PIECE: { piece: PieceId; cells: Cell[] } = {
  piece: 'purple',
  cells: [
    { row: 1, col: 0 },
    { row: 2, col: 0 },
    { row: 2, col: 1 },
    { row: 2, col: 2 },
    { row: 2, col: 3 },
  ],
};

/** Peça laranja (quadrada) com o canto superior esquerdo na linha/coluna dadas. */
const square = (row: number, col: number): { piece: PieceId; cells: Cell[] } => ({
  piece: 'orange',
  cells: [
    { row, col },
    { row, col: col + 1 },
    { row: row + 1, col },
    { row: row + 1, col: col + 1 },
  ],
});

/** Dois sorteios do modo peça aleatória, mostrados um depois do outro. */
const RANDOM_DRAWS = [square(0, 0), square(2, 3)];

/** Centro da coluna de peças da cena, onde a peça espera antes de ser arrastada. */
const TRAY_CENTER = { x: 18, y: 26 };

const SOLUTION = parseLayout(EXAMPLE_SOLUTION);

function Scene({ children }: { children: ComponentChildren }) {
  const holes = [];
  for (let row = 0; row < SCENE_ROWS; row++) {
    for (let col = 0; col < SCENE_COLS; col++) {
      holes.push(
        <circle
          key={`${row},${col}`}
          cx={ORIGIN_X + col * 10 + 5}
          cy={ORIGIN_Y + row * 10 + 5}
          r={3.9}
          fill={holeFill('side')}
        />,
      );
    }
  }
  return (
    <svg class="onb-scene" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} aria-hidden="true">
      <rect class="onb-scene__tray" x={1} y={3} width={34} height={46} rx={4} />
      <rect class="onb-scene__board" x={40} y={3} width={56} height={46} rx={4} />
      {holes}
      {children}
    </svg>
  );
}

function Piece({ piece, cells, locked }: { piece: PieceId; cells: Cell[]; locked?: boolean }) {
  return <PieceShape piece={piece} cells={cells} x={ORIGIN_X} y={ORIGIN_Y} locked={locked} />;
}

function Finger({ class: extra = '', x = PIVOT.x, y = PIVOT.y }) {
  return <circle class={`onb-finger ${extra}`} cx={x} cy={y} r={5} />;
}

function DragScene() {
  return (
    <Scene>
      {L_PIECE.cells.map(({ row, col }) => (
        <circle
          key={`${row},${col}`}
          class="board__preview board__preview--valid onb-drag__preview"
          cx={ORIGIN_X + col * 10 + 5}
          cy={ORIGIN_Y + row * 10 + 5}
          r={3.9}
        />
      ))}
      {/* Fora: arrasto (posição e tamanho). Dentro: os toques na coluna que giram a peça. */}
      <g class="onb-drag__piece" style={PIVOT_STYLE}>
        <g class="onb-drag__spin" style={PIVOT_STYLE}>
          <Piece {...L_PIECE} />
        </g>
      </g>
      <Finger class="onb-drag__tap" x={TRAY_CENTER.x} y={TRAY_CENTER.y} />
      <g class="onb-drag__finger">
        <Finger y={PIVOT.y + 6} />
      </g>
    </Scene>
  );
}

function TapScene() {
  return (
    <Scene>
      <g class="onb-tap__piece" style={PIVOT_STYLE}>
        <Piece {...L_PIECE} />
      </g>
      <Finger class="onb-tap__finger" />
    </Scene>
  );
}

function TwistScene() {
  return (
    <Scene>
      <g class="onb-twist__piece" style={PIVOT_STYLE}>
        <Piece {...L_PIECE} />
      </g>
      <Finger />
      <g class="onb-twist__orbit" style={PIVOT_STYLE}>
        <Finger x={PIVOT.x + 20} y={PIVOT.y + 14} />
      </g>
    </Scene>
  );
}

function FlipScene() {
  return (
    <Scene>
      <line
        class="onb-flip__axis"
        x1={PIVOT.x}
        y1={ORIGIN_Y}
        x2={PIVOT.x}
        y2={ORIGIN_Y + SCENE_ROWS * 10}
      />
      <g class="onb-flip__piece" style={PIVOT_STYLE}>
        <Piece {...L_PIECE} />
      </g>
    </Scene>
  );
}

function PressScene() {
  return (
    <Scene>
      <g class="onb-press__piece" style={PIVOT_STYLE}>
        <Piece {...L_PIECE} />
      </g>
      <g class="onb-press__finger">
        <Finger />
        <circle
          class="onb-press__ring"
          cx={PIVOT.x}
          cy={PIVOT.y}
          r={7}
          pathLength={100}
          transform={`rotate(-90 ${PIVOT.x} ${PIVOT.y})`}
        />
      </g>
    </Scene>
  );
}

/** Botão do dado na coluna da cena; a cada toque, a peça laranja fixa cai num lugar sorteado. */
function RandomScene() {
  const { x, y } = TRAY_CENTER;
  return (
    <Scene>
      <g class="onb-random__dice" style={{ transformOrigin: `${x}px ${y}px` }}>
        <circle class="onb-random__button" cx={x} cy={y} r={9} />
        <rect class="onb-random__face" x={x - 5} y={y - 5} width={10} height={10} rx={2.2} />
        {[-2.6, 0, 2.6].map((d) => (
          <circle key={d} class="onb-random__pip" cx={x + d} cy={y + d} r={0.9} />
        ))}
      </g>
      {RANDOM_DRAWS.map((draw, i) => (
        <g key={i} class={`onb-random__draw onb-random__draw--${i}`}>
          <Piece {...draw} locked />
        </g>
      ))}
      <Finger class="onb-random__finger" x={x} y={y} />
    </Scene>
  );
}

function GoalScene() {
  return (
    <Board rows={BOARD_ROWS} cols={BOARD_COLS} placements={SOLUTION} class="board--mini onb-goal" />
  );
}

/** Ícone de botão dentro do texto, com o mesmo visual do controle. */
function Chip({ primary = false, children }: { primary?: boolean; children: ComponentChildren }) {
  return <span class={primary ? 'onb-chip onb-chip--primary' : 'onb-chip'}>{children}</span>;
}

type Step = { title: string; art: FunctionComponent; body: ComponentChildren };

export const ONBOARDING_STEPS: readonly Step[] = [
  {
    title: 'Preencha o tabuleiro',
    art: GoalScene,
    body: (
      <p>
        Encaixe as 12 peças até ocupar todos os 55 buracos. As peças podem ser movidas, giradas e
        espelhadas.
      </p>
    ),
  },
  {
    title: 'Gire e arraste para encaixar',
    art: DragScene,
    body: (
      <p>
        Ainda na coluna, toque na peça para girá-la até a posição que você quer. Depois arraste para
        o tabuleiro: os buracos acendem onde ela vai cair, claros se cabe e vermelhos se não cabe.
        Solte para encaixar.
      </p>
    ),
  },
  {
    title: 'Toque para girar',
    art: TapScene,
    body: (
      <p>
        No tabuleiro também: um toque rápido gira a peça 90° no sentido horário, mantendo o lugar.
        Se não houver espaço, ela treme. A peça tocada fica selecionada.
      </p>
    ),
  },
  {
    title: 'Gire com dois dedos',
    art: TwistScene,
    body: (
      <p>
        Segure a peça com um dedo e torça com outro, em qualquer lugar da tela. Ela gira junto e, ao
        soltar, assenta no ângulo reto mais próximo.
      </p>
    ),
  },
  {
    title: 'Espelhe a peça',
    art: FlipScene,
    body: (
      <p>
        Para virar a peça do avesso, use{' '}
        <Chip primary>
          <FlipIcon size={16} />
        </Chip>{' '}
        Espelhar. Ele e{' '}
        <Chip primary>
          <RotateIcon size={16} />
        </Chip>{' '}
        Girar valem para a peça selecionada.
      </p>
    ),
  },
  {
    title: 'Devolva para a coluna',
    art: PressScene,
    body: (
      <p>
        Segure uma peça encaixada, sem mover o dedo, até ela afundar. Ao soltar, ela volta para a
        coluna. Arrastar a peça para fora do tabuleiro também funciona.
      </p>
    ),
  },
  {
    title: 'Modo peça aleatória',
    art: RandomScene,
    body: (
      <>
        <p>
          Quer outro desafio? Toque em{' '}
          <Chip>
            <DiceIcon size={16} />
          </Chip>{' '}
          para começar com uma peça já colocada num lugar sorteado. Ela fica fixa, marcada com
          pinos, e sempre existe solução a partir dela.
        </p>
        <p>
          Em Configurações você escolhe a peça sorteada: a laranja vem marcada, mas dá para trocar
          ou deixar qualquer uma.
        </p>
        <p class="muted">
          Para rever estas dicas, abra{' '}
          <Chip>
            <SettingsIcon size={16} />
          </Chip>{' '}
          Configurações → Como jogar.
        </p>
      </>
    ),
  },
];

/** Distância mínima (px) de um deslize horizontal para trocar de passo. */
const SWIPE_PX = 50;
/** Deslize rápido (px/ms) troca de passo mesmo curto, a partir de `FLICK_MIN_PX`. */
const FLICK_SPEED = 0.4;
const FLICK_MIN_PX = 20;
/** Movimento (px) até decidir se o gesto é horizontal (troca de passo) ou vertical (rolagem). */
const DIRECTION_PX = 8;
/** No primeiro e no último passo, o conteúdo resiste ao dedo (não há para onde ir). */
const EDGE_RESISTANCE = 0.25;

type OnboardingProps = {
  /** Fim do tutorial pelo botão do último passo. */
  onFinish: () => void;
};

type Swipe = {
  pointerId: number;
  x: number;
  y: number;
  dx: number;
  time: number;
  /** `null` enquanto o dedo ainda não andou o bastante para saber a direção. */
  horizontal: boolean | null;
};

/**
 * "Como jogar": passos com uma ilustração animada de cada gesto. Troca de passo pelos botões,
 * pelas setas do teclado ou deslizando o dedo para os lados em qualquer ponto do passo (o
 * conteúdo acompanha o dedo). Renderizado dentro de `<Modal>`.
 */
export function Onboarding({ onFinish }: OnboardingProps) {
  const [index, setIndex] = useState(0);
  /** De que lado o passo atual entrou, para a animação de entrada. */
  const [enter, setEnter] = useState<'next' | 'prev' | null>(null);
  const swipe = useRef<Swipe | null>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const last = ONBOARDING_STEPS.length - 1;
  const step = ONBOARDING_STEPS[index] ?? ONBOARDING_STEPS[0];

  const go = (delta: number) => {
    const next = Math.min(last, Math.max(0, index + delta));
    if (next === index) return;
    setEnter(delta > 0 ? 'next' : 'prev');
    setIndex(next);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  /** Desloca o passo junto com o dedo; `null` volta ao lugar com uma transição curta. */
  const follow = (dx: number | null) => {
    const slide = slideRef.current;
    if (!slide) return;
    slide.style.transition = dx === null ? 'transform 0.2s ease-out' : 'none';
    slide.style.transform = dx === null ? '' : `translateX(${dx}px)`;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button > 0) return;
    // Os botões de navegação têm o próprio toque.
    if ((event.target as Element | null)?.closest?.('.onboarding__nav')) return;
    swipe.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dx: 0,
      time: event.timeStamp,
      horizontal: null,
    };
  };

  const onPointerMove = (event: PointerEvent) => {
    const s = swipe.current;
    if (!s || event.pointerId !== s.pointerId) return;
    const dx = event.clientX - s.x;
    const dy = event.clientY - s.y;
    if (s.horizontal === null) {
      if (Math.abs(dx) < DIRECTION_PX && Math.abs(dy) < DIRECTION_PX) return;
      s.horizontal = Math.abs(dx) > Math.abs(dy);
      if (!s.horizontal) {
        swipe.current = null; // Rolagem vertical: fica com o navegador.
        return;
      }
      (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    }
    s.dx = dx;
    const atEdge = (dx > 0 && index === 0) || (dx < 0 && index === last);
    follow(atEdge ? dx * EDGE_RESISTANCE : dx);
  };

  const onPointerEnd = (event: PointerEvent) => {
    const s = swipe.current;
    if (!s || event.pointerId !== s.pointerId) return;
    swipe.current = null;
    if (!s.horizontal) return;
    const distance = Math.abs(s.dx);
    const speed = distance / Math.max(1, event.timeStamp - s.time);
    const delta = s.dx < 0 ? 1 : -1;
    const target = index + delta;
    const far = distance >= SWIPE_PX || (speed >= FLICK_SPEED && distance >= FLICK_MIN_PX);
    if (event.type === 'pointerup' && far && target >= 0 && target <= last) go(delta);
    else follow(null);
  };

  if (!step) return null;
  const Art = step.art;

  return (
    <div
      class="onboarding"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      {/* `key` reinicia as animações ao trocar de passo. */}
      <div
        key={index}
        ref={slideRef}
        class={enter ? `onboarding__slide onboarding__slide--${enter}` : 'onboarding__slide'}
      >
        <div class="onboarding__art" aria-hidden="true">
          <Art />
        </div>
        <div class="onboarding__text" aria-live="polite">
          <p class="onboarding__count">{`Passo ${index + 1} de ${ONBOARDING_STEPS.length}`}</p>
          <h3>{step.title}</h3>
          {step.body}
        </div>
      </div>

      <div class="onboarding__nav">
        <button type="button" class="pill-button" onClick={() => go(-1)} disabled={index === 0}>
          Voltar
        </button>
        <div class="onboarding__dots" aria-hidden="true">
          {ONBOARDING_STEPS.map((s, i) => (
            <span
              key={s.title}
              class={i === index ? 'onboarding__dot is-current' : 'onboarding__dot'}
            />
          ))}
        </div>
        {index < last ? (
          <button type="button" class="pill-button pill-button--primary" onClick={() => go(1)}>
            Próximo
          </button>
        ) : (
          <button type="button" class="pill-button pill-button--primary" onClick={onFinish}>
            Jogar
          </button>
        )}
      </div>
    </div>
  );
}
