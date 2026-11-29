import { BOARD_COLS, BOARD_ROWS } from '../core/board';
import { formatDuration, type HistoryEntry } from '../core/history';
import { parseLayout } from '../core/layout';
import { Board } from './Board';

type HistoryPanelProps = { entries: readonly HistoryEntry[] };

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Peças do tabuleiro final; registro antigo ou corrompido mostra o tabuleiro vazio. */
function finalPlacements(entry: HistoryEntry) {
  try {
    return parseLayout(entry.layout);
  } catch {
    return [];
  }
}

/**
 * Partidas concluídas, da mais recente para a mais antiga. Cada uma já mostra o tabuleiro
 * resolvido em miniatura, a data, o tempo e os movimentos (sem tela de detalhe).
 */
export function HistoryPanel({ entries }: HistoryPanelProps) {
  if (entries.length === 0) {
    return (
      <p class="muted empty">
        Nenhum tabuleiro concluído ainda. Quando você completar um, ele aparece aqui com o tempo e
        os movimentos.
      </p>
    );
  }

  return (
    <ol class="history-list">
      {entries.map((entry) => (
        <li key={entry.id} class="history-card">
          <Board
            rows={BOARD_ROWS}
            cols={BOARD_COLS}
            placements={finalPlacements(entry)}
            class="board--mini"
          />
          <dl class="stats">
            <div>
              <dt>Concluído em</dt>
              <dd>{dateFormat.format(new Date(entry.completedAt))}</dd>
            </div>
            <div>
              <dt>Tempo</dt>
              <dd>{formatDuration(entry.durationMs)}</dd>
            </div>
            <div>
              <dt>Movimentos</dt>
              <dd>{entry.moves}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}
