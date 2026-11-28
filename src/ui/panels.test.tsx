import { fireEvent, render } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { HistoryEntry } from '../core/history';
import { EXAMPLE_SOLUTION } from '../core/layout';
import { Controls } from './Controls';
import { HistoryPanel } from './HistoryPanel';
import { Panel } from './Panel';
import { SettingsPanel } from './SettingsPanel';

describe('<Controls />', () => {
  it('dispara as ações e desabilita "esvaziar" com o tabuleiro vazio', () => {
    const handlers = {
      onClear: vi.fn(),
      onRandom: vi.fn(),
      onHistory: vi.fn(),
      onSettings: vi.fn(),
    };
    const { getByLabelText } = render(<Controls canClear={false} {...handlers} />);
    expect((getByLabelText('Esvaziar tabuleiro') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(getByLabelText('Peça aleatória'));
    fireEvent.click(getByLabelText('Histórico'));
    fireEvent.click(getByLabelText('Configurações'));
    expect(handlers.onRandom).toHaveBeenCalledOnce();
    expect(handlers.onHistory).toHaveBeenCalledOnce();
    expect(handlers.onSettings).toHaveBeenCalledOnce();
  });
});

describe('<Panel />', () => {
  it('é um diálogo com título e fecha com Esc, com o botão × e tocando fora', () => {
    const onClose = vi.fn();
    const { getByRole, getByLabelText, container } = render(
      <Panel title="Teste" onClose={onClose}>
        conteúdo
      </Panel>,
    );
    expect(getByRole('dialog').getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(getByRole('dialog'));
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(getByLabelText('Fechar'));
    const backdrop = container.querySelector('.panel-backdrop');
    if (backdrop) fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe('<SettingsPanel />', () => {
  const releases = [
    {
      version: '0.2.0',
      date: '2026-11-29',
      sections: [{ title: 'Novidades', items: ['Botão aleatório.'] }],
    },
  ];

  it('altera peça e tema, e mostra a versão e as novidades', () => {
    const onThemeChange = vi.fn();
    const onRandomPieceChange = vi.fn();
    const { getByLabelText, getByText } = render(
      <SettingsPanel
        theme="system"
        randomPiece="random"
        onThemeChange={onThemeChange}
        onRandomPieceChange={onRandomPieceChange}
        releases={releases}
      />,
    );
    expect((getByLabelText('Qualquer peça') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(getByLabelText('Peça vermelha'));
    expect(onRandomPieceChange).toHaveBeenCalledWith('red');
    fireEvent.click(getByLabelText('Claro'));
    expect(onThemeChange).toHaveBeenCalledWith('light');
    expect(getByText('Botão aleatório.')).toBeTruthy();
    expect(getByText('Versão 0.2.0', { selector: '.setting__badge' })).toBeTruthy();
  });
});

describe('<HistoryPanel />', () => {
  const entry: HistoryEntry = {
    id: '1',
    completedAt: '2026-11-28T15:30:00.000Z',
    durationMs: 125_000,
    moves: 1,
    layout: [...EXAMPLE_SOLUTION],
  };

  it('mostra um aviso quando não há partidas', () => {
    const { getByText } = render(<HistoryPanel entries={[]} />);
    expect(getByText(/Nenhum tabuleiro concluído ainda/)).toBeTruthy();
  });

  it('lista as partidas e abre o detalhe com tabuleiro, tempo e movimentos', () => {
    const { getByText, getByRole, container } = render(<HistoryPanel entries={[entry]} />);
    fireEvent.click(getByText('2:05 · 1 movimento'));
    expect(container.querySelectorAll('.board--mini .piece')).toHaveLength(12);
    expect(getByText('2:05')).toBeTruthy();
    fireEvent.click(getByRole('button', { name: 'Voltar' }));
    expect(container.querySelector('.board--mini')).toBeNull();
  });
});
