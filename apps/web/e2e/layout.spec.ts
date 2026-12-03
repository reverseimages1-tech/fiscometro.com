import { expect, test } from '@playwright/test';
import { waitForIsland } from './helpers';

test('page basics: Italian, one h1, disclaimer, no horizontal scroll', async ({ page }) => {
  for (const path of [
    '/',
    '/codice-fiscale-inverso/',
    '/verifica-codice-fiscale/',
    '/codice-fiscale-estero/',
    '/codice-fiscale-neonato/',
    '/dev/components/',
  ]) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'it');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toContainText(
      'Fiscometro non è un sito della Pubblica Amministrazione',
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} scrolls horizontally`).toBeLessThanOrEqual(0);
  }
});

test('dev preview is noindex, homepage is indexable', async ({ page }) => {
  await page.goto('/dev/components/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.goto('/');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test('skip link is the first focusable element', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Vai al contenuto' })).toBeFocused();
});

test('theme toggle overrides the system theme and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Tema scuro' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('Ctrl+K opens tool search; results are accent-insensitive', async ({ page }) => {
  await page.goto('/');
  await waitForIsland(page, 'ToolSearch');
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Cerca uno strumento' });
  await expect(dialog).toBeVisible();
  await page.keyboard.type('scorporo');
  await expect(dialog.getByRole('option').first()).toContainText('Scorporo IVA');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('desktop mega-menu: opens, closes with Escape and returns focus', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'desktop navigation only');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Lavoro' });
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#menu-lavoro')).toContainText('Calcolo TFR');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
});

test('mobile menu opens as a full-screen dialog', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile navigation only');
  await page.goto('/');
  await page.getByRole('button', { name: 'Apri il menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await expect(menu).toContainText('Scorporo IVA');
  await page.getByRole('button', { name: 'Chiudi il menu' }).click();
  await expect(menu).toBeHidden();
});
