import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { factsOf } from './facts.ts';
import { createSessionIndex, isValid } from './sessionIndex.ts';
import { feedbackMd, sessionMd, SOLVED, soloMd, writeSessions } from './testing.ts';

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

  it('carries the delivery metrics of voice answers, and none for typed sessions', async () => {
    const [voice] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID, delivery: [{ answer: 1, audio: 'audio/answer-1.webm' }, { answer: 2 }] }) });
    expect(voice!.delivery).toHaveLength(2);
    expect(voice!.delivery[0]).toMatchObject({ seconds: 10, words: 20, wpm: 120, fillers: { total: 0 } });
    const [typed] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID }) });
    expect(typed!.delivery).toEqual([]);
  });

  it('carries the time to start of each timed answer (026), and none without', async () => {
    const [timed] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID, time_to_start: [{ answer: 1, seconds: 4.2 }, { answer: 2, seconds: 1 }] }) });
    expect(timed!.starts).toEqual([4.2, 1]);
    const [plain] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID }) });
    expect(plain!.starts).toEqual([]);
  });

  it('carries the report’s signal and the loop link (023), null for an ungraded single session', async () => {
    const loop = { id: '2026-12-09-em-loop', round: 2, of: 3 };
    const [graded] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID, loop }), [`${ID}/feedback.md`]: feedbackMd(ID, 'hire') });
    expect(graded).toMatchObject({ signal: 'hire', loop });
    const [plain] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID }) });
    expect(plain).toMatchObject({ signal: null, loop: null });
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

  it('sums up a solved solo attempt: answered, completed, its problem and solve time (036)', async () => {
    const id = '2026-12-20-solo-q-graph';
    const [fact] = await facts({ [`${id}/session.md`]: soloMd({ id, solo: { solved: SOLVED, submits: 1, time_ms: 700_000, hints: [{ rung: 1, at_ms: 5, text: 'Use a queue.' }] } }) });
    expect(fact).toMatchObject({ type: 'solo-coding', status: 'completed', answered: true, score: null, dimensions: [], questions: ['q-graph'] });
    expect(fact!.solo).toEqual({ question: 'q-graph', language: 'python', solved: true, withHelp: false, solveMs: 600_000, timeMs: 700_000, hints: 1, firstSubmit: true, submitted: true, hidden: null });
  });

  it('marks an unsolved solo attempt as not answered and never interrupted (D-559)', async () => {
    const id = '2026-12-20-solo-q-graph';
    const [fact] = await facts({ [`${id}/session.md`]: soloMd({ id }) });
    expect(fact).toMatchObject({ status: 'ended-early', answered: false });
    expect(fact!.solo).toMatchObject({ solved: false, solveMs: null, submitted: false });
  });

  it('gives interviews no solo summary', async () => {
    const [fact] = await facts({ [`${ID}/session.md`]: sessionMd({ id: ID }) });
    expect(fact!.solo).toBeNull();
  });
});
