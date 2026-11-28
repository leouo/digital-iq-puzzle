import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';
import { CloseIcon } from './icons';

type ModalProps = {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
};

/**
 * Tela modal em tela cheia (configurações, histórico e futuras telas).
 * Fecha com o botão × ou com Esc. Ao fechar, o foco volta para quem a abriu.
 * Quem renderiza o modal deve marcar o restante da página como `inert` enquanto ele estiver aberto.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  const titleId = useId();
  const modalRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    // Foco na própria tela: leitores de tela anunciam o título, sem anel de foco no ×.
    modalRef.current?.focus();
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
    <section
      ref={modalRef}
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <header class="modal__header">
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
      <div class="modal__body">
        <div class="modal__content">{children}</div>
      </div>
    </section>
  );
}
