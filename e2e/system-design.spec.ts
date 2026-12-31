import { existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { answerByTyping } from './support/live.ts';

// A system design round (020) against the fake interviewer and grader in e2e/fixtures/ai-script.yaml.
// The diagram is drawn through the dev-only canvas hook (Excalidraw's own imperative API, D-332):
// two labeled boxes and an arrow bound to both. No CLI is ever started (constitution II, III).

const DIAGRAM = [
  { type: 'rectangle', id: 'client', x: 80, y: 80, width: 160, height: 80, label: { text: 'Client' } },
  { type: 'rectangle', id: 'api', x: 420, y: 80, width: 160, height: 80, label: { text: 'API server' } },
  { type: 'arrow', x: 240, y: 120, width: 180, height: 0, start: { id: 'client' }, end: { id: 'api' }, label: { text: 'upload' } },
];

type CanvasHook = { __designCanvas?: { draw: (skeletons: unknown[]) => void } };

async function seriousViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/** One window: the page itself never scrolls, each pane scrolls inside (037, as the coding round's 036). */
async function expectOneWindow(page: Page) {
  const { page: height, window: inner } = await page.evaluate(() => ({ page: document.documentElement.scrollHeight, window: window.innerHeight }));
  expect(height).toBeLessThanOrEqual(inner);
}

/** Every pill, tag and button in the header keeps its text inside, and nothing runs past the header's edge (D-557, D-575). */
async function spilled(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.ws-head button, .ws-head .tag, .ws-head .badge, .ws-head select, .ws-head a, .tabs-pane .tab, .tabs-bar .tab, .ws-dock button')]
      .filter((el) => el.checkVisibility() && el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.textContent ?? ''} (${el.scrollWidth} > ${el.clientWidth})`)
      .concat([...document.querySelectorAll<HTMLElement>('.ws-head')].filter((head) => head.scrollWidth > head.clientWidth + 1).map((head) => `header (${head.scrollWidth} > ${head.clientWidth})`)),
  );
}

async function startRound(page: Page) {
  await page.goto('/question-bank/questions/design-photo-storage');
  await page.getByRole('link', { name: 'Practice this question' }).click();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page.getByRole('region', { name: 'Interviewer', exact: true })).toContainText('Start with the requirements.');
}

async function draw(page: Page) {
  await page.waitForFunction(() => (window as CanvasHook).__designCanvas !== undefined);
  await page.evaluate((skeletons) => (window as CanvasHook).__designCanvas!.draw(skeletons), DIAGRAM);
}

test('draw, talk through phases, end, read the design report and see the diagram in History', async ({ page }) => {
  const outside: string[] = [];
  const fonts: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.hostname !== '127.0.0.1' && url.protocol !== 'data:' && url.protocol !== 'blob:') outside.push(request.url());
    if (url.pathname.startsWith('/excalidraw-assets/fonts/')) fonts.push(url.pathname);
  });

  // 1280 × 800: the seven phase pills fit with the short title (037), and the answer box is checked whole at this size.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/question-bank/questions/design-photo-storage');
  await page.getByRole('link', { name: 'Practice this question' }).click();
  await expect(page.getByRole('radio', { name: /^System design/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: '45 min' })).toBeChecked();
  await page.getByRole('button', { name: 'Start interview' }).click();

  await expect(page).toHaveURL(/\/live\/\d{4}-\d{2}-\d{2}-system-design-/);
  await expect(page.getByRole('heading', { level: 1, name: /^System design · / })).toBeVisible();
  const interviewer = page.getByRole('region', { name: 'Interviewer', exact: true });
  await expect(interviewer).toContainText('Start with the requirements.');
  await expect(page.getByRole('button', { name: /^Requirements, current/ })).toBeVisible();
  await expectOneWindow(page);

  await draw(page);
  // Nothing on the canvas leads off the machine: no library browser, no external links, no web embeds (FR-004).
  const canvas = page.getByRole('group', { name: 'Drawing canvas' });
  await expect(canvas.locator('.default-sidebar-trigger')).toBeHidden();
  await canvas.getByRole('button', { name: 'Canvas menu' }).click();
  await expect(canvas.locator('.dropdown-menu')).toBeVisible();
  await expect(canvas.locator('a[href^="http"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await canvas.getByTitle('More tools').click();
  await expect(canvas.getByText('Frame tool')).toBeVisible();
  await expect(canvas.getByText('Web Embed')).toBeHidden();
  await page.keyboard.press('Escape');
  await page.getByRole('textbox', { name: 'Notes' }).fill('- families share albums\n- photos up to 10 MB');
  const notes = page.getByRole('region', { name: 'Notes', exact: true });
  await expect(notes.getByRole('status')).toHaveText('Saved');
  await notes.getByRole('tab', { name: 'What the interviewer sees' }).click();
  await expect(notes.getByRole('tabpanel')).toContainText('Connections: Client → API server (upload)');
  await notes.getByRole('tab', { name: 'Notes' }).click();
  await expect(page.getByRole('textbox', { name: 'Notes' })).toHaveValue('- families share albums\n- photos up to 10 MB');

  await answerByTyping(page);
  // The whole answer box sits beside the canvas at 1280 × 800: no scrolling to talk (037, M11 gate).
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Send answer' })).toBeInViewport({ ratio: 1 });
  await page.getByRole('textbox', { name: 'Your answer' }).fill('Families upload photos from the client to an API server.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(interviewer).toContainText('I see these components: Client; API server.');

  await page.getByRole('textbox', { name: 'Your answer' }).fill('Albums are shared with invited family members.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText('The interviewer suggests moving to Estimates.')).toBeVisible();
  await page.getByRole('button', { name: 'Move on' }).click();
  await expect(page.getByRole('button', { name: /^Estimates, current/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Requirements, done/ })).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();

  const review = page.getByRole('region', { name: 'Phase review' });
  await expect(review).toBeVisible({ timeout: 15_000 });
  await expect(review.getByRole('row', { name: /^Requirements .* Clear users and sharing rules\.$/ })).toBeVisible();
  await expect(review.getByRole('row', { name: /^Deep dive Not reached/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Diagram comments' })).toContainText('Add object storage for the photo bytes');
  await expect(page.getByRole('img', { name: 'Requirements and scoping: 3 out of 5' })).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  const file = (await page.locator('code').first().textContent()) ?? '';
  const sessionDir = dirname(file);
  const scene = JSON.parse(readFileSync(`${sessionDir}/diagram.excalidraw`, 'utf8')) as { type: string; elements: { type: string }[] };
  expect(scene.type).toBe('excalidraw');
  expect(scene.elements.filter((e) => e.type === 'rectangle')).toHaveLength(2);
  expect(readFileSync(`${sessionDir}/notes.md`, 'utf8')).toBe('- families share albums\n- photos up to 10 MB');
  const session = readFileSync(file, 'utf8');
  expect(session).toContain('phase: estimates');
  expect(session).toContain('Components: ');
  expect(existsSync(`${sessionDir}/feedback.md`)).toBe(true);
  expect(readFileSync(`${sessionDir}/feedback.md`, 'utf8')).toContain('## Phase review');

  await page.goto(`/history/${sessionDir.split('/').at(-1)}`);
  const diagram = page.getByRole('region', { name: 'Diagram', exact: true });
  await expect(diagram.getByRole('group', { name: 'Final diagram (read-only)' }).locator('canvas').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('region', { name: 'Notes', exact: true })).toContainText('families share albums');
  await expect(page.getByRole('heading', { name: 'Scratchpad' })).toHaveCount(0);

  // Offline: the canvas fonts come from the app, and nothing is fetched from another host (FR-004).
  expect(fonts.length).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});

test('the design round fits one window at every width: header measured, answer box in view, canvas large, phone tabs (037)', async ({ page }) => {
  test.setTimeout(60_000);
  await startRound(page);
  await page.waitForFunction(() => (window as CanvasHook).__designCanvas !== undefined);
  for (const width of [1440, 1280, 1180, 1080, 1000, 900, 800, 600, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => spilled(page), { message: `at ${width} px` }).toEqual([]);
    const stepper = page.getByRole('group', { name: 'Phases' });
    if (width >= 1440) await expect(stepper).toBeVisible();
    else if (width <= 900) await expect(page.getByRole('combobox', { name: 'Phase' })).toBeVisible();
    else await expect(stepper.or(page.getByRole('combobox', { name: 'Phase' }))).toBeVisible();
    await expectOneWindow(page);
  }
  // At 1280 × 800 the canvas is the largest area and the whole answer input is in view.
  await page.setViewportSize({ width: 1280, height: 800 });
  await answerByTyping(page);
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Send answer' })).toBeInViewport({ ratio: 1 });
  const canvas = await page.getByRole('group', { name: 'Drawing canvas' }).boundingBox();
  expect(canvas?.width).toBeGreaterThanOrEqual(700);
  expect(canvas?.height).toBeGreaterThanOrEqual(450);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expectOneWindow(page);
  // Keyboard resize of the notes.
  const bar = page.getByRole('separator', { name: 'Resize diagram and notes' });
  await bar.focus();
  await page.keyboard.press('ArrowUp');
  await expect(bar).toHaveAttribute('aria-valuenow', '35');
  // A phone: one column with a tab bar; the answer input stays on every tab; the canvas is drawn when its tab opens.
  await page.setViewportSize({ width: 360, height: 740 });
  const areas = page.getByRole('tablist', { name: 'Round areas' });
  await areas.getByRole('tab', { name: 'Notes' }).click();
  await expect(page.getByRole('textbox', { name: 'Notes' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeInViewport({ ratio: 1 });
  await areas.getByRole('tab', { name: 'Problem' }).click();
  await expect(page.getByRole('region', { name: 'Problem', exact: true })).toContainText('Design photo storage for a family-sharing app');
  await areas.getByRole('tab', { name: 'Diagram' }).click();
  const drawn = page.getByRole('group', { name: 'Drawing canvas' }).locator('canvas').first();
  await expect.poll(async () => (await drawn.boundingBox())?.width ?? 0, { message: 'canvas width after the tab switch' }).toBeGreaterThan(300);
  await expect.poll(async () => (await drawn.boundingBox())?.height ?? 0, { message: 'canvas height after the tab switch' }).toBeGreaterThan(200);
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeInViewport({ ratio: 1 });
  await expectOneWindow(page);
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();
});
