import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

// Two journeys (008) over the fixture sessions seeded from e2e/fixtures/library/ (no AI call).
// Practice journeys add sessions dated today in parallel, so these filter to the fixtures' dates.

const { libraryDir } = e2eEnvironment('e2e');
const GRADED = '2026-12-09-behavioral-hiring-manager';
const UNGRADED = '2026-11-12-open-ended-friendly-recruiter';

// Labels in the browser's (= this machine's) time zone, as the app shows them.
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const GRADED_START = '2026-12-09T16:00:00.000Z';

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

test('filter and search History, read a session and its report, then delete another session', async ({ page }) => {
  await page.goto('/history');
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
  await expect(page.getByRole('link', { name: day(GRADED_START) })).toBeVisible();

  // Each filter writes the address; wait for it before the next, so none is lost under load.
  await page.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Behavioral' });
  await expect(page).toHaveURL(/type=behavioral/);
  await page.getByRole('combobox', { name: 'Grading' }).selectOption({ label: 'Lean hire' });
  await expect(page).toHaveURL(/grading=lean-hire/);
  await page.getByLabel('From', { exact: true }).fill('2026-12-01');
  await expect(page).toHaveURL(/from=2026-12-01/);
  await page.getByLabel('To', { exact: true }).fill(localDate('2026-12-14T12:00:00.000Z'));
  await expect(page).toHaveURL(/to=2026-12-14/);
  await page.getByRole('searchbox', { name: 'Search transcripts' }).fill('canary rollout');
  await page.getByRole('button', { name: 'Search' }).click();

  await expect(page).toHaveURL(/type=behavioral&grading=lean-hire&from=2026-12-01&to=2026-12-14&q=canary\+rollout/);
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(1);
  await expect(rows.locator('mark', { hasText: 'canary' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Grading' })).toHaveValue('lean-hire');
  await expect(rows).toHaveCount(1);
  await expectNoSeriousA11yIssues(page);

  await rows.getByRole('link', { name: day(GRADED_START) }).click();
  await expect(page).toHaveURL(new RegExp(`/history/${GRADED}$`));
  await expect(page.getByRole('heading', { level: 1, name: /^Behavioral mock — / })).toBeVisible();
  const first = page.getByRole('region', { name: 'Q1 · Leading a production incident' });
  await expect(first).toContainText('4/5');
  await expect(first).toContainText('You: During a canary rollout');
  await expect(page.getByRole('region', { name: 'Scratchpad' })).toContainText('canary: 4% errors, 22 min rollback');
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('link', { name: 'See feedback report' }).click();
  await expect(page.getByText('Lean hire at Senior EM')).toBeVisible();

  await page.goto(`/history/${UNGRADED}`);
  await expect(page.getByRole('link', { name: 'Grade this session' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete session' }).click();
  await page.getByRole('group', { name: 'Confirm delete' }).getByRole('button', { name: 'Delete session' }).click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(page.getByRole('status')).toHaveText(/^Deleted the session from Nov 1[12]\.$/);
  expect(existsSync(join(libraryDir, 'sessions', UNGRADED))).toBe(false);
});

test('compare two attempts at a question side by side', async ({ page }) => {
  await page.goto('/question-bank/questions/behavioral-led-incident');
  const card = page.getByRole('region', { name: 'Your attempts' });
  const attempts = card.getByRole('listitem', { name: /^Attempt / });
  await expect(attempts).toHaveCount(2);
  await expect(attempts.first()).toContainText('Lean hire');
  await expect(card.getByText('Strong: "We rolled back in 22 minutes."')).toBeVisible();

  await card.getByRole('checkbox').first().check();
  await card.getByRole('checkbox').last().check();

  const columns = page.getByRole('region', { name: 'Comparison' }).getByRole('article');
  await expect(columns).toHaveCount(2);
  await expect(columns.first()).toContainText('Bar raiser');
  await expect(columns.first()).toContainText('2/5');
  await expect(columns.first().getByRole('list', { name: 'Gaps' })).toContainText('No incident roles');
  await expect(columns.last()).toContainText('4/5');
  await expect(columns.last()).toContainText('You: During a canary rollout');
  await expectNoSeriousA11yIssues(page);
});

// A coach conversation written into the run's library (030): a unique word keeps it apart from the
// conversations the coach journeys add in parallel.
const CHAT = '2026-12-10-check-in-history-journey';
const chatFile = `---
mode: check-in
title: Holiday week with marmalade
created: 2026-12-10T12:00:00.000Z
updated: 2026-12-10T12:05:00.000Z
sources:
  plan: true
  roles: null
  sessions: true
  inbox: false
ai:
  provider: fake
  model: claude-opus-5-5
  effort: medium
proposals:
  - id: c1
    message: 1
    summary: A lighter holiday week
    state: applied
    changes: []
---
# Holiday week with marmalade

## You · 2026-12-10T12:00:00.000Z

I only have three hours next week; my marmalade stall needs me.

## Coach · 2026-12-10T12:01:00.000Z

Then keep the incident drill and move the design mock.
`;

test('find a coach conversation in History by search and the Coach chats filter, and open it', async ({ page }) => {
  mkdirSync(join(libraryDir, 'coach'), { recursive: true });
  writeFileSync(join(libraryDir, 'coach', `${CHAT}.md`), chatFile);

  await page.goto('/history');
  await page.getByRole('searchbox', { name: 'Search transcripts' }).fill('Marmalade');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/q=Marmalade/);
  const row = page.getByRole('main').getByRole('listitem');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Coach · Weekly check-in · Holiday week with marmalade · 2 messages');
  await expect(row.locator('mark', { hasText: 'marmalade' }).first()).toBeVisible();
  await expect(row.getByText('Plan changed')).toBeVisible();
  await expect(row).toContainText('A lighter holiday week');

  await page.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Coach chats' });
  await expect(page).toHaveURL(/type=coach-chats/);
  await expect(page.getByRole('combobox', { name: 'Persona' })).toHaveCount(0);
  await expect(row).toHaveCount(1);
  await expectNoSeriousA11yIssues(page);

  await page.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Behavioral' });
  await expect(page).toHaveURL(/type=behavioral/);
  await expect(page.getByText('No session matches these filters.')).toBeVisible();
  await page.getByRole('combobox', { name: 'Type' }).selectOption({ label: 'Coach chats' });
  await expect(row).toHaveCount(1);

  await row.getByRole('link', { name: day('2026-12-10T12:00:00.000Z') }).click();
  await expect(page).toHaveURL(new RegExp(`/coach/${CHAT}$`));
  await expect(page.getByText('Then keep the incident drill and move the design mock.')).toBeVisible();
});
