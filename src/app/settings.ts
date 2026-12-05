import { PIECE_IDS } from '../core/pieces';
import type { RandomPieceChoice } from '../core/random';
import { readStored, writeStored } from './storage';

export type Theme = 'system' | 'light' | 'dark';

export type Settings = {
  /** Tema da interface. `system` segue a configuração do aparelho. */
  theme: Theme;
  /** Peça colocada pelo botão "Aleatório": uma específica ou qualquer uma. */
  randomPiece: RandomPieceChoice;
};

/** Por padrão, o botão aleatório usa a peça laranja (quadrada). */
export const DEFAULT_SETTINGS: Settings = { theme: 'system', randomPiece: 'orange' };

const KEY = 'iq-puzzle:settings';
const VERSION = 1;

const THEMES: readonly string[] = ['system', 'light', 'dark'];
const PIECE_CHOICES: readonly string[] = ['random', ...PIECE_IDS];

/** Lê as configurações salvas. Campos ausentes ou inválidos voltam ao padrão. */
export function loadSettings(): Settings {
  const stored = readStored(KEY, VERSION, (data) =>
    typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : undefined,
  );
  return {
    theme: THEMES.includes(stored?.theme as string)
      ? (stored?.theme as Theme)
      : DEFAULT_SETTINGS.theme,
    randomPiece: PIECE_CHOICES.includes(stored?.randomPiece as string)
      ? (stored?.randomPiece as RandomPieceChoice)
      : DEFAULT_SETTINGS.randomPiece,
  };
}

export function saveSettings(settings: Settings): void {
  writeStored(KEY, VERSION, settings);
}

/** Aplica o tema no `<html>`. Sem atributo, o CSS segue `prefers-color-scheme`. */
export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
}
