import { readStored, writeStored } from './storage';

/**
 * Revisão do conteúdo do "Como jogar". Incremente quando o tutorial ganhar algo importante
 * (ex.: um gesto novo): quem já viu a revisão anterior vê o tutorial de novo na próxima abertura.
 */
export const ONBOARDING_REVISION = 1;

const KEY = 'iq-puzzle:onboarding';
const VERSION = 1;

type OnboardingData = { seenRevision: number };

/** Se quem joga já viu a revisão atual do tutorial. Sem dados salvos (ou iOS limpou), não viu. */
export function hasSeenOnboarding(): boolean {
  const stored = readStored<OnboardingData>(KEY, VERSION, (data) => {
    const revision = (data as Partial<OnboardingData> | null)?.seenRevision;
    return typeof revision === 'number' ? { seenRevision: revision } : undefined;
  });
  return (stored?.seenRevision ?? 0) >= ONBOARDING_REVISION;
}

export function markOnboardingSeen(): void {
  writeStored(KEY, VERSION, { seenRevision: ONBOARDING_REVISION } satisfies OnboardingData);
}
