import { expect, test } from '@playwright/test';

test('shows the tutorial on first visit only, and reopens it from controls and settings', async ({
  page,
}) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const tutorial = page.getByRole('dialog', { name: 'Como jogar' });
  await expect(tutorial).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await expect(tutorial.getByText(/^Passo 1 de \d+$/)).toBeVisible();

  const next = tutorial.getByRole('button', { name: 'Próximo' });
  while (await next.isVisible()) await next.click();
  await tutorial.getByRole('button', { name: 'Jogar' }).click();
  await expect(tutorial).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.tray .piece')).toHaveCount(12);
  await expect(tutorial).toHaveCount(0);

  await page.getByRole('button', { name: 'Como jogar' }).click();
  await expect(tutorial).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tutorial).toHaveCount(0);

  await page.getByRole('button', { name: 'Configurações' }).click();
  await page
    .getByRole('dialog', { name: 'Configurações' })
    .getByRole('button', { name: /Como jogar/ })
    .click();
  await expect(tutorial).toBeVisible();
});
