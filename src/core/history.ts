/** Uma partida concluída (tabuleiro completo). */
export type HistoryEntry = {
  /** Identificador único (ex.: timestamp + sufixo aleatório). */
  id: string;
  /** Data/hora da conclusão, em ISO 8601. */
  completedAt: string;
  /** Tempo do início da partida até a conclusão, em milissegundos. */
  durationMs: number;
  /** Quantidade de movimentos de peças feitos pelo jogador. */
  moves: number;
  /** Disposição final, no formato de layout em texto (`src/core/layout.ts`). */
  layout: string[];
};

/** Formata uma duração como `m:ss` ou `h:mm:ss`. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Valida um registro vindo do armazenamento local (dados podem estar corrompidos). */
export function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.completedAt === 'string' &&
    !Number.isNaN(Date.parse(v.completedAt)) &&
    typeof v.durationMs === 'number' &&
    v.durationMs >= 0 &&
    typeof v.moves === 'number' &&
    v.moves >= 0 &&
    Array.isArray(v.layout) &&
    v.layout.every((row) => typeof row === 'string')
  );
}
