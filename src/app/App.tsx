import { BOARD_COLS, BOARD_ROWS } from '../core/board';
import { Board } from '../ui/Board';

export function App() {
  return (
    <main class="app">
      <h1>IQ Puzzle</h1>
      <p class="subtitle">Em construção</p>
      <Board rows={BOARD_ROWS} cols={BOARD_COLS} />
    </main>
  );
}
