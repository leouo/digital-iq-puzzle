import { DiceIcon, HistoryIcon, SettingsIcon, TrashIcon } from './icons';

type ControlsProps = {
  canClear: boolean;
  onClear: () => void;
  onRandom: () => void;
  onHistory: () => void;
  onSettings: () => void;
};

/** Coluna de botões à direita do tabuleiro. */
export function Controls({ canClear, onClear, onRandom, onHistory, onSettings }: ControlsProps) {
  return (
    <nav class="controls" aria-label="Controles">
      <button
        type="button"
        class="control"
        onClick={onClear}
        disabled={!canClear}
        aria-label="Esvaziar tabuleiro"
        title="Esvaziar tabuleiro"
      >
        <TrashIcon />
      </button>
      <button
        type="button"
        class="control"
        onClick={onRandom}
        aria-label="Peça aleatória"
        title="Peça aleatória"
      >
        <DiceIcon />
      </button>
      <button
        type="button"
        class="control"
        onClick={onHistory}
        aria-label="Histórico"
        title="Histórico"
      >
        <HistoryIcon />
      </button>
      <button
        type="button"
        class="control"
        onClick={onSettings}
        aria-label="Configurações"
        title="Configurações"
      >
        <SettingsIcon />
      </button>
    </nav>
  );
}
