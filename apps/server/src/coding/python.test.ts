import { describe, expect, it } from 'vitest';
import { findPython } from './python.ts';

describe('findPython', () => {
  it('finds python3 on the PATH with its version', async () => {
    const found = await findPython({ PATH: '/usr/local/bin:/usr/bin:/bin' });
    expect(found?.path).toMatch(/python3?$/);
    expect(found?.version).toMatch(/^3\.\d+\.\d+$/);
  });

  it('uses only INTERVIEW_PREP_PYTHON when it is set', async () => {
    expect(await findPython({ PATH: '/usr/bin:/bin', INTERVIEW_PREP_PYTHON: '/nowhere/python3' })).toBeUndefined();
  });

  it('reports nothing when no Python is on the PATH', async () => {
    expect(await findPython({ PATH: '/nonexistent' })).toBeUndefined();
  });
});
