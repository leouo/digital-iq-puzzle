import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { rotatedOrientation, trayDefaultOrientation } from '../core/game';
import { PIECE_IDS } from '../core/pieces';
import { Tray } from './Tray';

const slotSizes = (container: Element) =>
  [...container.querySelectorAll<HTMLElement>('.tray__slot')].map(
    (li) => `${li.style.width}|${li.style.height}`,
  );

describe('<Tray />', () => {
  const all = PIECE_IDS.map((piece) => ({ piece, orientation: trayDefaultOrientation(piece) }));

  it('girar uma peça não muda o tamanho de nenhum lugar (nada se move)', () => {
    const before = slotSizes(render(<Tray pieces={all} />).container);
    const rotated = all.map((p) =>
      p.piece === 'lime' || p.piece === 'pink'
        ? { ...p, orientation: rotatedOrientation(p.piece, p.orientation) }
        : p,
    );
    const after = slotSizes(render(<Tray pieces={rotated} />).container);
    expect(after).toEqual(before);
  });

  it('peça colocada no tabuleiro deixa o lugar do mesmo tamanho', () => {
    const before = slotSizes(render(<Tray pieces={all} />).container);
    const without = all.filter((p) => p.piece !== 'green');
    const after = slotSizes(render(<Tray pieces={without} />).container);
    expect(after).toEqual(before);
  });

  it('peça girada mais larga que a coluna é reduzida para caber', () => {
    const lime = all.find((p) => p.piece === 'lime');
    if (!lime) throw new Error('sem verde-limão');
    const lying = {
      piece: 'lime' as const,
      orientation: rotatedOrientation('lime', lime.orientation),
    };
    const { container } = render(<Tray pieces={[lying]} />);
    const svg = container.querySelector<SVGSVGElement>('[data-piece="lime"]')?.ownerSVGElement;
    // Deitada tem 4 células de largura; a coluna tem 3.
    expect(svg?.style.width).toBe('calc(var(--tray-cell) * 3)');
  });
});
