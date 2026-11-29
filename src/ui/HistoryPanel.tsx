import { BOARD_COLS, BOARD_ROWS } from '../core/board';
import { formatDuration, type HistoryEntry } from '../core/history';
import { parseLayout } from '../core/layout';
import { Board } from './Board';

type HistoryPanelProps = {
  entries: readonly HistoryEntry[];
  /** Registro aberto no detalhe (controlado por quem renderiza, que mostra "Voltar" no cabeçalho). */
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const movesLabel = (moves: number) => `${moves} ${moves === 1 ? 'movimento' : 'movimentos'}`;

/**
 * Lista de partidas concluídas; ao tocar numa, mostra o tabuleiro final, o tempo e os movimentos.
 * O "Voltar" do detalhe fica no cabeçalho do modal (ver `Modal` → `onBack`).
 */
export function HistoryPanel({ entries, selectedId, onSelect }: HistoryPanelProps) {
  const selected = entries.find((e) => e.id === selectedId);

  if (selected) {
    let placements: ReturnType<typeof parseLayout> = [];
    try {
      placements = parseLayout(selected.layout);
    } catch {
      // Registro antigo ou corrompido: mostra só os dados, com o tabuleiro vazio.
    }
    return (
      <div class="history-detail">
        <Board rows={BOARD_ROWS} cols={BOARD_COLS} placements={placements} class="board--mini" />
        <dl class="stats">
          <div>
            <dt>Concluído em</dt>
            <dd>{dateFormat.format(new Date(selected.completedAt))}</dd>
          </div>
          <div>
            <dt>Tempo</dt>
            <dd>{formatDuration(selected.durationMs)}</dd>
          </div>
          <div>
            <dt>Movimentos</dt>
            <dd>{selected.moves}</dd>
          </div>
        </dl>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <p class="muted empty">
        Nenhum tabuleiro concluído ainda. Quando você completar um, ele aparece aqui com o tempo e
        os movimentos.
      </p>
    );
  }

  return (
    <ul class="history-list">
      {entries.map((entry) => (
        <li key={entry.id}>
          <button type="button" class="history-item" onClick={() => onSelect(entry.id)}>
            <span>{dateFormat.format(new Date(entry.completedAt))}</span>
            <span class="muted">
              {`${formatDuration(entry.durationMs)} · ${movesLabel(entry.moves)}`}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
