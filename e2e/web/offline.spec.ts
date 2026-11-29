import { expect, test } from '@playwright/test';

test('opens the game offline after the production service worker caches it', async ({
  page,
  context,
}) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect(page.locator('.tray .piece')).toHaveCount(12);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('img', { name: 'Tabuleiro 5 por 11' })).toBeVisible();
  await expect(page.locator('.tray .piece')).toHaveCount(12);
  await context.setOffline(false);
});
