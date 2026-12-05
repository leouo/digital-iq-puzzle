import { beforeEach, describe, expect, it } from 'vitest';
import type { HistoryEntry } from '../core/history';
import { addHistoryEntry, loadHistory, MAX_HISTORY } from './history';
import { hasSeenOnboarding, markOnboardingSeen, ONBOARDING_REVISION } from './onboarding';
import { applyTheme, DEFAULT_SETTINGS, loadSettings, saveSettings } from './settings';

const entry = (id: string, completedAt: string): HistoryEntry => ({
  id,
  completedAt,
  durationMs: 1000,
  moves: 10,
  layout: ['AAABBBBCCDD'],
});

beforeEach(() => localStorage.clear());

describe('settings', () => {
  it('usa o padrão sem nada salvo', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('salva e lê de volta', () => {
    saveSettings({ theme: 'light', randomPiece: 'red', haptics: false });
    expect(loadSettings()).toEqual({ theme: 'light', randomPiece: 'red', haptics: false });
  });

  it('liga a resposta tátil em configurações salvas antes dela existir', () => {
    localStorage.setItem(
      'iq-puzzle:settings',
      JSON.stringify({ version: 1, data: { theme: 'dark', randomPiece: 'red' } }),
    );
    expect(loadSettings()).toEqual({ theme: 'dark', randomPiece: 'red', haptics: true });
  });

  it('corrige campos inválidos e tolera JSON corrompido', () => {
    localStorage.setItem(
      'iq-puzzle:settings',
      JSON.stringify({ version: 1, data: { theme: 'neon', randomPiece: 'red' } }),
    );
    expect(loadSettings()).toEqual({ theme: 'system', randomPiece: 'red', haptics: true });
    localStorage.setItem('iq-puzzle:settings', '{quebrado');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('ignora versões desconhecidas', () => {
    localStorage.setItem(
      'iq-puzzle:settings',
      JSON.stringify({ version: 99, data: { theme: 'light', randomPiece: 'red' } }),
    );
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('aplica o tema no elemento raiz', () => {
    const root = document.createElement('html');
    applyTheme('dark', root);
    expect(root.dataset.theme).toBe('dark');
    applyTheme('system', root);
    expect(root.dataset.theme).toBeUndefined();
  });
});

describe('history', () => {
  it('começa vazio e ordena do mais recente para o mais antigo', () => {
    expect(loadHistory()).toEqual([]);
    addHistoryEntry(entry('a', '2026-11-01T10:00:00Z'));
    addHistoryEntry(entry('b', '2026-11-03T10:00:00Z'));
    addHistoryEntry(entry('c', '2026-11-02T10:00:00Z'));
    expect(loadHistory().map((e) => e.id)).toEqual(['b', 'c', 'a']);
  });

  it('descarta registros inválidos', () => {
    localStorage.setItem(
      'iq-puzzle:history',
      JSON.stringify({ version: 1, data: [entry('ok', '2026-11-01T10:00:00Z'), { id: 3 }] }),
    );
    expect(loadHistory().map((e) => e.id)).toEqual(['ok']);
  });

  it(`guarda no máximo ${MAX_HISTORY} registros`, () => {
    for (let i = 0; i < MAX_HISTORY + 5; i++) {
      addHistoryEntry(entry(String(i), new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString()));
    }
    expect(loadHistory()).toHaveLength(MAX_HISTORY);
  });
});

describe('onboarding', () => {
  it('não foi visto sem nada salvo e fica visto depois de marcar', () => {
    expect(hasSeenOnboarding()).toBe(false);
    markOnboardingSeen();
    expect(hasSeenOnboarding()).toBe(true);
  });

  it('volta a aparecer quando a revisão salva é anterior à atual', () => {
    localStorage.setItem(
      'iq-puzzle:onboarding',
      JSON.stringify({ version: 1, data: { seenRevision: ONBOARDING_REVISION - 1 } }),
    );
    expect(hasSeenOnboarding()).toBe(false);
  });

  it('tolera dados corrompidos', () => {
    localStorage.setItem('iq-puzzle:onboarding', '{quebrado');
    expect(hasSeenOnboarding()).toBe(false);
    localStorage.setItem('iq-puzzle:onboarding', JSON.stringify({ version: 1, data: 'sim' }));
    expect(hasSeenOnboarding()).toBe(false);
  });
});
