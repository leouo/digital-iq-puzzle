import { fireEvent, render } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { HistoryEntry } from '../core/history';
import { EXAMPLE_SOLUTION } from '../core/layout';
import { Controls } from './Controls';
import { HistoryPanel } from './HistoryPanel';
import { Modal } from './Modal';
import { SettingsPanel } from './SettingsPanel';

describe('<Controls />', () => {
  const handlers = () => ({
    onRotate: vi.fn(),
    onFlip: vi.fn(),
    onClear: vi.fn(),
    onRandom: vi.fn(),
    onHistory: vi.fn(),
    onSettings: vi.fn(),
  });

  it('dispara as ações e desabilita o que não se aplica', () => {
    const h = handlers();
    const { getByLabelText } = render(<Controls canClear={false} canTransform={false} {...h} />);
    for (const label of ['Esvaziar tabuleiro', 'Girar peça', 'Espelhar peça']) {
      expect((getByLabelText(label) as HTMLButtonElement).disabled).toBe(true);
    }
    fireEvent.click(getByLabelText('Peça aleatória'));
    fireEvent.click(getByLabelText('Histórico'));
    fireEvent.click(getByLabelText('Configurações'));
    expect(h.onRandom).toHaveBeenCalledOnce();
    expect(h.onHistory).toHaveBeenCalledOnce();
    expect(h.onSettings).toHaveBeenCalledOnce();
  });

  it('mostra girar e espelhar por último, destacados', () => {
    const { getAllByRole } = render(<Controls canClear canTransform {...handlers()} />);
    const buttons = getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Esvaziar tabuleiro',
      'Peça aleatória',
      'Histórico',
      'Configurações',
      'Girar peça',
      'Espelhar peça',
    ]);
    const primary = buttons.filter((b) => b.classList.contains('control--primary'));
    expect(primary.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Girar peça',
      'Espelhar peça',
    ]);
  });

  it('gira e espelha quando há peça selecionada', () => {
    const h = handlers();
    const { getByLabelText } = render(<Controls canClear canTransform {...h} />);
    fireEvent.click(getByLabelText('Girar peça'));
    fireEvent.click(getByLabelText('Espelhar peça'));
    expect(h.onRotate).toHaveBeenCalledOnce();
    expect(h.onFlip).toHaveBeenCalledOnce();
  });
});

describe('<Modal />', () => {
  it('é um diálogo em tela cheia com título, focado ao abrir, que fecha com Esc e com o ×', () => {
    const onClose = vi.fn();
    const { getByRole, getByLabelText } = render(
      <Modal title="Teste" onClose={onClose}>
        conteúdo
      </Modal>,
    );
    const dialog = getByRole('dialog', { name: 'Teste' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.classList.contains('modal')).toBe(true);
    expect(document.activeElement).toBe(dialog);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(getByLabelText('Fechar'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('com onBack, mostra "Voltar" no lugar do × e Esc volta em vez de fechar', () => {
    const onClose = vi.fn();
    const onBack = vi.fn();
    const { getByRole, queryByLabelText } = render(
      <Modal title="Teste" onClose={onClose} onBack={onBack}>
        detalhe
      </Modal>,
    );
    expect(queryByLabelText('Fechar')).toBeNull();
    const back = getByRole('button', { name: 'Voltar' });
    expect(back.closest('.modal__header')).not.toBeNull();
    fireEvent.click(back);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onBack).toHaveBeenCalledTimes(2);
    expect(onClose).not.toHaveBeenCalled();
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
    const { getByText } = render(
      <HistoryPanel entries={[]} selectedId={null} onSelect={vi.fn()} />,
    );
    expect(getByText(/Nenhum tabuleiro concluído ainda/)).toBeTruthy();
  });

  it('lista as partidas e pede para abrir uma ao tocar', () => {
    const onSelect = vi.fn();
    const { getByText, container } = render(
      <HistoryPanel entries={[entry]} selectedId={null} onSelect={onSelect} />,
    );
    fireEvent.click(getByText('2:05 · 1 movimento'));
    expect(onSelect).toHaveBeenCalledWith('1');
    expect(container.querySelector('.board--mini')).toBeNull();
  });

  it('mostra o detalhe com tabuleiro, tempo e movimentos, sem "Voltar" no conteúdo', () => {
    const { getByText, queryByRole, container } = render(
      <HistoryPanel entries={[entry]} selectedId="1" onSelect={vi.fn()} />,
    );
    expect(container.querySelectorAll('.board--mini .piece')).toHaveLength(12);
    expect(getByText('2:05')).toBeTruthy();
    expect(queryByRole('button', { name: 'Voltar' })).toBeNull();
  });
});
