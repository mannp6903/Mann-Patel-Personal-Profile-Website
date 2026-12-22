/**
 * The site shows a headline and folds the answers ("Pieces", docs/46-pieces.md). Most tests are about what the answers
 * say and do, so they start with every fold open, as a visitor who opened them all would see it. A test about the folds
 * themselves, or about what shows first, says `test.use({ folds: 'shut' })`.
 */
import { test as base, expect, type Page } from '@playwright/test';

export const openFolds = (page: Page) =>
  page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('details[data-fold]').forEach((d) => (d.open = true)));

export const test = base.extend<{ folds: 'open' | 'shut' }>({
  folds: ['open', { option: true }],
  page: async ({ page, folds }, use) => {
    if (folds === 'open')
      await page.addInitScript(() =>
        document.addEventListener('DOMContentLoaded', () => document.querySelectorAll<HTMLDetailsElement>('details[data-fold]').forEach((d) => (d.open = true)))
      );
    await use(page);
  },
});
export { expect, type Page };
