import { formatDuration } from '../core/history';

type CompletionCardProps = {
  durationMs: number;
  moves: number;
  onNewGame: () => void;
  onClose: () => void;
};

/** Aviso de tabuleiro completo, por cima do jogo, sem esconder o tabuleiro montado. */
export function CompletionCard({ durationMs, moves, onNewGame, onClose }: CompletionCardProps) {
  return (
    <div class="completion" role="status">
      <p class="completion__title">Tabuleiro completo!</p>
      <p class="completion__stats">
        {`${formatDuration(durationMs)} · ${moves} ${moves === 1 ? 'movimento' : 'movimentos'}`}
      </p>
      <div class="completion__actions">
        <button type="button" class="pill-button pill-button--primary" onClick={onNewGame}>
          Nova partida
        </button>
        <button type="button" class="pill-button" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  );
}
