import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createContentLibrary } from '../content/index.ts';
import { useTempDir } from '../test-helpers.ts';
import { attemptsOf } from './attempts.ts';
import { createSessionIndex, isValid } from './sessionIndex.ts';
import { ENTRIES, feedbackMd, sessionMd, soloMd, writeHistoryContent, writeSessions } from './testing.ts';

const tempDir = useTempDir();
const OLD = '2026-11-30-behavioral-bar-raiser';
const NEW = '2026-12-09-behavioral-hiring-manager';

async function attempts(files: Record<string, string>, questionId: string) {
  const dir = await tempDir();
  await writeHistoryContent(join(dir, 'content'));
  await writeSessions(join(dir, 'library'), files);
  const content = await createContentLibrary({ builtInDir: join(dir, 'content'), libraryDir: join(dir, 'library') });
  const sessions = (await createSessionIndex({ libraryDir: () => join(dir, 'library') }).load()).filter(isValid);
  return attemptsOf(questionId, sessions, { snapshot: content.snapshot(), running: () => false });
}

describe('attemptsOf', () => {
  it('lists every session that asked the question, newest first, with that question’s entries only', async () => {
    const list = await attempts(
      {
        [`${OLD}/session.md`]: sessionMd({ id: OLD, started: '2026-11-30T17:00:00.000Z', persona: 'bar-raiser' }),
        [`${NEW}/session.md`]: sessionMd({ id: NEW }),
      },
      'q-incident',
    );
    expect(list.map((a) => a.sessionId)).toEqual([NEW, OLD]);
    expect(list[0]).toMatchObject({ number: 1, title: 'Leading an incident', persona: { id: 'hiring-manager', name: 'Hiring manager' }, report: { state: 'none', signal: null }, review: null });
    expect(list[0]!.entries).toEqual(ENTRIES.filter((e) => e.question === 1));
  });

  it('takes the review from the report question with the same number', async () => {
    const [attempt] = await attempts({ [`${NEW}/session.md`]: sessionMd({ id: NEW }), [`${NEW}/feedback.md`]: feedbackMd(NEW, 'hire', [4, 2]) }, 'q-unclear');
    expect(attempt).toMatchObject({ number: 2, report: { state: 'ready', signal: 'hire' } });
    expect(attempt!.review).toEqual({ score: 2, comment: 'Comment 2.', strengths: ['Strength 2'], gaps: ['Gap 2'], highlights: [{ quote: 'We rolled back in 22 minutes.', kind: 'strong', note: '' }] });
  });

  it('counts a question asked twice in one session as two attempts', async () => {
    const list = await attempts({ [`${NEW}/session.md`]: sessionMd({ id: NEW, questions: ['q-incident', 'q-incident'] }) }, 'q-incident');
    expect(list.map((a) => a.number)).toEqual([1, 2]);
  });

  it('lists the kept recordings of the attempt by entry, answer n being the nth answer of the session (017)', async () => {
    const delivery = [{ answer: 1, audio: 'audio/answer-1.webm' }, { answer: 2 }, { answer: 3, audio: 'audio/answer-3.wav' }];
    const files = { [`${NEW}/session.md`]: sessionMd({ id: NEW, delivery }) };
    expect((await attempts(files, 'q-incident'))[0]!.recordings).toEqual([{ entry: 1, file: 'answer-1.webm' }]);
    expect((await attempts(files, 'q-unclear'))[0]!.recordings).toEqual([{ entry: 1, file: 'answer-3.wav' }]);
  });

  it('has no attempts for a question nobody asked', async () => {
    expect(await attempts({ [`${NEW}/session.md`]: sessionMd({ id: NEW }) }, 'q-graph')).toEqual([]);
  });

  it('includes solo attempts at the question with their summary (036)', async () => {
    const S = '2026-12-20-solo-q-graph';
    const list = await attempts({ [`${S}/session.md`]: soloMd({ id: S }) }, 'q-graph');
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ sessionId: S, status: 'ended-early', solo: { problem: 'Shortest path', result: 'not-solved' } });
  });
});
