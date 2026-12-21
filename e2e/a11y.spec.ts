import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { destinations } from '../apps/web/src/shell/destinations.ts';

const pages = [...destinations.map((d) => ({ path: d.path, heading: d.label })), { path: '/no-such-screen', heading: 'Page not found' }];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    test('every screen has no serious or critical accessibility violations', async ({ page }) => {
      for (const { path, heading } of pages) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(serious.map((v) => `${path}: ${v.id} ${v.help}`)).toEqual([]);
      }
    });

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
