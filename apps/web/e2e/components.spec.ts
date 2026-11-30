import { expect, test } from '@playwright/test';
import { waitForIsland } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/dev/components/');
  await page.getByRole('heading', { name: 'Campi' }).scrollIntoViewIfNeeded();
  await waitForIsland(page, 'ComponentsPlayground');
});

test('DateInput masks typing and rejects impossible dates', async ({ page }) => {
  const date = page.getByLabel('Data di nascita');
  await date.pressSequentially('10121985');
  await expect(date).toHaveValue('10/12/1985');
  await expect(date).not.toHaveAttribute('aria-invalid');

  await date.fill('');
  await date.pressSequentially('31022026');
  await expect(date).toHaveValue('31/02/2026');
  await expect(date).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Questo giorno non esiste nel mese indicato.')).toBeVisible();
});

test('Combobox: keyboard only, accent-insensitive', async ({ page }) => {
  const comune = page.getByRole('combobox', { name: 'Comune di nascita' });
  await comune.pressSequentially('forli');
  await expect(page.getByRole('option', { name: /Forlì/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(comune).toHaveValue('Forlì');
  await expect(page.getByText('comune Forlì (D704)')).toBeVisible();
});

test('SegmentedControl works with arrow keys', async ({ page }) => {
  const maschio = page.getByRole('radio', { name: 'Maschio' });
  await maschio.focus();
  await page.keyboard.press('Space');
  await expect(maschio).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Femmina' })).toBeChecked();
});

test('ResultCard + CFBreakdown: example, explanation, copy toast', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'clipboard permission is Chromium-only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Prova con un esempio' }).click();
  await expect(page.locator('output')).toHaveText('RSSMRA85T10H501O');

  await page.getByRole('button', { name: /Mese$/ }).click();
  await expect(page.getByText(/S novembre, T dicembre/)).toBeVisible();

  await page.getByRole('button', { name: 'Copia' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Copiato!' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('RSSMRA85T10H501O');
});
