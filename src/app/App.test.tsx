import { fireEvent, render } from '@testing-library/preact';
import { beforeEach, describe, expect, it } from 'vitest';
import { EXAMPLE_SOLUTION } from '../core/layout';
import { App } from './App';
import { addHistoryEntry } from './history';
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

  it('no detalhe do histórico, "Voltar" fica no cabeçalho e volta para a lista', () => {
    addHistoryEntry({
      id: 'h1',
      completedAt: '2026-11-28T15:30:00.000Z',
      durationMs: 125_000,
      moves: 30,
      layout: [...EXAMPLE_SOLUTION],
    });
    const { getByLabelText, getByText, getByRole, queryByRole, container } = render(<App />);
    fireEvent.click(getByLabelText('Histórico'));
    fireEvent.click(getByText('2:05 · 30 movimentos'));
    expect(container.querySelector('.board--mini')).not.toBeNull();
    expect(queryByRole('button', { name: 'Fechar' })).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Voltar' }));
    expect(container.querySelector('.board--mini')).toBeNull();
    expect(getByRole('button', { name: 'Fechar' })).toBeTruthy();
  });
});
