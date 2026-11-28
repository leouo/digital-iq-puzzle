import { afterEach, describe, expect, it } from 'vitest';
import { blockBrowserGestures } from './blockBrowserGestures';

function dispatch(type: string, init: Record<string, unknown> = {}): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, init);
  document.body.dispatchEvent(event);
  return event;
}

describe('blockBrowserGestures', () => {
  let cleanup: (() => void) | undefined;
  afterEach(() => cleanup?.());

  it.each(['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu'])(
    'cancela %s',
    (type) => {
      cleanup = blockBrowserGestures();
      expect(dispatch(type).defaultPrevented).toBe(true);
    },
  );

  it('cancela touchmove com dois dedos, mas não com um', () => {
    cleanup = blockBrowserGestures();
    expect(dispatch('touchmove', { touches: [{}, {}] }).defaultPrevented).toBe(true);
    expect(dispatch('touchmove', { touches: [{}] }).defaultPrevented).toBe(false);
  });

  it('a função de limpeza remove os bloqueios', () => {
    blockBrowserGestures()();
    expect(dispatch('dblclick').defaultPrevented).toBe(false);
  });
});
