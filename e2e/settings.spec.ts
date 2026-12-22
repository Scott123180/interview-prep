import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { e2eEnvironment } from './support/servers.ts';

const { tmpDir, libraryDir } = e2eEnvironment('e2e');

test('the library folder can be changed, is created and persists', async ({ page }) => {
  await page.goto('/today');
  await page.getByRole('navigation', { name: 'App' }).getByRole('link', { name: 'Settings' }).click();
  const library = page.getByRole('region', { name: 'Library' });
  const field = library.getByRole('textbox', { name: 'Library folder' });
  await expect(field).toHaveValue(libraryDir);

  const newLibrary = join(tmpDir, 'moved', 'library');
  await field.fill(newLibrary);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(library.getByRole('status')).toContainText('Saved');
  expect(existsSync(newLibrary)).toBe(true);

  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Library folder' })).toHaveValue(newLibrary);

  await page.getByRole('textbox', { name: 'Library folder' }).fill('relative/path');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(library.getByRole('status')).toContainText('Use a full path');
  await expect(page.getByRole('textbox', { name: 'Library folder' })).toHaveAttribute('aria-invalid', 'true');
});
