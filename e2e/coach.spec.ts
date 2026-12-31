import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Ask mode with every source off (015): the "what is sent" summary says only your messages go,
// the conversation is saved as a file, listed, resumed and deleted. It never writes the plan
// (D-184); the debrief journey with a plan change is the last test of e2e/plan.spec.ts (D-233).

const QUESTION = 'How should I split my week between stories and mocks?';
/** Every recording is heard as this line (e2e/fixtures/stt-script.yaml, the fake speech to text). */
const HEARD = 'Um, the situation was a launch date disagreement and I brought data to the team, you know.';

/** Choose Typing once speech to text is known, so the choice is not overturned when it reports ready. */
async function messageByTyping(page: Page) {
  const group = page.getByRole('group', { name: 'Message by' });
  await expect(group.getByRole('radio', { name: /^Push to talk/ })).toBeEnabled({ timeout: 10_000 });
  await group.getByRole('radio', { name: 'Typing' }).check();
}

test('ask the coach with nothing shared, then resume and delete the conversation', async ({ page }) => {
  await page.goto('/today');
  await page.getByRole('link', { name: 'Ask the coach' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Coach' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Ask anything' })).toHaveAttribute('aria-checked', 'true');

  const panel = page.getByRole('complementary', { name: 'The coach can see' });
  await expect(panel.getByText(/^Coach runs on the fake provider/)).toBeVisible();
  await expect(panel.getByRole('checkbox', { name: 'Story bank' })).toBeChecked();
  for (const name of ['Prep plan', 'Roles', 'Recent sessions and reports', 'Story bank']) {
    const box = panel.getByRole('checkbox', { name, exact: true });
    if (await box.isChecked()) await box.uncheck();
  }
  await expect(panel.getByRole('checkbox', { name: 'Inbox items' })).not.toBeChecked();
  await expect(panel.getByText('Only your messages are sent.')).toBeVisible();
  await expect(panel.getByText('See exactly what is sent')).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  // With speech to text ready the coach opens on Push to talk (027, D-453); this journey types.
  await messageByTyping(page);
  await page.getByRole('textbox', { name: 'Message the coach' }).fill(QUESTION);
  await page.getByRole('button', { name: 'Send' }).click();
  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('Spend most of this week on your stories, then one mock.');
  await expect(page).toHaveURL(/\/coach\/\d{4}-\d{2}-\d{2}-ask-how-should-i-split-my-week$/);

  // Resume: a new conversation, then back to the saved one from the list.
  await page.getByRole('link', { name: 'New conversation' }).click();
  await expect(log).not.toContainText(QUESTION);
  const list = page.getByRole('region', { name: 'Conversations' });
  await list.getByRole('link', { name: QUESTION }).click();
  await expect(log).toContainText(QUESTION);
  await expect(panel.getByText('Only your messages are sent.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Message the coach' }).fill('And on a busy week?');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(log.getByRole('listitem').filter({ hasText: 'Spend most of this week' })).toHaveCount(2);

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.reload();
  await expect(log.getByRole('listitem').filter({ hasText: 'And on a busy week?' })).toHaveCount(1);
  page.once('dialog', (dialog) => void dialog.accept());
  await list.getByRole('button', { name: `Delete ${QUESTION}` }).click();
  await expect(page).toHaveURL(/\/coach$/);
  await expect(list.getByRole('link', { name: QUESTION })).toHaveCount(0);
});

// Dictation (027): Chromium's fake microphone and the fake speech to text, headless.
test('dictate to the coach with push to talk: record, review, edit, send; switch to Typing keeps the words', async ({ page }) => {
  await page.goto('/coach');
  const group = page.getByRole('group', { name: 'Message by' });
  await expect(group.getByRole('radio', { name: /^Push to talk/ })).toBeChecked({ timeout: 10_000 });
  await expect(page.getByText('Your voice is transcribed on this computer; only the text you send goes to the coach.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message the coach' })).toHaveCount(0);

  const voice = page.getByRole('region', { name: 'Talk to the coach' });
  await voice.getByRole('button', { name: 'Talk to the coach' }).click();
  await expect(voice.getByLabel('Recording time')).toHaveText('0:01');
  await voice.getByRole('button', { name: 'Stop recording' }).click();
  const transcript = page.getByRole('region', { name: 'Review before sending' }).getByRole('textbox', { name: 'Transcript' });
  await expect(transcript).toHaveValue(HEARD);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);

  await transcript.fill('How do I tell my launch story?');
  await voice.getByRole('button', { name: 'Send' }).click();
  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('YouHow do I tell my launch story?');
  await expect(log).toContainText('Spend most of this week on your stories, then one mock.');
  await expect(page).toHaveURL(/\/coach\/\d{4}-\d{2}-\d{2}-ask-how-do-i-tell-my-launch$/);

  // A second take, then Typing: the transcript moves into the typed box and nothing is sent.
  await voice.getByRole('button', { name: 'Talk to the coach' }).click();
  await expect(voice.getByLabel('Recording time')).toHaveText('0:01');
  await voice.getByRole('button', { name: 'Stop recording' }).click();
  await expect(transcript).toHaveValue(HEARD);
  await group.getByRole('radio', { name: 'Typing' }).check();
  await expect(page.getByRole('textbox', { name: 'Message the coach' })).toHaveValue(HEARD);
  await expect(log.getByRole('listitem').filter({ hasText: 'Spend most of this week' })).toHaveCount(1);

  await page.setViewportSize({ width: 360, height: 740 });
  await group.getByRole('radio', { name: /^Push to talk/ }).check();
  await expect(voice).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.setViewportSize({ width: 1280, height: 800 });

  // Leave the shared library as it was.
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('region', { name: 'Conversations' }).getByRole('button', { name: 'Delete How do I tell my launch story?' }).click();
  await expect(page).toHaveURL(/\/coach$/);
});
