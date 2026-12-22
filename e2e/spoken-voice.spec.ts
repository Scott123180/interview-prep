import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// Spoken voice with the fake text to speech (e2e/fixtures/tts-script.yaml): every sentence is a short
// silent WAV played by the app's one audio element; headless, no Piper, no model (constitution III).

const GRADED = '2026-12-09-behavioral-hiring-manager';

/** The app's shared speech element counts playbacks started and played to the end (D-269). */
const played = (page: Page) => page.evaluate(() => Number(document.querySelector<HTMLAudioElement>('audio[data-speech]')?.dataset.ended ?? 0));

async function expectNoSeriousA11yIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
}

test('voice-on interview: the question is spoken, Replay speaks it again, the text can be hidden', async ({ page }) => {
  await page.goto('/practice?tab=all');
  await page.getByRole('radio', { name: '1 question' }).check();
  await page.getByRole('combobox', { name: 'Subcategory' }).selectOption({ label: 'Conflict' });
  await expect(page.getByRole('checkbox', { name: /^Interviewer voice/ })).toBeChecked();
  await page.getByRole('button', { name: 'Start interview' }).click();

  const log = page.getByRole('log', { name: 'Conversation' });
  await expect(log).toContainText('Tell me about a time you strongly disagreed with someone at work.');
  const voice = page.getByRole('region', { name: 'Interviewer voice' });
  await expect(voice.getByRole('checkbox', { name: "Speak the interviewer's turns" })).toBeChecked();
  // "Hello, thanks for making the time." and the question: two sentences, each played to its end.
  await expect.poll(() => played(page)).toBeGreaterThanOrEqual(2);
  await expect(voice.getByRole('button', { name: 'Replay' })).toBeEnabled();

  const before = await played(page);
  await voice.getByRole('button', { name: 'Replay' }).click();
  await expect.poll(() => played(page)).toBeGreaterThanOrEqual(before + 2);

  await voice.getByRole('button', { name: 'Hide interviewer text' }).click();
  await expect(voice.getByRole('button', { name: 'Show interviewer text' })).toHaveAttribute('aria-pressed', 'true');
  await expect(log).not.toContainText('strongly disagreed');
  await expect(log).toContainText('Text hidden');
  await expectNoSeriousA11yIssues(page);

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await voice.getByRole('button', { name: 'Show interviewer text' }).click();
  await expect(log).toContainText('strongly disagreed');
});

test('History replays a kept answer recording to its end', async ({ page }) => {
  await page.goto(`/history/${GRADED}`);
  const player = page.getByRole('figure', { name: 'Your answer, recorded' });
  await expect(player).toHaveCount(1);
  const audio = player.locator('audio');
  await expect(audio).toHaveAttribute('src', `/api/sessions/${GRADED}/audio/answer-1.wav`);
  const ended = await audio.evaluate((a: HTMLAudioElement) => new Promise<boolean>((resolve, reject) => {
    a.onended = () => resolve(true);
    a.onerror = () => reject(new Error('the recording did not load'));
    void a.play();
  }));
  expect(ended).toBe(true);
});

test('Listen to feedback reads the report summary in the coach voice', async ({ page }) => {
  await page.goto(`/feedback/${GRADED}`);
  const card = page.getByRole('region', { name: 'Listen to feedback' });
  const before = await played(page);
  await card.getByRole('button', { name: 'Listen to feedback' }).click();
  await expect(card.getByRole('button', { name: 'Stop' })).toBeVisible();
  await expect(card.getByRole('progressbar', { name: 'Spoken summary progress' })).toBeVisible();
  // The whole summary plays, then the button returns.
  await expect(card.getByRole('button', { name: 'Listen to feedback' })).toBeVisible({ timeout: 15_000 });
  expect(await played(page)).toBeGreaterThanOrEqual(before + 5);
  await card.getByText('Show what is read').click();
  await expect(card).toContainText('Your feedback for this session.');
});

test('Settings › Voices and Privacy: status, test a voice, saved audio', async ({ page }) => {
  await page.goto('/settings');
  const voices = page.getByRole('region', { name: 'Voices' });
  await expect(voices).toContainText('Ready (test mode)');
  await expect(voices.getByRole('combobox', { name: 'Interviewer voice' })).toHaveValue('auto');
  await expect(page.getByRole('row', { name: /Voices/ })).toContainText('Ready (test mode)');
  await voices.getByRole('button', { name: 'Test coach voice' }).click();
  await expect.poll(() => played(page)).toBeGreaterThanOrEqual(1);

  const privacy = page.getByRole('region', { name: 'Privacy' });
  await expect(privacy).toContainText(/Saved audio: \d+ recordings? in \d+ sessions?/);
  await expect(privacy.getByRole('button', { name: 'Delete all saved audio' })).toBeEnabled();
  await expect(privacy).toContainText('Never audio');
  await expectNoSeriousA11yIssues(page);
});
