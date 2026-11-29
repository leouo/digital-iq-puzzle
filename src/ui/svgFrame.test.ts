import { describe, expect, it } from 'vitest';
import { rotateVector, svgFrame } from './svgFrame';

const svgWith = (ctm: object | null, rect = { left: 10, top: 20, width: 200, height: 100 }) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 10');
  Object.assign(svg, {
    getScreenCTM: () => ctm,
    getBoundingClientRect: () => ({
      ...rect,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
    }),
  });
  return svg;
};

describe('svgFrame', () => {
  it('sem matriz, usa o retângulo e assume que não há giro', () => {
    const frame = svgFrame(svgWith(null));
    expect(frame.scale).toBe(10);
    expect(frame.angle).toBe(0);
    expect(frame.toLocal(30, 40)).toEqual({ x: 2, y: 2 });
  });

  it('com a área girada 90°, converte pontos da tela para o SVG', () => {
    // Tela = (600 - 10·y, 10·x): escala 10, girado 90° no sentido horário.
    const frame = svgFrame(svgWith({ a: 0, b: 10, c: -10, d: 0, e: 600, f: 0 }));
    expect(frame.scale).toBeCloseTo(10);
    expect(frame.angle).toBeCloseTo(90);
    const p = frame.toLocal(600 - 10 * 3, 10 * 7);
    expect(p.x).toBeCloseTo(7);
    expect(p.y).toBeCloseTo(3);
  });
});

describe('rotateVector', () => {
  it('gira no sentido horário da tela (y para baixo)', () => {
    const v = rotateVector(1, 0, 90);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(1);
  });
});
