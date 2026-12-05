import { fireEvent, render } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type GameState, newGame, placePiece } from '../core/game';
import { GameArea, LONG_PRESS_MS } from './GameArea';

/*
 * O jsdom não calcula layout, então simulamos as medidas na tela:
 * - tabuleiro com 1160 × 560 px (escala 10): célula de 100 px, grade começando em (30, 30);
 * - cada peça da bandeja com 40 px por célula, a partir de (0, 700).
 */
function mockLayout() {
  return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ) {
    if (this.classList.contains('board')) {
      return { left: 0, top: 0, width: 1160, height: 560, right: 1160, bottom: 560 } as DOMRect;
    }
    if (this.classList.contains('tray__piece')) {
      const [, , w = '0', h = '0'] = (this.getAttribute('viewBox') ?? '').split(' ');
      const width = (Number(w) / 10) * 40;
      const height = (Number(h) / 10) * 40;
      return { left: 0, top: 700, width, height, right: width, bottom: 700 + height } as DOMRect;
    }
    return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 } as DOMRect;
  });
}

const pointer = (x: number, y: number) => ({
  pointerId: 1,
  pointerType: 'mouse',
  button: 0,
  clientX: x,
  clientY: y,
});

function setup(game: GameState = newGame()) {
  const handlers = {
    onPlace: vi.fn(),
    onRemove: vi.fn(),
    onTap: vi.fn(),
    onPreviewFits: vi.fn(),
  };
  const utils = render(<GameArea game={game} selected={null} shake={null} {...handlers} />);
  const trayPiece = (id: string) =>
    utils.container.querySelector(`.tray [data-piece="${id}"]`) as Element;
  const boardPiece = (id: string) =>
    utils.container.querySelector(`.board [data-piece="${id}"]`) as Element;
  return { ...utils, ...handlers, trayPiece, boardPiece };
}

let restore: { mockRestore: () => void };
beforeEach(() => {
  restore = mockLayout();
});
afterEach(() => restore.mockRestore());

describe('<GameArea />', () => {
  it('mostra as 12 peças na bandeja quando o tabuleiro está vazio', () => {
    const { container } = setup();
    expect(container.querySelectorAll('.tray .piece')).toHaveLength(12);
    expect(container.querySelectorAll('.board .piece')).toHaveLength(0);
  });

  it('arrasta uma peça da bandeja e solta no tabuleiro', () => {
    const { trayPiece, onPlace, container } = setup();
    // Quadrado laranja (2 × 2): pega no centro da primeira célula.
    fireEvent.pointerDown(trayPiece('orange'), pointer(20, 720));
    // Leva o ponto pego até o centro da célula (0, 0) do tabuleiro.
    fireEvent.pointerMove(window, pointer(80, 80));
    expect(container.querySelector('.floating-piece')).not.toBeNull();
    expect(container.querySelectorAll('.board__preview--valid')).toHaveLength(4);
    fireEvent.pointerUp(window, pointer(80, 80));
    expect(onPlace).toHaveBeenCalledWith('orange', { orientation: 0, row: 0, col: 0 });
    expect(container.querySelector('.floating-piece')).toBeNull();
  });

  it('avisa uma vez por posição nova onde a peça cabe (resposta tátil)', () => {
    const game = placePiece(newGame(), 'lime', { orientation: 0, row: 0, col: 0 }, 0);
    const { trayPiece, onPreviewFits } = setup(game);
    fireEvent.pointerDown(trayPiece('orange'), pointer(20, 720));
    fireEvent.pointerMove(window, pointer(80, 280)); // linhas 2-3: cabe
    fireEvent.pointerMove(window, pointer(90, 285)); // mesma posição: não repete
    expect(onPreviewFits).toHaveBeenCalledTimes(1);
    fireEvent.pointerMove(window, pointer(180, 280)); // posição nova que cabe
    expect(onPreviewFits).toHaveBeenCalledTimes(2);
    fireEvent.pointerMove(window, pointer(80, 80)); // em cima da peça verde: não cabe
    expect(onPreviewFits).toHaveBeenCalledTimes(2);
  });

  it('não coloca onde não cabe', () => {
    const game = placePiece(newGame(), 'lime', { orientation: 0, row: 0, col: 0 }, 0);
    const { trayPiece, onPlace, container } = setup(game);
    fireEvent.pointerDown(trayPiece('orange'), pointer(20, 720));
    fireEvent.pointerMove(window, pointer(80, 80));
    expect(container.querySelectorAll('.board__preview--invalid')).toHaveLength(4);
    fireEvent.pointerUp(window, pointer(80, 80));
    expect(onPlace).not.toHaveBeenCalled();
  });

  it('tocar sem arrastar gira (onTap)', () => {
    const { trayPiece, onTap, onPlace } = setup();
    fireEvent.pointerDown(trayPiece('lime'), pointer(20, 720));
    fireEvent.pointerUp(window, pointer(22, 721));
    expect(onTap).toHaveBeenCalledWith('lime');
    expect(onPlace).not.toHaveBeenCalled();
  });

  it('arrastar uma peça do tabuleiro para fora a devolve para a bandeja', () => {
    const game = placePiece(newGame(), 'orange', { orientation: 0, row: 0, col: 0 }, 0);
    const { boardPiece, onRemove } = setup(game);
    fireEvent.pointerDown(boardPiece('orange'), pointer(80, 80));
    fireEvent.pointerMove(window, pointer(80, 1500));
    fireEvent.pointerUp(window, pointer(80, 1500));
    expect(onRemove).toHaveBeenCalledWith('orange');
  });

  it('a peça travada não pode ser arrastada', () => {
    const start = {
      piece: 'orange' as const,
      cells: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
      ],
    };
    const { boardPiece, onPlace, onRemove, onTap, container } = setup(newGame(start));
    fireEvent.pointerDown(boardPiece('orange'), pointer(80, 80));
    fireEvent.pointerMove(window, pointer(500, 300));
    fireEvent.pointerUp(window, pointer(500, 300));
    expect(container.querySelector('.floating-piece')).toBeNull();
    expect(onPlace).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    expect(boardPiece('orange').classList.contains('piece--locked')).toBe(true);
  });

  it('distribui as peças em 2 colunas, à esquerda do tabuleiro', () => {
    const { container } = setup();
    const play = container.querySelector('.play');
    expect(play?.firstElementChild?.classList.contains('tray')).toBe(true);
    const columns = container.querySelectorAll('.tray__column');
    expect(columns).toHaveLength(2);
    const counts = [...columns].map((c) => c.querySelectorAll('.piece').length);
    expect((counts[0] ?? 0) + (counts[1] ?? 0)).toBe(12);
  });

  it('peça colocada deixa o lugar dela reservado na coluna', () => {
    const game = placePiece(newGame(), 'orange', { orientation: 0, row: 0, col: 0 }, 0);
    const { container } = setup(game);
    expect(container.querySelectorAll('.tray .piece')).toHaveLength(11);
    expect(container.querySelectorAll('.tray__slot--empty')).toHaveLength(1);
  });

  describe('toque longo', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const placed = () => placePiece(newGame(), 'orange', { orientation: 0, row: 0, col: 0 }, 0);

    it('segurar uma peça encaixada e soltar a devolve para a coluna', () => {
      const { boardPiece, onRemove, onTap } = setup(placed());
      fireEvent.pointerDown(boardPiece('orange'), pointer(80, 80));
      expect(boardPiece('orange').classList.contains('piece--pressing')).toBe(true);
      vi.advanceTimersByTime(LONG_PRESS_MS + 10);
      // Só age ao soltar (o segundo dedo do giro ainda pode chegar).
      expect(onRemove).not.toHaveBeenCalled();
      fireEvent.pointerUp(window, pointer(80, 80));
      expect(onRemove).toHaveBeenCalledWith('orange');
      expect(onTap).not.toHaveBeenCalled();
    });

    it('segurar e depois arrastar não devolve: vira arrasto', () => {
      const { boardPiece, onRemove, onPlace } = setup(placed());
      fireEvent.pointerDown(boardPiece('orange'), pointer(80, 80));
      vi.advanceTimersByTime(LONG_PRESS_MS + 10);
      fireEvent.pointerMove(window, pointer(380, 280));
      fireEvent.pointerUp(window, pointer(380, 280));
      expect(onRemove).not.toHaveBeenCalled();
      expect(onPlace).toHaveBeenCalledOnce();
    });

    it('não dispara durante um arrasto', () => {
      const { boardPiece, onRemove } = setup(placed());
      fireEvent.pointerDown(boardPiece('orange'), pointer(80, 80));
      fireEvent.pointerMove(window, pointer(300, 300));
      vi.advanceTimersByTime(LONG_PRESS_MS * 3);
      expect(onRemove).not.toHaveBeenCalled();
    });

    it('um toque curto continua girando, sem devolver', () => {
      const { boardPiece, onRemove, onTap } = setup(placed());
      fireEvent.pointerDown(boardPiece('orange'), pointer(80, 80));
      vi.advanceTimersByTime(100);
      fireEvent.pointerUp(window, pointer(80, 80));
      vi.advanceTimersByTime(LONG_PRESS_MS * 3);
      expect(onTap).toHaveBeenCalledWith('orange');
      expect(onRemove).not.toHaveBeenCalled();
    });

    it('não vale para peças fora do tabuleiro', () => {
      const { trayPiece, onRemove } = setup();
      fireEvent.pointerDown(trayPiece('lime'), pointer(20, 720));
      vi.advanceTimersByTime(LONG_PRESS_MS * 3);
      expect(onRemove).not.toHaveBeenCalled();
    });
  });

  it('se a posição arredondada não cabe, encaixa na vizinha válida mais próxima', () => {
    const game = placePiece(newGame(), 'lime', { orientation: 0, row: 0, col: 0 }, 0);
    const { trayPiece, onPlace } = setup(game);
    fireEvent.pointerDown(trayPiece('orange'), pointer(20, 720));
    // Centro da peça em (linha 0,2; coluna 3,45): (0, 3) sobrepõe a verde-limão; (0, 4) cabe.
    fireEvent.pointerMove(window, pointer(434, 109));
    fireEvent.pointerUp(window, pointer(434, 109));
    expect(onPlace).toHaveBeenCalledWith('orange', { orientation: 0, row: 0, col: 4 });
  });

  it('com o celular em pé (área girada 90°), o arrasto encaixa no lugar certo', () => {
    // Tabuleiro girado: tela = (600 - 10·y, 10·x), escala 10 (célula de 100 px).
    const board = () => document.querySelector('svg.board') as SVGSVGElement;
    const { trayPiece, onPlace, container } = setup();
    Object.assign(board(), { getScreenCTM: () => ({ a: 0, b: 10, c: -10, d: 0, e: 600, f: 0 }) });
    // Quadrado laranja pego no centro da 1ª célula (mouse: sem "levantar").
    fireEvent.pointerDown(trayPiece('orange'), pointer(20, 720));
    // Centro da célula (0, 0) no SVG = (13, 13) → tela (470, 130). A peça desenhada tem
    // 82 px por célula; do ponto pego até o centro dela: (41, 41), girado 90° → (-41, 41).
    fireEvent.pointerMove(window, pointer(511, 89));
    const floating = container.querySelector('.floating-piece') as SVGSVGElement;
    expect(floating.style.transform).toBe('rotate(90deg)');
    fireEvent.pointerUp(window, pointer(511, 89));
    expect(onPlace).toHaveBeenCalledWith('orange', { orientation: 0, row: 0, col: 0 });
  });

  it('se o dedo que segura a peça sai e outro continua na tela, ele assume (só solta no fim)', () => {
    const { trayPiece, onPlace, container } = setup();
    const second = (x: number, y: number) => ({
      ...pointer(x, y),
      pointerId: 2,
      pointerType: 'touch',
    });
    fireEvent.pointerDown(trayPiece('orange'), pointer(20, 720));
    fireEvent.pointerMove(window, pointer(300, 300));
    fireEvent.pointerDown(window, second(400, 300));
    const floating = () => container.querySelector('.floating-piece') as SVGSVGElement | null;
    const before = { left: floating()?.style.left, top: floating()?.style.top };
    // O primeiro dedo sai: a peça continua na mão, no mesmo lugar.
    fireEvent.pointerUp(window, pointer(300, 300));
    expect(onPlace).not.toHaveBeenCalled();
    expect({ left: floating()?.style.left, top: floating()?.style.top }).toEqual(before);
    // O segundo dedo arrasta e solta: agora sim encaixa.
    fireEvent.pointerMove(window, second(420, 320));
    expect(Number.parseFloat(floating()?.style.left ?? '0')).toBeCloseTo(
      Number.parseFloat(before.left ?? '0') + 20,
      5,
    );
    fireEvent.pointerUp(window, second(420, 320));
    expect(onPlace).toHaveBeenCalledOnce();
    expect(floating()).toBeNull();
  });

  it('peça do tabuleiro sendo arrastada fica invisível, mas continua na página', () => {
    const game = placePiece(newGame(), 'orange', { orientation: 0, row: 0, col: 0 }, 0);
    const { boardPiece } = setup(game);
    fireEvent.pointerDown(boardPiece('orange'), pointer(80, 80));
    fireEvent.pointerMove(window, pointer(300, 300));
    expect(boardPiece('orange')).not.toBeNull();
    expect(boardPiece('orange').classList.contains('piece--hidden')).toBe(true);
  });
});
