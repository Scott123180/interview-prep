import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// One journey (024): two offers typed in, compared side by side, a priority saved, then the coach
// role-plays the Ferrous Pay recruiter. The coach is the fake provider's scripted reply in
// e2e/fixtures/ai-script.yaml; no CLI is started. Ferrous Pay and Northwind are fixture roles.

const FERROUS = 'ferrous-pay-engineering-manager-payments';
const NORTHWIND = 'northwind-robotics-senior-em-autonomy-platform';

async function noSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

async function addOffer(page: Page, role: string, fill: (page: Page) => Promise<void>) {
  await page.getByLabel('Add an offer for').selectOption(role);
  await page.getByRole('button', { name: 'Add offer' }).click();
  await expect(page).toHaveURL(new RegExp(`/offers/${role}/edit$`));
  await fill(page);
  await page.getByRole('button', { name: 'Save offer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Offers' })).toBeVisible();
}

async function ferrousTerms(page: Page) {
  await expect(page.getByRole('heading', { level: 1, name: /^Offer: Ferrous Pay/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await noSeriousViolations(page);
  await page.getByLabel('Base').fill('230,000');
  await page.getByLabel('Bonus target (%)').fill('10');
  await page.getByRole('radio', { name: 'Options' }).check();
  await page.getByLabel('Percent of company').fill('0.08');
  await page.getByLabel('Strike price').fill('4.10');
  await page.getByLabel('Decide by').fill('2099-01-24');
}

async function northwindTerms(page: Page) {
  await page.getByLabel('Base').fill('245000');
  await page.getByLabel('Bonus target (%)').fill('15');
  await page.getByRole('radio', { name: 'RSUs' }).check();
  await page.getByLabel('Grant value').fill('600000');
  await page.getByLabel('Sign-on').fill('40000');
  await page.getByRole('checkbox', { name: 'Team match still to come' }).check();
  await page.getByLabel('Decide by').fill('2099-01-30');
}

test('add two offers, compare them, save a priority, and role-play the recruiter call with the coach', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/roles');
  await page.getByRole('link', { name: 'Compare offers' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Offers' })).toBeVisible();
  await addOffer(page, FERROUS, ferrousTerms);
  await addOffer(page, NORTHWIND, northwindTerms);

  const table = page.getByRole('table', { name: 'Your offers side by side' });
  await expect(table.getByRole('columnheader')).toHaveText(['Ferrous Pay · EM II', 'Northwind Robotics · M2']);
  await expect(table.getByRole('row', { name: /^Year 1 total/ })).toContainText('253,000 + options');
  await expect(table.getByRole('row', { name: /^Year 1 total/ })).toContainText('471,750');
  await expect(table.getByRole('row', { name: /^Equity/ })).toContainText('0.08% options · strike 4.10');
  await expect(page.getByText(/^Offer terms stay in your library folder\./)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await noSeriousViolations(page);

  const priorities = page.getByRole('region', { name: 'What matters to you' });
  await priorities.getByRole('button', { name: 'Cash' }).click();
  await expect(priorities.getByRole('button', { name: 'Cash' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('region', { name: 'What matters to you' }).getByRole('button', { name: 'Cash' })).toHaveAttribute('aria-pressed', 'true');

  const steps = page.getByRole('region', { name: 'Negotiation coach' });
  await expect(steps.getByRole('listitem').first()).toContainText('Ferrous Pay decides first (Jan 24): ask for more time to weigh Northwind Robotics');
  await steps.getByRole('link', { name: 'Role-play the call: Ferrous Pay' }).first().click();

  await expect(page.getByRole('radio', { name: 'Offers and negotiation' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('Offer: Ferrous Pay · EM II')).toBeVisible();
  await expect(page.getByLabel('Message the coach')).toHaveValue(/^Let's role-play my call with the Ferrous Pay recruiter\./);
  await expect(page.getByText('Offer terms go to the fake provider with your next message.')).toBeVisible();
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('log', { name: 'Conversation' })).toContainText('(As the Ferrous Pay recruiter) Thanks for calling.');
  await noSeriousViolations(page);
});
