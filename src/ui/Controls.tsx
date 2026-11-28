import type { ComponentChildren } from 'preact';
import { DiceIcon, FlipIcon, HistoryIcon, RotateIcon, SettingsIcon, TrashIcon } from './icons';

type ControlsProps = {
  canClear: boolean;
  /** Há uma peça selecionada que pode ser girada/espelhada. */
  canTransform: boolean;
  onRotate: () => void;
  onFlip: () => void;
  onClear: () => void;
  onRandom: () => void;
  onHistory: () => void;
  onSettings: () => void;
};

function ControlButton({
  label,
  onClick,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ComponentChildren;
}) {
  return (
    <button
      type="button"
      class="control"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}

/**
 * Coluna de botões à direita do tabuleiro: girar e espelhar a peça selecionada (a última tocada)
 * e as ações gerais.
 */
export function Controls({
  canClear,
  canTransform,
  onRotate,
  onFlip,
  onClear,
  onRandom,
  onHistory,
  onSettings,
}: ControlsProps) {
  return (
    <nav class="controls" aria-label="Controles">
      <ControlButton label="Girar peça" onClick={onRotate} disabled={!canTransform}>
        <RotateIcon />
      </ControlButton>
      <ControlButton label="Espelhar peça" onClick={onFlip} disabled={!canTransform}>
        <FlipIcon />
      </ControlButton>
      <hr class="controls__divider" />
      <ControlButton label="Esvaziar tabuleiro" onClick={onClear} disabled={!canClear}>
        <TrashIcon />
      </ControlButton>
      <ControlButton label="Peça aleatória" onClick={onRandom}>
        <DiceIcon />
      </ControlButton>
      <ControlButton label="Histórico" onClick={onHistory}>
        <HistoryIcon />
      </ControlButton>
      <ControlButton label="Configurações" onClick={onSettings}>
        <SettingsIcon />
      </ControlButton>
    </nav>
  );
}
