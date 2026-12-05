import type { ComponentChildren, FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BOARD_COLS, BOARD_ROWS, type Cell } from '../core/board';
import { EXAMPLE_SOLUTION, parseLayout } from '../core/layout';
import type { PieceId } from '../core/pieces';
import { Board } from './Board';
import { DiceIcon, FlipIcon, HelpIcon, RotateIcon, SettingsIcon, TrashIcon } from './icons';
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

/** Peça fixa de exemplo (laranja, quadrada), centrada no mesmo ponto. */
const LOCKED_PIECE: { piece: PieceId; cells: Cell[] } = {
  piece: 'orange',
  cells: [
    { row: 1, col: 1 },
    { row: 1, col: 2 },
    { row: 2, col: 1 },
    { row: 2, col: 2 },
  ],
};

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
      <g class="onb-drag__piece" style={PIVOT_STYLE}>
        <Piece {...L_PIECE} />
      </g>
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

function LockedScene() {
  return (
    <Scene>
      <g class="onb-locked__piece">
        <Piece {...LOCKED_PIECE} locked />
      </g>
      <Finger class="onb-locked__finger" />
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
    title: 'Arraste para encaixar',
    art: DragScene,
    body: (
      <p>
        Arraste uma peça da coluna para o tabuleiro. Os buracos acendem onde ela vai cair: claros se
        cabe, vermelhos se não cabe. Solte para encaixar.
      </p>
    ),
  },
  {
    title: 'Toque para girar',
    art: TapScene,
    body: (
      <p>
        Um toque rápido numa peça gira 90° no sentido horário, na coluna ou no tabuleiro. A peça
        tocada fica selecionada.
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
    title: 'Peça fixa e atalhos',
    art: LockedScene,
    body: (
      <>
        <p>
          <Chip>
            <DiceIcon size={16} />
          </Chip>{' '}
          começa com uma peça fixa, marcada com pinos: ela não sai do lugar, e sempre há solução a
          partir dela.{' '}
          <Chip>
            <TrashIcon size={16} />
          </Chip>{' '}
          esvazia o tabuleiro.
        </p>
        <p class="muted">
          Para rever estas dicas, toque em{' '}
          <Chip>
            <HelpIcon size={16} />
          </Chip>{' '}
          ou abra{' '}
          <Chip>
            <SettingsIcon size={16} />
          </Chip>{' '}
          Configurações.
        </p>
      </>
    ),
  },
];

/** Distância mínima (px) de um deslize horizontal para trocar de passo. */
const SWIPE_PX = 40;

type OnboardingProps = {
  /** Fim do tutorial pelo botão do último passo. */
  onFinish: () => void;
};

/**
 * "Como jogar": passos com uma ilustração animada de cada gesto. Troca de passo pelos botões,
 * pelas setas do teclado ou deslizando o dedo na ilustração. Renderizado dentro de `<Modal>`.
 */
export function Onboarding({ onFinish }: OnboardingProps) {
  const [index, setIndex] = useState(0);
  const swipeStart = useRef<number | null>(null);
  const last = ONBOARDING_STEPS.length - 1;
  const step = ONBOARDING_STEPS[index] ?? ONBOARDING_STEPS[0];
  const go = (delta: number) => setIndex((i) => Math.min(last, Math.max(0, i + delta)));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  if (!step) return null;
  const Art = step.art;

  return (
    <div class="onboarding">
      {/* `key` reinicia as animações ao trocar de passo. */}
      <div key={index} class="onboarding__slide">
        <div
          class="onboarding__art"
          aria-hidden="true"
          onPointerDown={(event) => {
            swipeStart.current = event.clientX;
          }}
          onPointerUp={(event) => {
            const start = swipeStart.current;
            swipeStart.current = null;
            if (start === null) return;
            const dx = event.clientX - start;
            if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1);
          }}
        >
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
