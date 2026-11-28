/**
 * Único ponto de acesso ao armazenamento local (ver src/app/AGENTS.md).
 *
 * Cada chave guarda `{ version, data }`. Leitura tolerante: dados ausentes, corrompidos, de
 * versão desconhecida ou armazenamento bloqueado (navegação privada, iOS limpando dados)
 * resultam em `undefined`, e quem chama usa o valor padrão.
 */

type Envelope = { version: number; data: unknown };

export function readStored<T>(
  key: string,
  version: number,
  parse: (data: unknown) => T | undefined,
): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return undefined;
    const envelope = JSON.parse(raw) as Partial<Envelope>;
    if (envelope?.version !== version) return undefined;
    return parse(envelope.data);
  } catch {
    return undefined;
  }
}

export function writeStored(key: string, version: number, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify({ version, data } satisfies Envelope));
  } catch {
    // Armazenamento cheio ou bloqueado: o jogo continua, só não persiste.
  }
}
