import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import changelogMarkdown from '../../CHANGELOG.md?raw';
import { BOARD_COLS, BOARD_ROWS } from '../core/board';
import { parseChangelog } from '../core/changelog';
import type { Placement } from '../core/layout';
import { randomStart } from '../core/random';
import { Board } from '../ui/Board';
import { Controls } from '../ui/Controls';
import { HistoryPanel } from '../ui/HistoryPanel';
import { Panel } from '../ui/Panel';
import { RotateHint } from '../ui/RotateHint';
import { SettingsPanel } from '../ui/SettingsPanel';
import { loadHistory } from './history';
import { applyTheme, loadSettings, type Settings, saveSettings } from './settings';

const RELEASES = parseChangelog(changelogMarkdown);

type OpenPanel = 'settings' | 'history' | null;

export function App() {
  // O tabuleiro abre vazio; o botão aleatório coloca a peça inicial.
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);
  const history = useMemo(() => (openPanel === 'history' ? loadHistory() : []), [openPanel]);

  useEffect(() => {
    applyTheme(settings.theme);
    saveSettings(settings);
  }, [settings]);

  const updateSettings = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const closePanel = useCallback(() => setOpenPanel(null), []);

  return (
    <>
      <RotateHint />
      <main class="app">
        {/* Título só para leitores de tela: a tela é toda do tabuleiro. */}
        <h1 class="visually-hidden">IQ Puzzle</h1>
        <Board rows={BOARD_ROWS} cols={BOARD_COLS} placements={placements} />
        <Controls
          canClear={placements.length > 0}
          onClear={() => setPlacements([])}
          onRandom={() => setPlacements([randomStart(settings.randomPiece, Math.random)])}
          onHistory={() => setOpenPanel('history')}
          onSettings={() => setOpenPanel('settings')}
        />
      </main>

      {openPanel === 'settings' && (
        <Panel title="Configurações" onClose={closePanel}>
          <SettingsPanel
            theme={settings.theme}
            randomPiece={settings.randomPiece}
            onThemeChange={(theme) => updateSettings({ theme })}
            onRandomPieceChange={(randomPiece) => updateSettings({ randomPiece })}
            releases={RELEASES}
          />
        </Panel>
      )}
      {openPanel === 'history' && (
        <Panel title="Histórico" onClose={closePanel}>
          <HistoryPanel entries={history} />
        </Panel>
      )}
    </>
  );
}
