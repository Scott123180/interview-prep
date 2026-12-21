import { rmSync } from 'node:fs';

/** Remove the run's temporary folders (see servers.ts). */
export default function teardown(): void {
  for (const [key, dir] of Object.entries(process.env)) {
    if (key.startsWith('INTERVIEW_PREP_E2E_TMP_') && dir) rmSync(dir, { recursive: true, force: true });
  }
}
