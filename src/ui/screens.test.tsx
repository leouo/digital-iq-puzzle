import { fireEvent, render } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { HistoryEntry } from '../core/history';
import { EXAMPLE_SOLUTION } from '../core/layout';
import { Controls } from './Controls';
import { HistoryPanel } from './HistoryPanel';
import { Modal } from './Modal';
import { ONBOARDING_STEPS, Onboarding } from './Onboarding';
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
});

describe('<SettingsPanel />', () => {
  const releases = [
    {
      version: '0.2.0',
      date: '2026-11-29',
      sections: [{ title: 'Novidades', items: ['Botão aleatório.'] }],
    },
  ];

  it('altera peça, tema e resposta tátil, e mostra a versão e as novidades', () => {
    const onThemeChange = vi.fn();
    const onRandomPieceChange = vi.fn();
    const onHapticsChange = vi.fn();
    const onShowHelp = vi.fn();
    const { getByLabelText, getByRole, getByText } = render(
      <SettingsPanel
        theme="system"
        randomPiece="random"
        onThemeChange={onThemeChange}
        onRandomPieceChange={onRandomPieceChange}
        haptics
        onHapticsChange={onHapticsChange}
        releases={releases}
        onShowHelp={onShowHelp}
      />,
    );
    fireEvent.click(getByRole('button', { name: /Como jogar/ }));
    expect(onShowHelp).toHaveBeenCalledOnce();
    expect((getByLabelText('Qualquer peça') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(getByLabelText('Peça vermelha'));
    expect(onRandomPieceChange).toHaveBeenCalledWith('red');
    fireEvent.click(getByLabelText('Claro'));
    expect(onThemeChange).toHaveBeenCalledWith('light');
    expect((getByLabelText('Ligada') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(getByLabelText('Desligada'));
    expect(onHapticsChange).toHaveBeenCalledWith(false);
    expect(getByText('Botão aleatório.')).toBeTruthy();
    expect(getByText('Versão 0.2.0', { selector: '.setting__badge' })).toBeTruthy();
  });
});

describe('<Onboarding />', () => {
  it('avança e volta pelos passos, com botões e setas, e termina no último', () => {
    const onFinish = vi.fn();
    const { getByRole, getByText, queryByRole } = render(<Onboarding onFinish={onFinish} />);
    const total = ONBOARDING_STEPS.length;
    expect(getByText(`Passo 1 de ${total}`)).toBeTruthy();
    expect((getByRole('button', { name: 'Voltar' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(getByRole('button', { name: 'Próximo' }));
    expect(getByRole('heading', { name: 'Gire e arraste para encaixar' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(getByText(`Passo 3 de ${total}`)).toBeTruthy();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    fireEvent.click(getByRole('button', { name: 'Voltar' }));
    expect(getByText(`Passo 1 de ${total}`)).toBeTruthy();

    for (let i = 1; i < total; i++) fireEvent.click(getByRole('button', { name: 'Próximo' }));
    expect(getByText(`Passo ${total} de ${total}`)).toBeTruthy();
    expect(queryByRole('button', { name: 'Próximo' })).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Jogar' }));
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('troca de passo deslizando o dedo para os lados, mas não com toque curto ou rolagem', () => {
    const { container, getByText } = render(<Onboarding onFinish={vi.fn()} />);
    const area = container.querySelector('.onboarding') as HTMLElement;
    const total = ONBOARDING_STEPS.length;
    const drag = (from: [number, number], to: [number, number]) => {
      const base = { pointerId: 1, isPrimary: true, button: 0 };
      fireEvent.pointerDown(area, { ...base, clientX: from[0], clientY: from[1] });
      fireEvent.pointerMove(area, { ...base, clientX: to[0], clientY: to[1] });
      fireEvent.pointerUp(area, { ...base, clientX: to[0], clientY: to[1] });
    };

    drag([300, 200], [150, 205]); // para a esquerda: próximo
    expect(getByText(`Passo 2 de ${total}`)).toBeTruthy();
    drag([100, 200], [260, 190]); // para a direita: anterior
    expect(getByText(`Passo 1 de ${total}`)).toBeTruthy();
    drag([100, 200], [260, 190]); // já no primeiro: não sai do lugar
    expect(getByText(`Passo 1 de ${total}`)).toBeTruthy();
    drag([300, 200], [295, 200]); // toque curto
    drag([300, 100], [260, 400]); // rolagem vertical
    expect(getByText(`Passo 1 de ${total}`)).toBeTruthy();
  });

  it('cada passo tem uma ilustração', () => {
    const { container, getByRole } = render(<Onboarding onFinish={vi.fn()} />);
    for (const step of ONBOARDING_STEPS) {
      expect(getByRole('heading', { name: step.title })).toBeTruthy();
      expect(container.querySelector('.onboarding__art svg')).toBeTruthy();
      fireEvent.keyDown(document, { key: 'ArrowRight' });
    }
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

  it('lista cada partida já com o tabuleiro resolvido, a data, o tempo e os movimentos', () => {
    const second = { ...entry, id: '2', durationMs: 64_000, moves: 12 };
    const { getByText, container, queryByRole } = render(
      <HistoryPanel entries={[entry, second]} />,
    );
    const cards = container.querySelectorAll('.history-card');
    expect(cards).toHaveLength(2);
    expect(cards[0]?.querySelectorAll('.board--mini .piece')).toHaveLength(12);
    expect(getByText('2:05')).toBeTruthy();
    expect(getByText('1:04')).toBeTruthy();
    expect(getByText('12')).toBeTruthy();
    // Sem tela de detalhe: nada para tocar nem "Voltar".
    expect(queryByRole('button')).toBeNull();
  });
});
