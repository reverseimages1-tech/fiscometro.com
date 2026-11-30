import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { waitForIsland } from './helpers';

// Sprint 1 done criterion: axe reports 0 issues, light and dark, mobile and desktop.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function violations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    test('homepage has no axe violations', async ({ page }) => {
      await page.goto('/');
      expect(await violations(page)).toEqual([]);
    });

    test('component preview has no axe violations (with result shown)', async ({ page }) => {
      await page.goto('/dev/components/');
      const example = page.getByRole('button', { name: 'Prova con un esempio' });
      await example.scrollIntoViewIfNeeded();
      await waitForIsland(page, 'ComponentsPlayground');
      await example.click();
      await page.getByRole('button', { name: /Comune$/ }).click();
      await page.getByLabel('Data di nascita').fill('31/02/2026');
      await page.getByLabel('Data di nascita').blur();
      expect(await violations(page)).toEqual([]);
    });

    test('open menus have no axe violations', async ({ page, isMobile }) => {
      await page.goto('/');
      if (isMobile) {
        await page.getByRole('button', { name: 'Apri il menu' }).click();
        await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
      } else {
        await page.getByRole('button', { name: 'Codice fiscale' }).click();
        await expect(page.locator('#menu-codice-fiscale')).toBeVisible();
      }
      expect(await violations(page)).toEqual([]);
    });
  });
}
