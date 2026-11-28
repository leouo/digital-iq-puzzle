import type { PieceId } from '../core/pieces';

/**
 * Cores das peças, calibradas a partir de fotos do jogo físico de referência.
 * Mudou uma cor? Atualize também a tabela de peças em docs/game-rules.md.
 */
export const PIECE_COLORS: Record<PieceId, string> = {
  pink: '#f3c3c6',
  lime: '#6fdc2a',
  magenta: '#ec2f72',
  red: '#d40d14',
  navy: '#2a2199',
  cream: '#f1ece2',
  sky: '#3aa8ec',
  green: '#04773f',
  gray: '#d2d2d4',
  yellow: '#ffbe12',
  purple: '#7a2bc0',
  orange: '#ff4a12',
};

/** Nomes em pt-BR, usados em textos acessíveis. */
export const PIECE_NAMES: Record<PieceId, string> = {
  pink: 'rosa',
  lime: 'verde-limão',
  magenta: 'pink',
  red: 'vermelha',
  navy: 'azul-escura',
  cream: 'branca',
  sky: 'azul-clara',
  green: 'verde-escura',
  gray: 'cinza',
  yellow: 'amarela',
  purple: 'roxa',
  orange: 'laranja',
};

function parseHex(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(rgb: readonly number[]): string {
  return `#${rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Mistura `hex` com `target` na proporção `amount` (0 = só hex, 1 = só target). */
export function mix(hex: string, target: string, amount: number): string {
  const a = parseHex(hex);
  const b = parseHex(target);
  return toHex(a.map((v, i) => v + ((b[i] ?? 0) - v) * amount));
}
