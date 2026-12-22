import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { factsOf } from './facts.ts';
import { createSessionIndex, isValid } from './sessionIndex.ts';
import { feedbackMd, sessionMd, writeSessions } from './testing.ts';

const tempDir = useTempDir();
const ID = '2026-12-09-behavioral-hiring-manager';

async function facts(files: Record<string, string>, running: (id: string) => boolean = () => false) {
  const dir = await tempDir();
  await writeSessions(dir, files);
  const sessions = (await createSessionIndex({ libraryDir: () => dir }).load()).filter(isValid);
  return factsOf(sessions, running);
}

describe('factsOf', () => {
  it('gives the day, type, questions, role, round and that an answer was given', async () => {
    const [fact] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID, role: 'northwind', round: 'Onsite' }) });
    expect(fact).toMatchObject({ id: ID, day: '2026-12-09', status: 'completed', type: 'behavioral', questions: ['q-incident', 'q-unclear'], role: 'northwind', round: 'Onsite', answered: true, score: null });
  });

  it('scores a graded session with the mean of its report’s dimension scores', async () => {
    const [fact] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID }), [`${ID}/feedback.md`]: feedbackMd(ID) });
    expect(fact!.score).toBe(4);
  });

  it('lists the report’s dimension scores, and none without a report', async () => {
    const graded = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID }), [`${ID}/feedback.md`]: feedbackMd(ID) });
    expect(graded[0]!.dimensions.length).toBeGreaterThan(0);
    expect(graded[0]!.dimensions[0]).toEqual({ id: expect.any(String), name: expect.any(String), score: expect.any(Number) });
    const [plain] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID }) });
    expect(plain!.dimensions).toEqual([]);
  });

  it('marks a session without an answer and a stale active one as interrupted', async () => {
    const entries = [{ speaker: 'interviewer' as const, kind: 'question' as const, question: 1, text: 'Hello?' }];
    const [fact] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID, status: 'active', ended: null, entries }) });
    expect(fact).toMatchObject({ answered: false, status: 'interrupted', role: null, round: null });
  });

  it('keeps a running session active', async () => {
    const [fact] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID, status: 'active', ended: null }) }, () => true);
    expect(fact!.status).toBe('active');
  });
});
