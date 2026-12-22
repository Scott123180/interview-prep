import { describe, expect, it } from 'vitest';
import { session } from './fixtures.ts';
import { retryLink } from './retry.ts';

const setup = session().setup;

describe('retryLink', () => {
  it('opens Practice with the question, one question, and the session level, persona and pushback', () => {
    expect(retryLink(setup, 'people-underperformer', true)).toEqual({
      to: '/practice?question=people-underperformer',
      state: { setup: { ...setup, source: { kind: 'question', question: 'people-underperformer' }, length: { kind: 'questions', count: 1 }, feedback: 'end' } },
    });
  });

  it('opens Practice without the question when it no longer exists', () => {
    expect(retryLink(setup, 'gone', false)).toEqual({
      to: '/practice',
      state: { setup: { ...setup, source: { kind: 'category' }, length: { kind: 'questions', count: 1 }, feedback: 'end' } },
    });
  });
});
