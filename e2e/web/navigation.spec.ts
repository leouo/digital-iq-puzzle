import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    localStorage.clear();
    // Começa no jogo: o tutorial da primeira abertura tem a própria suíte (onboarding.spec.ts).
    localStorage.setItem(
      'iq-puzzle:onboarding',
      JSON.stringify({ version: 1, data: { seenRevision: 1 } }),
    );
  });
  await page.reload();
});

test('navigates between game, settings and empty history', async ({ page }) => {
  const board = page.getByRole('img', { name: /Tabuleiro 5 por 11/ });
  await expect(board).toBeVisible();
  await expect(page.locator('.tray .piece')).toHaveCount(12);

  await page.getByRole('button', { name: 'Configurações' }).click();
  const settings = page.getByRole('dialog', { name: 'Configurações' });
  await expect(settings).toBeVisible();
  await expect(settings.getByRole('heading', { level: 3, name: /Novidades/ })).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await settings.getByRole('button', { name: 'Fechar' }).click();
  await expect(settings).toHaveCount(0);

  await page.getByRole('button', { name: 'Histórico' }).click();
  const history = page.getByRole('dialog', { name: 'Histórico' });
  await expect(history).toContainText('Nenhum tabuleiro concluído ainda');
  await page.keyboard.press('Escape');
  await expect(history).toHaveCount(0);
  await expect(board).toBeVisible();
});

test('persists theme and random piece, then clears a started board', async ({ page }) => {
  await page.getByRole('button', { name: 'Configurações' }).click();
  const settings = page.getByRole('dialog', { name: 'Configurações' });
  await settings.locator('label.segmented__option').filter({ hasText: 'Claro' }).click();
  await settings.locator('label.swatch[title="Peça roxa"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await settings.getByRole('button', { name: 'Fechar' }).click();

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Configurações' }).click();
  await expect(settings.getByRole('radio', { name: 'Peça roxa' })).toBeChecked();
  await settings.getByRole('button', { name: 'Fechar' }).click();

  await page.getByRole('button', { name: 'Peça aleatória' }).click();
  await expect(page.locator('.board .piece[data-piece="purple"]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Esvaziar tabuleiro' })).toBeEnabled();
  await page.getByRole('button', { name: 'Esvaziar tabuleiro' }).click();
  await expect(page.locator('.board .piece')).toHaveCount(0);
  await expect(page.locator('.tray .piece')).toHaveCount(12);
});
