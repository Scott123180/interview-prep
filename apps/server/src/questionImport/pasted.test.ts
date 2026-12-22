import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { createAiRuntime } from '../ai/index.ts';
import { extractQuestions, QUESTIONS_PROMPT_ID, taxonomyText } from './pasted.ts';

const TAXONOMY = { categories: [{ id: 'behavioral', name: 'Behavioral', subcategories: [{ id: 'conflict', name: 'Conflict' }] }] };
const TEXT = 'Questions I was asked: 1) Tell me about a time you disagreed with your manager. 2) Design a rate limiter.';
const q = (text: string, quote: string) => ({ text, quote, category: 'behavioral', subcategory: 'conflict', tags: ['conflict'] });

async function ai(answer: unknown) {
  return createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(tmpdir(), 'interview-prep-no-ai', 'ai.yaml'), fakeScript: { complete: { [QUESTIONS_PROMPT_ID]: answer } } });
}

describe('taxonomyText', () => {
  it('lists each category with its subcategory ids and names', () => {
    expect(taxonomyText(TAXONOMY)).toBe('- behavioral (Behavioral): conflict (Conflict)');
  });
});

describe('extractQuestions', () => {
  it('makes one extraction call and keeps only the questions quoted from the text', async () => {
    const runtime = await ai({ questions: [q('Tell me about a time you disagreed with your manager.', 'Tell me about a time you disagreed with your manager'), q('Invented?', 'not in the text')] });
    const found = await extractQuestions(runtime, TEXT, TAXONOMY);
    expect(found.entries).toEqual([{ text: 'Tell me about a time you disagreed with your manager.', category: 'behavioral', subcategory: 'conflict', tags: ['conflict'] }]);
    expect(found.dropped).toBe(1);
    expect(found.ai).toEqual({ provider: 'fake', model: 'claude-opus-5-5', effort: 'low' });
  });

  it('passes on a typed failure', async () => {
    await expect(extractQuestions(await ai({ fail: 'timeout' }), TEXT, TAXONOMY)).rejects.toMatchObject({ kind: 'timeout' });
  });
});
