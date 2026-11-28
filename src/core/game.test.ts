import { describe, expect, it } from 'vitest';
import {
  boardPlacements,
  canPlace,
  flipPiece,
  flippedOrientation,
  type GameState,
  isComplete,
  nearestPose,
  newGame,
  ORIENTATIONS,
  placePiece,
  poseCells,
  poseFromPlacement,
  removePiece,
  rotatedOrientation,
  rotatePiece,
  shapeSize,
  toLayout,
  trayDefaultOrientation,
} from './game';
import { EXAMPLE_SOLUTION, parseLayout } from './layout';
import { matchesPiece, PIECE_IDS } from './pieces';

const SOLUTION = parseLayout(EXAMPLE_SOLUTION);

/** Monta uma partida com a solução de exemplo inteira, exceto as peças indicadas. */
function solvedExcept(...missing: string[]): GameState {
  let state = newGame();
  for (const p of SOLUTION) {
    if (!missing.includes(p.piece)) state = placePiece(state, p.piece, poseFromPlacement(p), 0);
  }
  return state;
}

describe('orientações', () => {
  it('girar 4 vezes e espelhar 2 vezes voltam à orientação original', () => {
    for (const id of PIECE_IDS) {
      ORIENTATIONS[id].forEach((_, o) => {
        let r = o;
        for (let i = 0; i < 4; i++) r = rotatedOrientation(id, r);
        expect(r).toBe(o);
        expect(flippedOrientation(id, flippedOrientation(id, o))).toBe(o);
      });
    }
  });

  it('girar troca altura e largura', () => {
    expect(shapeSize('lime', 0)).toEqual({ rows: 1, cols: 4 });
    expect(shapeSize('lime', rotatedOrientation('lime', 0))).toEqual({ rows: 4, cols: 1 });
  });

  it('fora do tabuleiro, cada peça começa em pé (largura mínima)', () => {
    for (const id of PIECE_IDS) {
      const cols = shapeSize(id, trayDefaultOrientation(id)).cols;
      for (const [o] of ORIENTATIONS[id].entries()) {
        expect(cols).toBeLessThanOrEqual(shapeSize(id, o).cols);
      }
    }
  });
});

describe('poses', () => {
  it('poseFromPlacement e poseCells são inversas', () => {
    for (const p of SOLUTION) {
      const cells = poseCells(p.piece, poseFromPlacement(p));
      expect(matchesPiece(p.piece, cells)).toBe(true);
      expect(new Set(cells.map((c) => `${c.row},${c.col}`))).toEqual(
        new Set(p.cells.map((c) => `${c.row},${c.col}`)),
      );
    }
  });

  it('nearestPose arredonda para a célula mais próxima', () => {
    expect(nearestPose(2, 1.4, 3.6)).toEqual({ orientation: 2, row: 1, col: 4 });
  });

  it('canPlace recusa posições fora do tabuleiro ou sobrepostas', () => {
    const state = placePiece(newGame(), 'orange', { orientation: 0, row: 0, col: 0 }, 0);
    expect(canPlace(state, 'lime', { orientation: 0, row: 0, col: 0 })).toBe(false);
    expect(canPlace(state, 'lime', { orientation: 0, row: 0, col: 2 })).toBe(true);
    expect(canPlace(state, 'lime', { orientation: 0, row: 0, col: 8 })).toBe(false);
    expect(canPlace(state, 'lime', { orientation: 0, row: -1, col: 2 })).toBe(false);
    // A própria peça não conta como obstáculo ao ser movida.
    expect(canPlace(state, 'orange', { orientation: 0, row: 0, col: 1 })).toBe(true);
  });
});

describe('partida', () => {
  it('começa vazia, ou com a peça inicial travada', () => {
    expect(boardPlacements(newGame())).toEqual([]);
    const start = SOLUTION[0];
    if (!start) throw new Error('sem peça');
    const game = newGame(start);
    expect(game.locked).toBe(start.piece);
    expect(boardPlacements(game)).toHaveLength(1);
  });

  it('a peça travada não move, não gira, não espelha nem volta para a bandeja', () => {
    const start = SOLUTION[0];
    if (!start) throw new Error('sem peça');
    const game = newGame(start);
    expect(placePiece(game, start.piece, { orientation: 0, row: 3, col: 5 }, 1)).toBe(game);
    expect(rotatePiece(game, start.piece, 1)).toBe(game);
    expect(flipPiece(game, start.piece, 1)).toBe(game);
    expect(removePiece(game, start.piece)).toBe(game);
  });

  it('conta movimentos e inicia o tempo no primeiro movimento', () => {
    let game = newGame();
    game = placePiece(game, 'orange', { orientation: 0, row: 0, col: 0 }, 1000);
    expect(game).toMatchObject({ moves: 1, startedAt: 1000 });
    game = placePiece(game, 'orange', { orientation: 0, row: 0, col: 2 }, 2000);
    expect(game).toMatchObject({ moves: 2, startedAt: 1000 });
    // Soltar no mesmo lugar não conta.
    expect(placePiece(game, 'orange', { orientation: 0, row: 0, col: 2 }, 3000)).toBe(game);
    // Devolver para a bandeja não conta.
    game = removePiece(game, 'orange');
    expect(game.moves).toBe(2);
    expect(game.poses.orange).toBeUndefined();
  });

  it('recusa colocar onde não cabe', () => {
    const game = placePiece(newGame(), 'orange', { orientation: 0, row: 0, col: 0 }, 0);
    expect(placePiece(game, 'lime', { orientation: 0, row: 0, col: 1 }, 0)).toBe(game);
  });

  it('girar na bandeja muda só a orientação, sem contar movimento', () => {
    const game = newGame();
    const rotated = rotatePiece(game, 'lime', 0);
    expect(rotated.trayOrientation.lime).toBe(
      rotatedOrientation('lime', game.trayOrientation.lime),
    );
    expect(rotated.moves).toBe(0);
  });

  it('girar no tabuleiro mantém a peça no lugar e conta movimento', () => {
    let game = placePiece(newGame(), 'lime', { orientation: 0, row: 2, col: 3 }, 0);
    game = rotatePiece(game, 'lime', 0);
    const pose = game.poses.lime;
    expect(shapeSize('lime', pose?.orientation ?? 0)).toEqual({ rows: 4, cols: 1 });
    expect(game.moves).toBe(2);
    // Continua perto de onde estava (centro preservado, dentro do tabuleiro).
    expect(Math.abs((pose?.col ?? 0) - 4.5)).toBeLessThanOrEqual(1.5);
  });

  it('não gira no tabuleiro quando não há espaço', () => {
    const game = solvedExcept();
    // Tabuleiro cheio: qualquer giro sobreporia outra peça (e a partida já terminou).
    expect(rotatePiece(game, 'lime', 0)).toBe(game);
    const almost = solvedExcept('yellow');
    expect(rotatePiece(almost, 'lime', 0)).toBe(almost);
  });

  it('termina quando todas as peças estão no tabuleiro', () => {
    const almost = solvedExcept('yellow');
    expect(isComplete(almost)).toBe(false);
    expect(almost.completedAt).toBeNull();
    const yellow = SOLUTION.find((p) => p.piece === 'yellow');
    if (!yellow) throw new Error('sem peça amarela');
    const done = placePiece(almost, 'yellow', poseFromPlacement(yellow), 5000);
    expect(isComplete(done)).toBe(true);
    expect(done.completedAt).toBe(5000);
    expect(toLayout(done)).toEqual([...EXAMPLE_SOLUTION]);
    // Partida concluída não aceita mais ações.
    expect(removePiece(done, 'lime')).toBe(done);
  });
});
