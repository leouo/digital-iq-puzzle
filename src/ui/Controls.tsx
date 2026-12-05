import type { ComponentChildren } from 'preact';
import {
  DiceIcon,
  FlipIcon,
  HelpIcon,
  HistoryIcon,
  RotateIcon,
  SettingsIcon,
  TrashIcon,
} from './icons';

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
  /** Abre o "Como jogar". */
  onHelp: () => void;
};

function ControlButton({
  label,
  onClick,
  disabled = false,
  primary = false,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Botão essencial (girar/espelhar), com as cores invertidas. */
  primary?: boolean;
  children: ComponentChildren;
}) {
  return (
    <button
      type="button"
      class={primary ? 'control control--primary' : 'control'}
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
 * Coluna de botões à direita do tabuleiro: as ações gerais em cima e, embaixo, separados e com as
 * cores invertidas, girar e espelhar a peça selecionada (a última tocada).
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
  onHelp,
}: ControlsProps) {
  return (
    <nav class="controls" aria-label="Controles">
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
      <ControlButton label="Como jogar" onClick={onHelp}>
        <HelpIcon />
      </ControlButton>
      <hr class="controls__divider" />
      <ControlButton label="Girar peça" onClick={onRotate} disabled={!canTransform} primary>
        <RotateIcon />
      </ControlButton>
      <ControlButton label="Espelhar peça" onClick={onFlip} disabled={!canTransform} primary>
        <FlipIcon />
      </ControlButton>
    </nav>
  );
}
