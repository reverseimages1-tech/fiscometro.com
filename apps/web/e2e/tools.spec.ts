import { expect, test, type Page } from '@playwright/test';
import { computeCodiceFiscale, omocodiaVariants } from '@fiscometro/calc-core';
import { waitForIsland } from './helpers';

const TODAY = (() => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
})();

function expected(input: Parameters<typeof computeCodiceFiscale>[0]): string {
  const r = computeCodiceFiscale(input, TODAY);
  if (!r.ok) throw new Error(r.errors.join());
  return r.code;
}

async function choosePlace(page: Page, label: RegExp, query: string, option: RegExp) {
  const field = page.getByRole('combobox', { name: label });
  await field.click();
  await field.pressSequentially(query);
  await expect(page.getByRole('option', { name: option }).first()).toBeVisible();
  await page.keyboard.press('Enter');
}

async function fillPerson(
  page: Page,
  p: { cognome: string; nome: string; sesso: 'Maschio' | 'Femmina'; data: string },
) {
  await page.getByLabel('Cognome', { exact: true }).fill(p.cognome);
  await page.getByLabel('Nome', { exact: true }).fill(p.nome);
  await page.getByRole('radio', { name: p.sesso }).check({ force: true });
  await page.getByLabel('Data di nascita').pressSequentially(p.data.replaceAll('/', ''));
}

test.describe('Calcolo codice fiscale (homepage)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForIsland(page, 'CodiceFiscaleCalcolo');
  });

  test('live result while typing, then full code with explanation', async ({ page }) => {
    const output = page.locator('output').first();
    await page.getByLabel('Cognome', { exact: true }).fill('Rossi');
    await expect(output).toHaveText('RSS ___ __ _ __ ____ _');
    await fillPerson(page, {
      cognome: 'Rossi',
      nome: 'Mario',
      sesso: 'Maschio',
      data: '10/12/1985',
    });
    await choosePlace(page, /Comune di nascita/, 'roma', /^Roma/);
    await expect(output).toHaveText('RSSMRA85T10H501O');
    await page.getByRole('button', { name: /Cognome$/ }).click();
    await expect(
      page
        .getByRole('region', { name: 'Il tuo codice fiscale' })
        .getByText('RSS: le consonanti del cognome R, S e S.'),
    ).toBeVisible();
  });

  test('example button, Recenti saved only on this device', async ({ page }) => {
    await page.getByRole('button', { name: /Prova con un esempio/ }).click();
    await expect(page.locator('output').first()).toHaveText('RSSMRA85T10H501O');
    await expect(page.getByRole('heading', { name: 'Recenti' })).toBeVisible({ timeout: 5000 });
    const stored = await page.evaluate(() => localStorage.getItem('fiscometro:cf:recenti'));
    expect(stored).toContain('RSSMRA85T10H501O');
    await page.getByRole('button', { name: 'Cancella' }).click();
    await expect(page.getByRole('heading', { name: 'Recenti' })).toBeHidden();
  });

  test('comuni soppressi are found with the right code for the birth date', async ({ page }) => {
    await fillPerson(page, {
      cognome: 'Verdi',
      nome: 'Anna',
      sesso: 'Femmina',
      data: '01/06/1930',
    });
    await choosePlace(page, /Comune di nascita/, 'borgo panigale', /Borgo Panigale.*soppresso/);
    await expect(page.locator('output').first()).toHaveText(
      expected({
        cognome: 'Verdi',
        nome: 'Anna',
        sesso: 'F',
        dataNascita: { year: 1930, month: 6, day: 1 },
        codiceLuogo: 'B027',
      }),
    );
  });

  test('never sends what the user types to any server (privacy, spec §1)', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => requests.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
    await fillPerson(page, {
      cognome: 'Zanzibar',
      nome: 'Quintilio',
      sesso: 'Maschio',
      data: '07/07/1977',
    });
    await choosePlace(page, /Comune di nascita/, 'milano', /^Milano/);
    const code = expected({
      cognome: 'Zanzibar',
      nome: 'Quintilio',
      sesso: 'M',
      dataNascita: { year: 1977, month: 7, day: 7 },
      codiceLuogo: 'F205',
    });
    await expect(page.locator('output').first()).toHaveText(code);
    const leaks = requests.filter(
      (r) => /zanzibar|quintilio|07\/07\/1977/i.test(r) || r.includes(code.slice(0, 11)),
    );
    expect(leaks).toEqual([]);
    expect(requests.every((r) => r.includes('localhost'))).toBe(true);
  });

  test('PNG result card downloads', async ({ page }) => {
    await page.getByRole('button', { name: /Prova con un esempio/ }).click();
    await expect(page.locator('output').first()).toHaveText('RSSMRA85T10H501O');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Scarica immagine' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('codice-fiscale.png');
  });

  test('mobile: sticky result bar when the card scrolls away', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.getByRole('button', { name: /Prova con un esempio/ }).click();
    await expect(page.locator('output').first()).toHaveText('RSSMRA85T10H501O');
    await page.getByRole('heading', { name: 'Domande frequenti' }).scrollIntoViewIfNeeded();
    await expect(page.locator('.fixed.bottom-0').getByText('RSSMRA85T10H501O')).toBeVisible();
  });
});

test('Codice fiscale estero: Stato estero and ceased states', async ({ page }) => {
  await page.goto('/codice-fiscale-estero/');
  await waitForIsland(page, 'CodiceFiscaleCalcolo');
  await expect(page.getByRole('switch', { name: /Nato all’estero/ })).toBeChecked();
  await fillPerson(page, { cognome: 'Petrov', nome: 'Ivan', sesso: 'Maschio', data: '02/11/1978' });
  await choosePlace(page, /Stato estero di nascita/, 'unione sovietica', /Unione Sovietica/);
  await expect(page.locator('output').first()).toHaveText(
    expected({
      cognome: 'Petrov',
      nome: 'Ivan',
      sesso: 'M',
      dataNascita: { year: 1978, month: 11, day: 2 },
      codiceLuogo: 'Z135',
    }),
  );
});

test('Codice fiscale inverso: decode, correttore, omocodia', async ({ page }) => {
  await page.goto('/codice-fiscale-inverso/');
  await waitForIsland(page, 'CodiceFiscaleInverso');
  const input = page.getByRole('textbox', { name: 'Codice fiscale', exact: true });

  await input.fill('RSS1');
  await expect(page.getByText('Il 4° carattere («1») dovrebbe essere una lettera.')).toBeVisible();

  await input.fill('rssmra85t10h510o'); // "01" typed as "10"
  await expect(page.getByText(/Il carattere di controllo non torna/)).toBeVisible();
  const fix = page.getByRole('listitem').filter({ hasText: 'Due caratteri invertiti' });
  await fix.getByRole('button', { name: 'Usa questo' }).click();
  await expect(input).toHaveValue('RSSMRA85T10H501O');
  await expect(page.getByText('✓ Carattere di controllo corretto')).toBeVisible();
  await expect(page.getByText(/Roma \(RM\)/).first()).toBeVisible();

  await page.locator('summary', { hasText: 'Varianti per omocodia' }).click();
  const [first] = omocodiaVariants('RSSMRA85T10H501O');
  await expect(page.getByText(first ?? '-', { exact: true })).toBeVisible();
});

test('Verifica codice fiscale: formal check and data match', async ({ page }) => {
  await page.goto('/verifica-codice-fiscale/');
  await waitForIsland(page, 'VerificaCodiceFiscale');
  const input = page.getByRole('textbox', { name: 'Codice fiscale da verificare', exact: true });

  await input.fill('RSSMRA85T10H501A');
  await expect(page.getByText('✗ Codice non corretto')).toBeVisible();
  await expect(page.getByText('L’ultimo carattere dovrebbe essere O.')).toBeVisible();

  await input.fill('RSSMRA85T10H501O');
  await expect(page.getByText('✓ Codice formalmente corretto')).toBeVisible();
  await page.getByText('Confronta con i dati anagrafici').click();
  await page.getByLabel('Cognome', { exact: true }).fill('Rossi');
  await page.getByLabel('Nome', { exact: true }).fill('Marco');
  await expect(page.getByText('Alcuni dati non corrispondono al codice')).toBeVisible();
  await page.getByLabel('Nome', { exact: true }).fill('Mario');
  await expect(page.getByText('I dati corrispondono al codice ✓')).toBeVisible();
});

test('Codice fiscale neonato uses child labels', async ({ page }) => {
  await page.goto('/codice-fiscale-neonato/');
  await waitForIsland(page, 'CodiceFiscaleCalcolo');
  await expect(page.getByLabel('Cognome del bambino')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Codice fiscale del bambino' })).toBeVisible();
});
