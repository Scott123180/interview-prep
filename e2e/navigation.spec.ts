import { expect, test } from '@playwright/test';

const LABELS = ['Today', 'Roles', 'Prep plan', 'Practice', 'Question bank', 'Story bank', 'History', 'Coach', 'Inbox', 'Settings'];

test('every nav item opens its screen and becomes current', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'App' });
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();

  for (const label of LABELS) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: label })).toBeVisible();
    await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveTitle(`${label} · Interview Prep`);
  }
});

test('a deep link survives a reload and unknown paths lead back to Today', async ({ page }) => {
  await page.goto('/story-bank');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Story bank' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Coverage' })).toBeVisible();

  await page.goto('/no-such-screen');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to Today' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
});

test('keyboard users reach Skip to content first', async ({ page }) => {
  await page.goto('/today');
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});

test.describe('at 360 px', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('the Menu button reveals all items and closes after a choice', async ({ page }) => {
    await page.goto('/today');
    const nav = page.getByRole('navigation', { name: 'App' });
    await expect(nav.getByRole('link', { name: 'Coach' })).toBeHidden();

    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(nav.getByRole('link')).toHaveCount(10);
    await nav.getByRole('link', { name: 'Coach' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Coach' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Coach' })).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
