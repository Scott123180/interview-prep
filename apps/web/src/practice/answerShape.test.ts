import { describe, expect, it } from 'vitest';
import { answerShape, wordCount } from './answerShape.ts';

describe('answerShape', () => {
  it('marks each part of STAR from its cue phrases', () => {
    expect(answerShape('The situation was tense.')).toEqual({ situation: true, task: false, action: false, result: false });
    expect(answerShape('My goal was to ship.')).toMatchObject({ task: true });
    expect(answerShape('So I decided to split the team.')).toMatchObject({ action: true });
    expect(answerShape('As a result we cut latency by 40%.')).toMatchObject({ result: true });
  });

  it('ignores case and matches at the start of words only', () => {
    expect(answerShape('IN THE END it worked')).toMatchObject({ result: true });
    expect(answerShape('the outcomes')).toMatchObject({ result: true });
    expect(answerShape('reoutcome')).toMatchObject({ result: false });
  });

  it('marks nothing for empty text', () => {
    expect(answerShape('')).toEqual({ situation: false, task: false, action: false, result: false });
  });
});

describe('wordCount', () => {
  it('counts words separated by any whitespace', () => {
    expect(wordCount('  one two\nthree  ')).toBe(3);
    expect(wordCount('')).toBe(0);
  });
});
