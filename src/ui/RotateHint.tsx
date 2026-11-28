/**
 * Aviso exibido em celulares na vertical: o jogo só é jogado na horizontal.
 * A visibilidade é controlada só por CSS (`.rotate-hint` em styles.css), sem JS.
 */
export function RotateHint() {
  return (
    <div class="rotate-hint" role="alert">
      <svg class="rotate-hint__icon" viewBox="0 0 48 48" aria-hidden="true">
        <rect x="15" y="6" width="18" height="36" rx="3.5" />
        <line x1="21" y1="37" x2="27" y2="37" />
      </svg>
      <p>Gire o celular para jogar</p>
    </div>
  );
}
