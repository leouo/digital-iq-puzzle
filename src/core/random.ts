import type { Placement } from './layout';
import { PIECE_IDS, type PieceId } from './pieces';
import { allPlacements, solve } from './solver';

/** Gerador de números aleatórios em [0, 1). Injetável para testes determinísticos. */
export type Rng = () => number;

/** Gerador com semente (mulberry32), para testes e desafios reproduzíveis. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Embaralha uma cópia do array (Fisher-Yates). */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/** Qual peça usar ao randomizar: uma específica ou qualquer uma. */
export type RandomPieceChoice = PieceId | 'random';

/**
 * Esforço máximo do solver por posição sorteada. Quase todas as posições se resolvem com
 * poucos milhares de nós; as que passam disso são descartadas e outra é sorteada.
 */
const MAX_NODES_PER_TRY = 20_000;

/**
 * Início de partida: coloca uma peça numa posição e orientação aleatórias, garantindo
 * que o restante do tabuleiro ainda pode ser completado.
 */
export function randomStart(choice: RandomPieceChoice, rng: Rng): Placement {
  const piece =
    choice === 'random' ? (PIECE_IDS[Math.floor(rng() * PIECE_IDS.length)] ?? 'red') : choice;
  for (const cells of shuffle(allPlacements(piece), rng)) {
    const placement: Placement = { piece, cells };
    if (solve([placement], { maxNodes: MAX_NODES_PER_TRY })) return placement;
  }
  // Inalcançável com o conjunto atual: toda peça tem ao menos uma posição com solução.
  throw new Error(`Nenhuma posição com solução para a peça "${piece}"`);
}
