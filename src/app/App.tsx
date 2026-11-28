import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import changelogMarkdown from '../../CHANGELOG.md?raw';
import { BOARD_COLS, BOARD_ROWS } from '../core/board';
import { parseChangelog } from '../core/changelog';
import type { Placement } from '../core/layout';
import { randomStart } from '../core/random';
import { Board } from '../ui/Board';
import { Controls } from '../ui/Controls';
import { HistoryPanel } from '../ui/HistoryPanel';
import { Modal } from '../ui/Modal';
import { RotateHint } from '../ui/RotateHint';
import { SettingsPanel } from '../ui/SettingsPanel';
import { loadHistory } from './history';
import { applyTheme, loadSettings, type Settings, saveSettings } from './settings';

const RELEASES = parseChangelog(changelogMarkdown);

/** Tela aberta por cima do jogo (modal em tela cheia), se houver. */
type OpenScreen = 'settings' | 'history' | null;

export function App() {
  // O tabuleiro abre vazio; o botão aleatório coloca a peça inicial.
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [openScreen, setOpenScreen] = useState<OpenScreen>(null);
  const history = useMemo(() => (openScreen === 'history' ? loadHistory() : []), [openScreen]);

  useEffect(() => {
    applyTheme(settings.theme);
    saveSettings(settings);
  }, [settings]);

  const updateSettings = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const closeScreen = useCallback(() => setOpenScreen(null), []);

  return (
    <>
      <RotateHint />
      {/* Com uma tela aberta, o jogo fica inerte (sem foco nem leitura por trás do modal). */}
      <main class="app" inert={openScreen !== null}>
        {/* Título só para leitores de tela: a tela é toda do tabuleiro. */}
        <h1 class="visually-hidden">IQ Puzzle</h1>
        <Board rows={BOARD_ROWS} cols={BOARD_COLS} placements={placements} />
        <Controls
          canClear={placements.length > 0}
          onClear={() => setPlacements([])}
          onRandom={() => setPlacements([randomStart(settings.randomPiece, Math.random)])}
          onHistory={() => setOpenScreen('history')}
          onSettings={() => setOpenScreen('settings')}
        />
      </main>

      {openScreen === 'settings' && (
        <Modal title="Configurações" onClose={closeScreen}>
          <SettingsPanel
            theme={settings.theme}
            randomPiece={settings.randomPiece}
            onThemeChange={(theme) => updateSettings({ theme })}
            onRandomPieceChange={(randomPiece) => updateSettings({ randomPiece })}
            releases={RELEASES}
          />
        </Modal>
      )}
      {openScreen === 'history' && (
        <Modal title="Histórico" onClose={closeScreen}>
          <HistoryPanel entries={history} />
        </Modal>
      )}
    </>
  );
}
