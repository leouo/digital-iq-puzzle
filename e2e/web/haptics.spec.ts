import { expect, test } from '@playwright/test';

test('vibrates on button taps and stops when haptics are turned off', async ({ page }) => {
  // Registra as chamadas à API de vibração (o Chromium de teste não vibra de verdade).
  await page.addInitScript(() => {
    const calls: unknown[] = [];
    (window as unknown as { vibrations: unknown[] }).vibrations = calls;
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: (pattern: unknown) => {
        calls.push(pattern);
        return true;
      },
    });
  });
  await page.goto('./');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem(
      'iq-puzzle:onboarding',
      JSON.stringify({ version: 1, data: { seenRevision: 1 } }),
    );
  });
  await page.reload();
  const vibrations = () =>
    page.evaluate(() => (window as unknown as { vibrations: unknown[] }).vibrations.length);

  await page.getByRole('button', { name: 'Peça aleatória' }).click();
  await expect.poll(vibrations).toBe(1);

  await page.getByRole('button', { name: 'Configurações' }).click();
  await expect.poll(vibrations).toBe(2);
  const settings = page.getByRole('dialog', { name: 'Configurações' });
  await settings.locator('label.segmented__option').filter({ hasText: 'Desligada' }).click();
  await settings.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Histórico' }).click();
  await page.keyboard.press('Escape');

  // Só o toque em "Desligada" ainda vibrou (a opção muda depois do clique).
  await expect.poll(vibrations).toBe(3);
  await page.reload();
  await page.getByRole('button', { name: 'Peça aleatória' }).click();
  await page.waitForTimeout(200);
  expect(await vibrations()).toBe(0);
});
