import { describe, expect, it } from 'vitest';
import { withInstructions } from './prompt.ts';

describe('withInstructions', () => {
  it('puts the text-only preamble and the system prompt in an instructions block before the message', () => {
    expect(withInstructions('Text only.', 'You interview.', 'Hello')).toBe('<instructions>\nText only.\n\nYou interview.\n</instructions>\n\nHello');
  });
});
