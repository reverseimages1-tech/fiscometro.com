import type { Page } from '@playwright/test';

/** Waits until an Astro island has hydrated (Astro removes the `ssr` attribute). */
export async function waitForIsland(page: Page, component: string): Promise<void> {
  await page
    .locator(`astro-island[component-url*="${component}"]:not([ssr])`)
    .first()
    .waitFor({ state: 'attached' });
}
