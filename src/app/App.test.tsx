import { fireEvent, render } from '@testing-library/preact';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { saveSettings } from './settings';

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('<App />', () => {
  it('abre vazio, coloca uma peça com o aleatório e esvazia', () => {
    const { container, getByLabelText } = render(<App />);
    const pieces = () => container.querySelectorAll('.board .piece');
    expect(pieces()).toHaveLength(0);
    expect(container.querySelectorAll('.tray .piece')).toHaveLength(12);

    fireEvent.click(getByLabelText('Peça aleatória'));
    expect(pieces()).toHaveLength(1);

    fireEvent.click(getByLabelText('Esvaziar tabuleiro'));
    expect(pieces()).toHaveLength(0);
  });

  it('usa a peça escolhida nas configurações', () => {
    saveSettings({ theme: 'system', randomPiece: 'purple' });
    const { container, getByLabelText } = render(<App />);
    fireEvent.click(getByLabelText('Peça aleatória'));
    expect(container.querySelector('.board .piece')?.getAttribute('data-piece')).toBe('purple');
  });

  it('abre as configurações, aplica o tema e mostra a versão do changelog', () => {
    const { getByLabelText, getByRole, queryByRole } = render(<App />);
    fireEvent.click(getByLabelText('Configurações'));
    expect(getByRole('dialog', { name: 'Configurações' })).toBeTruthy();
    expect(document.querySelector('main')?.hasAttribute('inert')).toBe(true);
    fireEvent.click(getByLabelText('Escuro'));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(getByRole('heading', { name: /Novidades\s*Versão \d+\.\d+\.\d+/ })).toBeTruthy();
    fireEvent.click(getByLabelText('Fechar'));
    expect(queryByRole('dialog')).toBeNull();
    expect(document.querySelector('main')?.hasAttribute('inert')).toBe(false);
  });

  it('abre o histórico vazio', () => {
    const { getByLabelText, getByText } = render(<App />);
    fireEvent.click(getByLabelText('Histórico'));
    expect(getByText(/Nenhum tabuleiro concluído ainda/)).toBeTruthy();
  });
});
