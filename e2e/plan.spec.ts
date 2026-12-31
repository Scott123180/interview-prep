import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';
import { answerByTyping } from './support/live.ts';

// Without a plan, Today nudges to Getting started and Practice opens on All options (013). Then
// one journey (012, 013): add a role → Getting started → build the plan (fake planner in
// e2e/fixtures/ai-script.yaml) → Today picks the role's item → Start → finish a one-question
// session → the pick moves on and the week's progress moves → the item is done by that session
// → change the rules → undo it. Then (014) a plan written behind schedule: Today's banner → Re-plan
// → Trim's preview → Apply → Undo. The spec adds its own role; no other spec writes the plan
// (D-184), and its tests run in order (D-199). Other specs open Practice with `tab=all`.

const { libraryDir } = e2eEnvironment('e2e');
const ITEM = 'Heron incident mock';
const RULES = 'Rules: practice days Mon, Wed, Thu (was Mon, Wed, Thu, Sat); 1 item moved';

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

test.describe.configure({ mode: 'serial' });

/** The local day `days` from now (the server's clock), as `YYYY-MM-DD`. */
function dayFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function addRole(page: Page): Promise<string> {
  // The onsite in two days makes the role's plan item the coach's pick (D-199).
  const created = await page.request.post('/api/roles', { data: { company: 'Heron Labs', title: 'Senior EM', track: 'em', stage: 'interviewing', rounds: [{ name: 'Onsite', date: dayFromNow(2) }] } });
  expect(created.status()).toBe(201);
  const slug = ((await created.json()) as { role: { slug: string } }).role.slug;
  expect(slug).toBe('heron-labs-senior-em');
  expect((await page.request.put(`/api/roles/${slug}/level`, { data: { level: 'senior_em' } })).ok()).toBe(true);
  return slug;
}

async function buildPlan(page: Page) {
  await page.goto('/plan');
  await page.getByRole('link', { name: 'Get started' }).click();
  await expect(page.getByRole('heading', { level: 1, name: "Let's build your prep plan" })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Engineering manager', exact: true }).check();
  await page.getByRole('radio', { name: 'Senior EM', exact: true }).check();
  await page.getByRole('spinbutton', { name: 'Weeks' }).fill('2');
  await page.getByRole('checkbox', { name: /^Heron Labs · Senior EM/ }).check();
  await expectNoSeriousA11yIssues(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText(/Sent to the planner \(Fake provider/)).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Build my plan' }).click();
  await expect(page.getByRole('heading', { name: 'Draft plan · Foundation + 1 role overlay · 5 h a week' })).toBeVisible();
  await page.getByRole('link', { name: 'Open my plan' }).click();
}

async function answerOneQuestion(page: Page) {
  const log = page.getByRole('log', { name: 'Conversation' });
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  await expect(log).toContainText('Tell me about a time you strongly disagreed');
  await answerByTyping(page);
  await answer.fill('I led the incident call and we rolled back in ten minutes.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(log).toContainText('What would you do differently next time?');
  await answer.fill('I would page the on-call lead sooner.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('Interview complete.')).toBeVisible();
}

test('without a plan, Today nudges to Getting started and Practice opens on All options', async ({ page }) => {
  await page.goto('/today');
  const pick = page.getByRole('region', { name: "Coach's pick" });
  await expect(pick).toContainText('No plan yet.');
  await expect(pick.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/plan/start');
  await expect(page.getByRole('region', { name: 'This week' })).toHaveCount(0);
  await expectNoSeriousA11yIssues(page);
  await page.goto('/practice');
  await expect(page.getByRole('tab', { name: 'All options' })).toHaveAttribute('aria-selected', 'true');
});

/** Today's pick is the role's item; Start opens Practice prefilled and a finished session moves the pick and the week on. */
async function practiceFromToday(page: Page) {
  await page.goto('/today');
  const week = page.getByRole('region', { name: 'This week' });
  await expect(week).toContainText('Week 1 · 0 of 2 done');
  await expect(page.getByRole('region', { name: 'Coming up' })).toContainText('Heron Labs · Onsite');
  const pick = page.getByRole('region', { name: "Coach's pick" });
  await expect(pick.getByRole('heading', { name: ITEM })).toBeVisible();
  await expect(pick).toContainText('This is the nearest date on your calendar');
  await expect(pick).toContainText('also counts toward Foundation');
  await expectNoSeriousA11yIssues(page);

  await page.goto('/practice');
  await expect(page.getByRole('tab', { name: "Coach's pick" })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('list', { name: 'Recommendations' }).getByRole('heading', { name: ITEM })).toBeVisible();

  await page.goto('/today');
  await pick.getByRole('link', { name: `Start: ${ITEM}` }).click();
  await expect(page.getByRole('radio', { name: 'Heron Labs · Senior EM' })).toBeChecked();
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await answerOneQuestion(page);

  await page.goto('/today');
  await expect(week).toContainText('Week 1 · 1 of 2 done');
  await expect(pick.getByRole('heading', { level: 2 })).not.toHaveText(ITEM);
  await expect(pick).toContainText('Reasons by the coach');
}

test('build a plan, practice the pick from Today, and undo a rules change', async ({ page }) => {
  const slug = await addRole(page);
  await buildPlan(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Prep plan' })).toBeVisible();
  expect(await readFile(join(libraryDir, 'plans', 'main', 'plan.yaml'), 'utf8')).toContain(`- id: ${slug}`);
  await expect(page.getByRole('region', { name: 'Week 2' })).toContainText('Managing an underperformer');
  await expectNoSeriousA11yIssues(page);

  await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Heron Labs' }).click();
  await expect(page).toHaveURL(/layer=heron-labs-senior-em/);
  const week1 = page.getByRole('region', { name: 'Week 1' });
  await expect(week1).not.toContainText('Write six core stories');
  await expect(week1.getByRole('link', { name: `Practice: ${ITEM}` })).toBeVisible();
  await practiceFromToday(page);

  await page.goto(`/plan?layer=${slug}`);
  const item = page.getByRole('region', { name: 'Week 1' }).getByRole('listitem').filter({ hasText: ITEM });
  await expect(item).toContainText('✓ Done');
  await expect(item.getByRole('link', { name: 'session' })).toBeVisible();

  const rules = page.getByRole('region', { name: 'Plan rules' });
  await rules.getByRole('button', { name: 'Edit rules' }).click();
  await rules.getByRole('checkbox', { name: 'Sat' }).uncheck();
  await rules.getByRole('button', { name: 'Save rules' }).click();
  await expect(rules).toContainText('Practice days: Mon, Wed, Thu');
  await expect(item).toContainText('45 min · Thu');
  const changes = page.getByRole('region', { name: 'What changed' });
  await changes.getByRole('button', { name: `Undo: ${RULES}` }).click();
  await expect(changes).toContainText(`Undid: ${RULES}`);
  await expect(rules).toContainText('Practice days: Mon, Wed, Thu, Sat');
  await expect(item).toContainText('45 min · Sat');

  // FR-032: with the plan built, neither screen scrolls sideways at 360 px.
  await page.setViewportSize({ width: 360, height: 740 });
  for (const { path, heading } of [{ path: '/plan', heading: 'Prep plan' }, { path: '/plan/start', heading: "Let's build your prep plan" }, { path: '/today', heading: 'Today' }, { path: '/practice', heading: 'Practice' }]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  }
});


/**
 * A plan that started last Monday with 2 h a week, every day a practice day: last week's two items
 * were missed (1 h 45, behind), and more is left than fits, so Trim drops the lowest-value item
 * ("Read engineering blogs") whatever the weekday. JSON is YAML.
 */
async function writeBehindPlan(slug: string) {
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 7);
  const start = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
  const item = (id: string, title: string, layer: string, kind: string, minutes: number, day?: string) => ({ id, title, layer, also: [], kind, minutes, ...(day ? { day } : {}), reason: 'Why.' });
  const plan = {
    start, weekly_minutes: 120, generated: new Date().toISOString(), generated_with: { provider: 'fake', model: 'fake', effort: 'high' }, note: 'Behind on purpose.',
    rules: { practice_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], max_mocks_per_week: 2, foundation_floor: 25 },
    layers: [{ id: 'foundation', summary: 'Core.', rounds: [] }, { id: slug, summary: 'Heron prep.', rounds: [{ name: 'Onsite', date: dayFromNow(2) }] }],
    weeks: [
      { theme: 'Stories', items: [item('i1', 'Write six core stories', 'foundation', 'story', 60, 'mon'), item('i2', 'Heron values drill', slug, 'drill', 45, 'mon')] },
      { theme: 'People', items: [item('i3', 'Read engineering blogs', 'foundation', 'research-later', 45), item('i4', 'Managing an underperformer', 'foundation', 'drill', 45)] },
      { theme: 'Depth', items: [item('i5', 'Estimates drill', 'foundation', 'drill', 60), item('i6', 'Incident review', 'foundation', 'review', 60)] },
    ],
    readiness: [],
  };
  await writeFile(join(libraryDir, 'plans', 'main', 'plan.yaml'), JSON.stringify(plan, null, 2));
}

test("behind schedule and at risk: Today's banner, Trim's preview, Apply and Undo", async ({ page }) => {
  await writeBehindPlan('heron-labs-senior-em');
  await page.goto('/today');
  const banner = page.getByRole('complementary', { name: 'Behind schedule' });
  await expect(banner).toContainText("Heron Labs's Onsite is in 2 days with 1 item open (45 min).");
  await banner.getByRole('link', { name: 'Re-plan' }).click();

  await expect(page.getByRole('heading', { level: 1, name: "You're a bit behind. Let's re-plan." })).toBeVisible();
  await expect(page.getByRole('radio', { name: /Trim to essentials/ })).toBeChecked();
  const diff = page.getByRole('region', { name: 'What Trim to essentials changes' });
  await expect(diff.getByRole('listitem').filter({ hasText: 'Read engineering blogs' })).toContainText('research can wait');
  await expectNoSeriousA11yIssues(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Prep plan' })).toBeVisible();
  await expect(page.getByText(/^Applied: /)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Week 2' })).not.toContainText('Read engineering blogs');
  const changes = page.getByRole('region', { name: 'What changed' });
  await expect(changes).toContainText('Re-plan: Trim to essentials');
  await changes.getByRole('button', { name: /^Undo: Re-plan: Trim to essentials/ }).click();
  await expect(page.getByRole('region', { name: 'Week 2' })).toContainText('Read engineering blogs');
});

test('debrief with the coach from a feedback report: its plan change, Apply and Undo (015)', async ({ page }) => {
  await writeBehindPlan('heron-labs-senior-em');
  await page.goto('/feedback/2026-12-09-behavioral-hiring-manager');
  await page.getByRole('link', { name: 'Debrief with coach' }).click();

  await expect(page.getByRole('radio', { name: 'Debrief a session' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText(/^Debrief: Behavioral mock/)).toBeVisible();
  const panel = page.getByRole('complementary', { name: 'The coach can see' });
  await expect(panel.getByText(/^Sent with your next message: this session \(transcript and report\); prep plan/)).toBeVisible();
  await page.getByRole('button', { name: 'Send' }).click();

  const card = page.getByRole('region', { name: 'Proposed plan change' });
  await expect(page.getByRole('log', { name: 'Conversation' })).toContainText('Your story ends before the result.');
  await expect(page.getByRole('log', { name: 'Conversation' })).not.toContainText('plan-change');
  const diff = card.getByRole('region', { name: 'What “Practice closing with a result” changes' });
  await expect(diff).toContainText('Read engineering blogs');
  await expect(diff).toContainText('Retell the launch story with a result');
  await expectNoSeriousA11yIssues(page);
  await card.getByRole('button', { name: 'Apply' }).click();
  await expect(card).toContainText('Applied. Undo any time from What changed.');

  await card.getByRole('link', { name: 'Open plan' }).click();
  await expect(page.getByRole('region', { name: 'Week 2' })).toContainText('Retell the launch story with a result');
  await expect(page.getByRole('region', { name: 'Week 2' })).not.toContainText('Read engineering blogs');
  await expect(page.getByRole('region', { name: 'What changed' })).toContainText('Coach: Practice closing with a result');

  await page.goBack();
  await page.getByRole('region', { name: 'Proposed plan change' }).getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('region', { name: 'Proposed plan change' })).toContainText('Applied, then undone.');
  await page.goto('/plan');
  await expect(page.getByRole('region', { name: 'Week 2' })).toContainText('Read engineering blogs');
  await expect(page.getByRole('region', { name: 'Week 2' })).not.toContainText('Retell the launch story');
});
