import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const trigger = vi.fn(() => Promise.resolve());
vi.mock('web-haptics', () => ({
  WebHaptics: vi.fn(function WebHaptics() {
    return { trigger };
  }),
}));

const { HAPTIC_PATTERNS, installTapHaptics, playHaptic, setHapticsEnabled } = await import(
  './haptics'
);

beforeEach(() => {
  trigger.mockClear();
  setHapticsEnabled(true);
});

describe('playHaptic', () => {
  it('usa pulsos contínuos e longos o bastante para o motor do celular', () => {
    for (const pattern of Object.values(HAPTIC_PATTERNS)) {
      for (const pulse of pattern) {
        expect(pulse.intensity).toBe(1);
        expect(pulse.duration).toBeGreaterThanOrEqual(15);
      }
    }
  });

  it('vibra com o padrão de cada momento', () => {
    playHaptic('place');
    playHaptic('preview');
    expect(trigger.mock.calls).toEqual([[HAPTIC_PATTERNS.place], [HAPTIC_PATTERNS.preview]]);
  });

  it('não vibra com a resposta tátil desligada', () => {
    setHapticsEnabled(false);
    playHaptic('place');
    expect(trigger).not.toHaveBeenCalled();
  });
});

describe('installTapHaptics', () => {
  let remove: () => void;
  beforeEach(() => {
    remove = installTapHaptics();
  });
  afterEach(() => remove());

  it('vibra uma vez por toque em botão ou opção, e não em outros elementos', () => {
    document.body.innerHTML = `
      <button id="b"><svg><path id="icon" /></svg></button>
      <button id="off" disabled></button>
      <label class="segmented__option" id="opt"><input type="radio" id="radio" /><span>Ligada</span></label>
      <p id="text">texto</p>`;
    const byId = (id: string) => document.getElementById(id) as HTMLElement;

    byId('icon').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(trigger).toHaveBeenCalledTimes(1);

    // Clicar no rótulo também gera um clique no <input>: só um deve vibrar.
    byId('opt').click();
    expect(trigger).toHaveBeenCalledTimes(2);

    byId('off').click();
    byId('text').click();
    expect(trigger).toHaveBeenCalledTimes(2);
  });

  it('respeita a configuração e para de ouvir ao remover', () => {
    document.body.innerHTML = '<button id="b"></button>';
    const button = document.getElementById('b') as HTMLButtonElement;
    setHapticsEnabled(false);
    button.click();
    expect(trigger).not.toHaveBeenCalled();
    setHapticsEnabled(true);
    remove();
    button.click();
    expect(trigger).not.toHaveBeenCalled();
  });
});
