import { fireEvent, render, within } from '@testing-library/preact';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { hasSeenOnboarding, markOnboardingSeen } from './onboarding';
import { saveSettings } from './settings';

beforeEach(() => {
  localStorage.clear();
  // A maioria dos testes começa no jogo, sem o tutorial da primeira abertura.
  markOnboardingSeen();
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

  it('usa a peça laranja no aleatório por padrão', () => {
    const { container, getByLabelText } = render(<App />);
    fireEvent.click(getByLabelText('Peça aleatória'));
    expect(container.querySelector('.board .piece')?.getAttribute('data-piece')).toBe('orange');
  });

  it('usa a peça escolhida nas configurações', () => {
    saveSettings({ theme: 'system', randomPiece: 'purple', haptics: true });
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

  it('abre o "Como jogar" na primeira vez e não abre de novo depois de fechado', () => {
    localStorage.clear();
    const first = render(<App />);
    expect(first.getByRole('dialog', { name: 'Como jogar' })).toBeTruthy();
    expect(document.querySelector('main')?.hasAttribute('inert')).toBe(true);
    fireEvent.click(first.getByLabelText('Fechar'));
    expect(first.queryByRole('dialog')).toBeNull();
    expect(hasSeenOnboarding()).toBe(true);
    first.unmount();

    const again = render(<App />);
    expect(again.queryByRole('dialog')).toBeNull();
  });

  it('reabre o "Como jogar" pelas configurações, sem botão nos controles', () => {
    const { getByLabelText, getByRole, queryByLabelText } = render(<App />);
    expect(queryByLabelText('Como jogar')).toBeNull();
    fireEvent.click(getByLabelText('Configurações'));
    const settings = getByRole('dialog', { name: 'Configurações' });
    fireEvent.click(within(settings).getByRole('button', { name: /Como jogar/ }));
    expect(getByRole('dialog', { name: 'Como jogar' })).toBeTruthy();
  });
});
