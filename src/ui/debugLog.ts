/**
 * Registro de diagnóstico, exibido pelo `DebugPanel` quando a URL tem `?debug`.
 * Serve para ver no próprio aparelho (ex.: iPhone) o que os eventos de toque estão entregando.
 * Sem `?debug`, nada é registrado.
 */

export const DEBUG =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');

export type DebugEntry = { t: number; text: string };

const MAX_ENTRIES = 14;
const entries: DebugEntry[] = [];
const live = new Map<string, string>();
const listeners = new Set<() => void>();

const notify = () => {
  for (const listener of listeners) listener();
};

/** Acrescenta uma linha ao registro (as mais recentes ficam no topo). */
export function debugLog(text: string): void {
  if (!DEBUG) return;
  entries.unshift({ t: performance.now(), text });
  entries.length = Math.min(entries.length, MAX_ENTRIES);
  notify();
}

/** Valor "ao vivo" (sobrescreve o anterior com a mesma chave), ex.: ângulo atual do giro. */
export function debugLive(key: string, value: string | null): void {
  if (!DEBUG) return;
  if (value === null) live.delete(key);
  else live.set(key, value);
  notify();
}

export function debugSnapshot(): { entries: readonly DebugEntry[]; live: [string, string][] } {
  return { entries: [...entries], live: [...live.entries()] };
}

export function subscribeDebug(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
