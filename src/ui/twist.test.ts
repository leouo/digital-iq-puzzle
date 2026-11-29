import { describe, expect, it } from 'vitest';
import { rotatedOrientation, shapeSize, trayDefaultOrientation } from '../core/game';
import { handOver, turnGrab, twistTurns } from './GameArea';

describe('twistTurns', () => {
  it.each([
    [0, 0],
    [44, 0],
    [46, 1],
    [-46, -1],
    [130, 1],
    [140, 2],
    [-200, -2],
  ])('%i° → %i quartos de volta', (angle, turns) => {
    expect(twistTurns(angle)).toBe(turns + 0);
  });
});

describe('turnGrab', () => {
  const lime = { piece: 'lime' as const, orientation: trayDefaultOrientation('lime') };

  it('1 quarto horário: troca altura e largura e o ponto pego acompanha', () => {
    // Verde-limão em pé (4 × 1), pega no centro da 1ª bola (0,5; 0,5).
    expect(shapeSize('lime', lime.orientation)).toEqual({ rows: 4, cols: 1 });
    const turned = turnGrab({ ...lime, grabRow: 0.5, grabCol: 0.5 }, 1);
    expect(turned.orientation).toBe(rotatedOrientation('lime', lime.orientation));
    expect(shapeSize('lime', turned.orientation)).toEqual({ rows: 1, cols: 4 });
    // Girando 90° horário, a 1ª bola (topo) vai para a direita: coluna 3,5.
    expect(turned).toMatchObject({ grabRow: 0.5, grabCol: 3.5 });
  });

  it('anti-horário e 4 quartos voltam ao início', () => {
    const start = { ...lime, grabRow: 1.5, grabCol: 0.5 };
    const back = turnGrab({ ...lime, ...turnGrab(start, -1) }, 1);
    expect(back).toEqual({ orientation: start.orientation, grabRow: 1.5, grabCol: 0.5 });
    expect(turnGrab(start, 4)).toEqual({
      orientation: start.orientation,
      grabRow: 1.5,
      grabCol: 0.5,
    });
  });
});

describe('handOver', () => {
  it('troca o dedo sem mover a peça na tela, mesmo girada', () => {
    const size = 50;
    const angle = 30;
    const d = { x: 100, y: 200, grabRow: 0.5, grabCol: 0.5 };
    // Posição na tela do canto (0, 0) da peça: apoio + giro(-ponto pego × tamanho).
    const corner = (p: typeof d, liftPx: number) => {
      const r = (angle * Math.PI) / 180;
      const vx = -p.grabCol * size;
      const vy = -p.grabRow * size;
      return {
        x: p.x + vx * Math.cos(r) - vy * Math.sin(r),
        y: p.y - liftPx + vx * Math.sin(r) + vy * Math.cos(r),
      };
    };
    const before = corner(d, 40);
    const after = handOver(d, 180, 260, size, angle, 40);
    const moved = corner(after, 0);
    expect(moved.x).toBeCloseTo(before.x, 6);
    expect(moved.y).toBeCloseTo(before.y, 6);
  });
});
