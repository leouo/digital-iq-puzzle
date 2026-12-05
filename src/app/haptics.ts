import { type Vibration, WebHaptics } from 'web-haptics';
import { debugLog } from '../ui/debugLog';

/**
 * Resposta tátil (vibração curta) com a biblioteca `web-haptics` (ADR 0005).
 *
 * - Android: API de vibração (`navigator.vibrate`).
 * - iOS: o Safari não tem essa API; a biblioteca clica num `<input type="checkbox" switch>`
 *   escondido, que o sistema faz vibrar (iOS 18 ou mais novo).
 *
 * Tudo passa por aqui, e nada vibra com a resposta tátil desligada em Configurações.
 */

/** Momentos do jogo que vibram. */
export type HapticKind =
  /** Toque num botão (tela do jogo, histórico, configurações, tutorial). */
  | 'tap'
  /** Peça encaixada no tabuleiro. */
  | 'place'
  /** Peça devolvida para a coluna. */
  | 'remove'
  /** Durante o arrasto, a peça passou a caber numa posição nova (buracos acendem). */
  | 'preview';

/**
 * Vibração de cada momento: um pulso contínuo, com intensidade máxima.
 *
 * Os presets da biblioteca (`light`, `selection` etc.) não servem: no Android ela simula a
 * intensidade ligando e desligando o motor em pulsos de poucos ms (`light` vira `[6, 9]`), curtos
 * demais para o motor do celular, e nada vibra. Abaixo de ~15 ms quase não se sente.
 * No iOS, cada pulso vira um "clique" tátil do sistema, e a duração pouco importa.
 */
export const HAPTIC_PATTERNS: Record<HapticKind, Vibration[]> = {
  tap: [{ duration: 20, intensity: 1 }],
  place: [{ duration: 40, intensity: 1 }],
  remove: [{ duration: 20, intensity: 1 }],
  preview: [{ duration: 15, intensity: 1 }],
};

let enabled = true;
let instance: WebHaptics | null = null;

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

export function playHaptic(kind: HapticKind): void {
  if (!enabled || typeof document === 'undefined') return;
  instance ??= new WebHaptics();
  // Com `?debug` na URL, o painel de diagnóstico mostra cada vibração pedida.
  debugLog(`vibração: ${kind}${WebHaptics.isSupported ? '' : ' (iOS: interruptor)'}`);
  // A vibração é só um extra: falha do navegador não pode atrapalhar o jogo.
  instance.trigger(HAPTIC_PATTERNS[kind]).catch(() => {});
}

/** Controles que vibram ao toque: botões e as opções das configurações (rótulos de rádio). */
const TAPPABLE = 'button, .swatch, .segmented__option';

/**
 * Vibra ao tocar em qualquer botão da página, com um único ouvinte de clique no documento:
 * cobre a tela do jogo, o histórico, as configurações e o tutorial sem mexer em cada botão.
 *
 * Usa `click` (e não `pointerdown`) porque o iOS só vibra dentro de um gesto do usuário, e botões
 * desabilitados não disparam `click`. O clique que o navegador repete no `<input>` de um rótulo é
 * ignorado, para não vibrar duas vezes, assim como os cliques da própria biblioteca.
 *
 * @returns função que remove o ouvinte.
 */
export function installTapHaptics(target: Document = document): () => void {
  let busy = false;
  const onClick = (event: Event) => {
    const element = event.target as Element | null;
    if (busy || !element?.closest || element instanceof HTMLInputElement) return;
    if (!element.closest(TAPPABLE)) return;
    busy = true;
    try {
      playHaptic('tap');
    } finally {
      busy = false;
    }
  };
  target.addEventListener('click', onClick);
  return () => target.removeEventListener('click', onClick);
}
