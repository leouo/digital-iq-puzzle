/**
 * Bloqueia gestos do navegador que atrapalham um jogo de toque: zoom por pinça, zoom por
 * duplo toque e menu de contexto (toque longo).
 *
 * O CSS (`touch-action`) e a meta viewport resolvem a maior parte, mas o Safari do iOS ignora
 * `user-scalable=no` e só bloqueia a pinça se os eventos proprietários `gesture*` forem cancelados.
 * Veja docs/architecture.md, seção "Gestos do navegador".
 *
 * @returns função que remove os bloqueios (usada em testes).
 */
export function blockBrowserGestures(target: Document = document): () => void {
  const prevent = (event: Event) => event.preventDefault();

  // Pinça com dois dedos (Android e navegadores que não respeitam touch-action).
  const preventMultiTouch = (event: TouchEvent) => {
    if (event.touches.length > 1) event.preventDefault();
  };

  const options: AddEventListenerOptions = { passive: false };
  const listeners: [string, EventListener][] = [
    // Pinça no Safari do iOS.
    ['gesturestart', prevent],
    ['gesturechange', prevent],
    ['gestureend', prevent],
    ['touchmove', preventMultiTouch as EventListener],
    // Duplo clique/toque e menu de toque longo.
    ['dblclick', prevent],
    ['contextmenu', prevent],
  ];

  for (const [type, listener] of listeners) target.addEventListener(type, listener, options);
  return () => {
    for (const [type, listener] of listeners) target.removeEventListener(type, listener, options);
  };
}
