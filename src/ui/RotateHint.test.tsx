import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { RotateHint } from './RotateHint';

describe('<RotateHint />', () => {
  it('pede para girar o celular', () => {
    const { getByRole } = render(<RotateHint />);
    expect(getByRole('alert').textContent).toContain('Gire o celular para jogar');
  });
});
