import { useEffect, useState } from 'preact/hooks';
import { DEBUG, debugLive, debugLog, debugSnapshot, subscribeDebug } from './debugLog';

const round = (n: number) => Math.round(n);

/**
 * Painel de diagnóstico (só com `?debug` na URL): mostra os eventos de toque, de ponteiro e de
 * gesto do Safari, além dos valores "ao vivo" registrados pelo jogo (ex.: ângulo do giro).
 * Não intercepta toques (`pointer-events: none`).
 */
export function DebugPanel() {
  const [, setVersion] = useState(0);

  useEffect(() => {
    if (!DEBUG) return;
    const unsubscribe = subscribeDebug(() => setVersion((v) => v + 1));
    const active = new Map<number, string>();
    const showPointers = () => debugLive('ponteiros', [...active.values()].join(' | ') || '—');

    const onPointer = (event: PointerEvent) => {
      const where = `${round(event.clientX)},${round(event.clientY)}`;
      if (event.type === 'pointermove') {
        if (active.has(event.pointerId))
          active.set(event.pointerId, `#${event.pointerId} ${where}`);
        showPointers();
        return;
      }
      if (event.type === 'pointerdown') active.set(event.pointerId, `#${event.pointerId} ${where}`);
      else active.delete(event.pointerId);
      showPointers();
      debugLog(
        `${event.type.replace('pointer', 'ptr ')} #${event.pointerId} ${event.pointerType} ${where}`,
      );
    };
    const onTouch = (event: TouchEvent) => {
      debugLive('toques', `${event.touches.length} (${event.type})`);
      if (event.type !== 'touchmove') {
        debugLog(
          `${event.type} toques=${event.touches.length} mudaram=${event.changedTouches.length}`,
        );
      }
    };
    const onGesture = (event: Event) => {
      const g = event as Event & { scale?: number; rotation?: number };
      debugLive(
        'gesto safari',
        `${event.type} rot=${round(g.rotation ?? 0)}° esc=${(g.scale ?? 1).toFixed(2)}`,
      );
      if (event.type !== 'gesturechange') debugLog(`${event.type} rot=${round(g.rotation ?? 0)}°`);
    };

    const pointerTypes = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;
    const touchTypes = ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const;
    const gestureTypes = ['gesturestart', 'gesturechange', 'gestureend'];
    const opts = { capture: true, passive: true };
    for (const type of pointerTypes) window.addEventListener(type, onPointer, opts);
    for (const type of touchTypes) window.addEventListener(type, onTouch, opts);
    for (const type of gestureTypes) window.addEventListener(type, onGesture, opts);
    debugLog('painel de diagnóstico ativo');
    return () => {
      unsubscribe();
      for (const type of pointerTypes) window.removeEventListener(type, onPointer, opts);
      for (const type of touchTypes) window.removeEventListener(type, onTouch, opts);
      for (const type of gestureTypes) window.removeEventListener(type, onGesture, opts);
    };
  }, []);

  if (!DEBUG) return null;
  const { entries, live } = debugSnapshot();
  return (
    <aside class="debug-panel" aria-hidden="true">
      {live.map(([key, value]) => (
        <div key={key} class="debug-panel__live">
          <b>{key}:</b> {value}
        </div>
      ))}
      <hr />
      {entries.map((entry) => (
        <div key={`${entry.t}-${entry.text}`}>{`${(entry.t / 1000).toFixed(2)} ${entry.text}`}</div>
      ))}
    </aside>
  );
}
