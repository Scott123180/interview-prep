import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { destinations } from '../apps/web/src/shell/destinations.ts';

const pages = [
  ...destinations.map((d) => ({ path: d.path, heading: d.label })),
  { path: '/question-bank?tab=collections', heading: 'Question bank' },
  { path: '/question-bank/questions/people-underperformer', heading: 'Managing an underperformer' },
  { path: '/question-bank/new', heading: 'Add question' },
  { path: '/question-bank/import', heading: 'Import questions' },
  { path: '/story-bank/new', heading: 'New story' },
  { path: '/no-such-screen', heading: 'Page not found' },
];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    // One test per screen, so the checks run in parallel and none shares a 30 s budget with 16 others under load (030).
    for (const { path, heading } of pages) {
      test(`${path} has no serious or critical accessibility violations`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(serious.map((v) => `${path}: ${v.id} ${v.help}`)).toEqual([]);
      });
    }

    test('the focused nav link shows a visible focus ring', async ({ page }) => {
      await page.goto('/today');
      await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');

      const link = page.getByRole('navigation', { name: 'App' }).getByRole('link', { name: 'Today' });
      await expect(link).toBeFocused();
      const outline = await link.evaluate((el) => getComputedStyle(el).outlineStyle);
      expect(outline).toBe('solid');
    });
  });
}

test.describe('at 360 px', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('the question bank, its form, the import screen and settings do not scroll sideways', async ({ page }) => {
    const screens = [{ path: '/question-bank', heading: 'Question bank' }, { path: '/question-bank/new', heading: 'Add question' }, { path: '/question-bank/import', heading: 'Import questions' }, { path: '/settings', heading: 'Settings' }];
    for (const { path, heading } of screens) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, path).toBe(false);
    }
  });
});
