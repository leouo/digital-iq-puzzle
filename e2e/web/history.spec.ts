import { expect, test } from '@playwright/test';

test('renders a completed game stored from an earlier session', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem(
      'iq-puzzle:onboarding',
      JSON.stringify({ version: 1, data: { seenRevision: 1 } }),
    );
    localStorage.setItem(
      'iq-puzzle:history',
      JSON.stringify({
        version: 1,
        data: [
          {
            id: 'e2e-completed',
            completedAt: '2026-11-29T15:30:00.000Z',
            durationMs: 125_000,
            moves: 18,
            layout: ['AAABBBBCCDD', 'AEEFGGGCCCD', 'EEFFFHGGIDD', 'EJKFHHHHILL', 'JJKKKKIIILL'],
          },
        ],
      }),
    );
  });
  await page.reload();
  await page.getByRole('button', { name: 'Histórico' }).click();

  const history = page.getByRole('dialog', { name: 'Histórico' });
  await expect(history.locator('.history-card')).toHaveCount(1);
  await expect(history.locator('.board--mini .piece')).toHaveCount(12);
  await expect(history.getByText('2:05')).toBeVisible();
  await expect(history.getByText('18', { exact: true })).toBeVisible();
});
