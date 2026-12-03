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

    for (const path of [
      '/',
      '/codice-fiscale-inverso/',
      '/verifica-codice-fiscale/',
      '/codice-fiscale-estero/',
      '/codice-fiscale-neonato/',
    ]) {
      test(`${path} has no axe violations`, async ({ page }) => {
        await page.goto(path);
        expect(await violations(page)).toEqual([]);
      });
    }

    test('calcolo with result, Recenti and explanation has no axe violations', async ({ page }) => {
      await page.goto('/');
      await waitForIsland(page, 'CodiceFiscaleCalcolo');
      await page.getByRole('button', { name: /Prova con un esempio/ }).click();
      await expect(page.locator('output').first()).toHaveText('RSSMRA85T10H501O');
      await page.getByRole('button', { name: /Comune$/ }).click();
      await expect(page.getByRole('heading', { name: 'Recenti' })).toBeVisible({ timeout: 5000 });
      expect(await violations(page)).toEqual([]);
    });

    test('inverso with errors and corrections has no axe violations', async ({ page }) => {
      await page.goto('/codice-fiscale-inverso/');
      await waitForIsland(page, 'CodiceFiscaleInverso');
      await page
        .getByRole('textbox', { name: 'Codice fiscale', exact: true })
        .fill('RSSMRA85T10H510O');
      await expect(page.getByRole('heading', { name: 'Forse intendevi…' })).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });

    test('verifica with data comparison has no axe violations', async ({ page }) => {
      await page.goto('/verifica-codice-fiscale/');
      await waitForIsland(page, 'VerificaCodiceFiscale');
      await page
        .getByRole('textbox', { name: 'Codice fiscale da verificare', exact: true })
        .fill('RSSMRA85T10H501O');
      await page.getByText('Confronta con i dati anagrafici').click();
      await page.getByLabel('Nome', { exact: true }).fill('Marco');
      await expect(page.getByText('Alcuni dati non corrispondono al codice')).toBeVisible();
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
