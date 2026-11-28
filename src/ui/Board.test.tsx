import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { Board } from './Board';

describe('<Board />', () => {
  it('renderiza um furo por célula', () => {
    const { container, getByRole } = render(<Board rows={2} cols={3} />);
    expect(getByRole('img').getAttribute('aria-label')).toBe('Tabuleiro 2 por 3');
    expect(container.querySelectorAll('circle')).toHaveLength(6);
  });
});
