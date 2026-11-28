import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { BOARD_COLS, BOARD_ROWS } from '../core/board';
import { EXAMPLE_SOLUTION, parseLayout } from '../core/layout';
import { Board } from './Board';

describe('<Board />', () => {
  it('renderiza um buraco por célula, separando laterais e centro', () => {
    const { container, getByLabelText } = render(<Board rows={BOARD_ROWS} cols={BOARD_COLS} />);
    expect(getByLabelText('Tabuleiro 5 por 11')).toBeTruthy();
    expect(container.querySelectorAll('.board__hole--center')).toHaveLength(5 * 5);
    expect(container.querySelectorAll('.board__hole--side')).toHaveLength(5 * 6);
    expect(container.querySelectorAll('.piece')).toHaveLength(0);
  });

  it('renderiza as peças com uma bola por célula', () => {
    const { container } = render(
      <Board rows={BOARD_ROWS} cols={BOARD_COLS} placements={parseLayout(EXAMPLE_SOLUTION)} />,
    );
    expect(container.querySelectorAll('.piece')).toHaveLength(12);
    expect(container.querySelectorAll('.piece circle')).toHaveLength(55);
    const yellow = container.querySelector('[data-piece="yellow"]');
    if (!yellow) throw new Error('peça amarela não encontrada');
    expect(yellow.querySelector('title')?.textContent).toBe('Peça amarela');
    expect(yellow.querySelectorAll('circle')).toHaveLength(3);
    expect(yellow.querySelectorAll('line')).toHaveLength(2);
  });
});
