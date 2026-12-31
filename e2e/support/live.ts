import { expect, type Page } from '@playwright/test';

/**
 * Choose Typing on the live screen (026, D-420): with speech to text ready (the fake one in E2E),
 * the screen starts in Push to talk and shows only the microphone. Waits until speech to text is
 * known, so the choice cannot be overturned when it reports ready.
 */
export async function answerByTyping(page: Page): Promise<void> {
  const group = page.getByRole('group', { name: 'Answer by' });
  await expect(group.getByRole('radio', { name: /^Push to talk/ })).toBeEnabled({ timeout: 10_000 });
  await group.getByRole('radio', { name: 'Typing' }).check();
  await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeVisible();
}
