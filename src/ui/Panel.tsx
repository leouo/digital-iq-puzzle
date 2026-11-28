import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';
import { CloseIcon } from './icons';

type PanelProps = {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
};

/**
 * Painel lateral modal, aberto pela direita (do lado dos controles).
 * Fecha com o botão ×, tocando fora ou com Esc; ao fechar, o foco volta para quem o abriu.
 */
export function Panel({ title, onClose, children }: PanelProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    // Foco no próprio painel: leitores de tela anunciam o título, sem anel de foco no ×.
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, [onClose]);

  return (
    <div class="panel-layer">
      <div class="panel-backdrop" onClick={onClose} aria-hidden="true" />
      <section
        ref={panelRef}
        class="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header class="panel__header">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            class="icon-button"
            onClick={onClose}
            aria-label="Fechar"
            title="Fechar"
          >
            <CloseIcon />
          </button>
        </header>
        <div class="panel__body">{children}</div>
      </section>
    </div>
  );
}
