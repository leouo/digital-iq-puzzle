import { expect, test } from '@playwright/test';

test('shows the tutorial on first visit only, and reopens it from settings', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const tutorial = page.getByRole('dialog', { name: 'Como jogar' });
  await expect(tutorial).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('inert', '');
  await expect(tutorial.getByText(/^Passo 1 de \d+$/)).toBeVisible();

  // Deslizar para a esquerda avança; para a direita, volta.
  const box = await tutorial.locator('.onboarding').boundingBox();
  if (!box) throw new Error('tutorial sem área');
  const y = box.y + box.height / 2;
  const swipe = async (fromX: number, toX: number) => {
    await page.mouse.move(fromX, y);
    await page.mouse.down();
    await page.mouse.move((fromX + toX) / 2, y, { steps: 4 });
    await page.mouse.move(toX, y, { steps: 4 });
    await page.mouse.up();
  };
  await swipe(box.x + box.width * 0.8, box.x + box.width * 0.2);
  await expect(tutorial.getByText(/^Passo 2 de \d+$/)).toBeVisible();
  await swipe(box.x + box.width * 0.2, box.x + box.width * 0.8);
  await expect(tutorial.getByText(/^Passo 1 de \d+$/)).toBeVisible();

  const next = tutorial.getByRole('button', { name: 'Próximo' });
  while (await next.isVisible()) await next.click();
  await tutorial.getByRole('button', { name: 'Jogar' }).click();
  await expect(tutorial).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.tray .piece')).toHaveCount(12);
  await expect(tutorial).toHaveCount(0);

  await expect(page.getByRole('button', { name: 'Como jogar' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Configurações' }).click();
  await page
    .getByRole('dialog', { name: 'Configurações' })
    .getByRole('button', { name: /Como jogar/ })
    .click();
  await expect(tutorial).toBeVisible();
});
