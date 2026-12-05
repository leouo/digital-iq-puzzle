import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import changelogMarkdown from '../../CHANGELOG.md?raw';
import { parseChangelog } from '../core/changelog';
import {
  flipPiece,
  type GameState,
  newGame,
  type Pose,
  placePiece,
  removePiece,
  rotatePiece,
  toLayout,
} from '../core/game';
import type { PieceId } from '../core/pieces';
import { randomStart } from '../core/random';
import { CompletionCard } from '../ui/CompletionCard';
import { Controls } from '../ui/Controls';
import { DebugPanel } from '../ui/DebugPanel';
import { GameArea } from '../ui/GameArea';
import { HistoryPanel } from '../ui/HistoryPanel';
import { Modal } from '../ui/Modal';
import { Onboarding } from '../ui/Onboarding';
import { SharedDefs } from '../ui/PieceShape';
import { SettingsPanel } from '../ui/SettingsPanel';
import { installTapHaptics, playHaptic, setHapticsEnabled } from './haptics';
import { addHistoryEntry, loadHistory } from './history';
import { hasSeenOnboarding, markOnboardingSeen } from './onboarding';
import { applyTheme, loadSettings, type Settings, saveSettings } from './settings';

const RELEASES = parseChangelog(changelogMarkdown);

/** Tela aberta por cima do jogo (modal em tela cheia), se houver. */
type OpenScreen = 'settings' | 'history' | 'onboarding' | null;

export function App() {
  // O tabuleiro abre vazio, com todas as peças na coluna à esquerda.
  const [game, setGame] = useState<GameState>(() => newGame());
  const [selected, setSelected] = useState<PieceId | null>(null);
  const [shake, setShake] = useState<PieceId | null>(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  // Na primeira abertura (ou depois de uma revisão do tutorial), o "Como jogar" abre sozinho.
  const [openScreen, setOpenScreen] = useState<OpenScreen>(() =>
    hasSeenOnboarding() ? null : 'onboarding',
  );
  const history = useMemo(() => (openScreen === 'history' ? loadHistory() : []), [openScreen]);
  const recorded = useRef<number | null>(null);

  useEffect(() => {
    applyTheme(settings.theme);
    setHapticsEnabled(settings.haptics);
    saveSettings(settings);
  }, [settings]);

  // Vibração ao tocar em qualquer botão (jogo, histórico, configurações e tutorial).
  useEffect(() => installTapHaptics(), []);

  // Tabuleiro completo: registra no histórico (uma vez por partida) e mostra o aviso.
  useEffect(() => {
    const { completedAt, startedAt } = game;
    if (completedAt === null || recorded.current === completedAt) return;
    recorded.current = completedAt;
    addHistoryEntry({
      id: `${completedAt}-${Math.random().toString(36).slice(2, 8)}`,
      completedAt: new Date(completedAt).toISOString(),
      durationMs: completedAt - (startedAt ?? completedAt),
      moves: game.moves,
      layout: toLayout(game),
    });
    setSelected(null);
    setShowCompletion(true);
  }, [game]);

  const updateSettings = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const closeScreen = useCallback(() => setOpenScreen(null), []);
  // Fechar o tutorial de qualquer jeito (×, Esc ou "Jogar") conta como visto.
  const closeOnboarding = useCallback(() => {
    markOnboardingSeen();
    setOpenScreen(null);
  }, []);

  const startGame = (next: GameState) => {
    setGame(next);
    setSelected(null);
    setShowCompletion(false);
  };

  const flashShake = (piece: PieceId) => {
    setShake(piece);
    window.setTimeout(() => setShake((s) => (s === piece ? null : s)), 400);
  };

  /** Gira ou espelha; no tabuleiro sem espaço para a nova orientação, a peça "treme". */
  const transform = (piece: PieceId, action: typeof rotatePiece) => {
    const next = action(game, piece, Date.now());
    if (next === game && game.poses[piece]) flashShake(piece);
    setGame(next);
  };

  const canTransform = selected !== null && selected !== game.locked && game.completedAt === null;

  return (
    <>
      <SharedDefs />
      <DebugPanel />
      {/* Com uma tela aberta, o jogo fica inerte (sem foco nem leitura por trás do modal). */}
      <main class="app" inert={openScreen !== null}>
        {/* Título só para leitores de tela: a tela é toda do tabuleiro. */}
        <h1 class="visually-hidden">IQ Puzzle</h1>
        <GameArea
          game={game}
          selected={selected}
          shake={shake}
          onPlace={(piece: PieceId, pose: Pose) => {
            const next = placePiece(game, piece, pose, Date.now());
            if (next !== game) playHaptic('place');
            setGame(next);
            setSelected(piece);
          }}
          onRemove={(piece) => {
            playHaptic('remove');
            setGame(removePiece(game, piece));
            setSelected(piece);
          }}
          onTap={(piece) => {
            setSelected(piece);
            transform(piece, rotatePiece);
          }}
          onLockedTap={flashShake}
          onPreviewFits={() => playHaptic('preview')}
        />
        <Controls
          canTransform={canTransform}
          onRotate={() => selected && transform(selected, rotatePiece)}
          onFlip={() => selected && transform(selected, flipPiece)}
          canClear={Object.keys(game.poses).length > 0}
          onClear={() => startGame(newGame())}
          onRandom={() => startGame(newGame(randomStart(settings.randomPiece, Math.random)))}
          onHistory={() => setOpenScreen('history')}
          onSettings={() => setOpenScreen('settings')}
        />
        {showCompletion && game.completedAt !== null && (
          <CompletionCard
            durationMs={game.completedAt - (game.startedAt ?? game.completedAt)}
            moves={game.moves}
            onNewGame={() => startGame(newGame(randomStart(settings.randomPiece, Math.random)))}
            onClose={() => setShowCompletion(false)}
          />
        )}
      </main>

      {openScreen === 'settings' && (
        <Modal title="Configurações" onClose={closeScreen}>
          <SettingsPanel
            theme={settings.theme}
            randomPiece={settings.randomPiece}
            onThemeChange={(theme) => updateSettings({ theme })}
            onRandomPieceChange={(randomPiece) => updateSettings({ randomPiece })}
            haptics={settings.haptics}
            onHapticsChange={(haptics) => {
              // Ao religar, o próprio toque já vibra, confirmando que voltou.
              if (haptics) {
                setHapticsEnabled(true);
                playHaptic('tap');
              }
              updateSettings({ haptics });
            }}
            releases={RELEASES}
            onShowHelp={() => setOpenScreen('onboarding')}
          />
        </Modal>
      )}
      {openScreen === 'history' && (
        <Modal title="Histórico" onClose={closeScreen}>
          <HistoryPanel entries={history} />
        </Modal>
      )}
      {openScreen === 'onboarding' && (
        <Modal title="Como jogar" onClose={closeOnboarding}>
          <Onboarding onFinish={closeOnboarding} />
        </Modal>
      )}
    </>
  );
}
