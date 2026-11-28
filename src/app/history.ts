import { type HistoryEntry, isHistoryEntry } from '../core/history';
import { readStored, writeStored } from './storage';

const KEY = 'iq-puzzle:history';
const VERSION = 1;
/** Limite de registros guardados, para o armazenamento não crescer sem fim. */
export const MAX_HISTORY = 200;

/** Partidas concluídas, da mais recente para a mais antiga. Registros inválidos são ignorados. */
export function loadHistory(): HistoryEntry[] {
  const entries =
    readStored(KEY, VERSION, (data) =>
      Array.isArray(data) ? data.filter(isHistoryEntry) : undefined,
    ) ?? [];
  return entries.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
}

/** Registra uma partida concluída e retorna o histórico atualizado. */
export function addHistoryEntry(entry: HistoryEntry): HistoryEntry[] {
  const entries = [entry, ...loadHistory()].slice(0, MAX_HISTORY);
  writeStored(KEY, VERSION, entries);
  return entries;
}
