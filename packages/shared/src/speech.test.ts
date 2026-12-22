import { describe, expect, it } from 'vitest';
import { MAX_SPEAK_CHARS, SENTENCE_MAX, speakableText, splitSentences, takeSentences } from './speech.ts';

describe('speakableText', () => {
  it('drops Markdown marks, brackets and links but keeps the words', () => {
    expect(speakableText('## Next\n**Bold** and `code` [add a metric] see https://example.com/x now')).toBe('Next Bold and code add a metric see link now');
  });

  it('collapses whitespace and trims', () => {
    expect(speakableText('  one\n\n two\t three ')).toBe('one two three');
  });
});

describe('splitSentences', () => {
  it('splits on sentence ends and keeps a last sentence without punctuation', () => {
    expect(splitSentences('Tell me about a time. What happened? Great! And then')).toEqual(['Tell me about a time.', 'What happened?', 'Great!', 'And then']);
  });

  it('does not split after common abbreviations', () => {
    expect(splitSentences('Pick one, e.g. a launch. Then go.')).toEqual(['Pick one, e.g. a launch.', 'Then go.']);
  });

  it('keeps a closing quote with its sentence', () => {
    expect(splitSentences('He said "no." I agreed.')).toEqual(['He said "no."', 'I agreed.']);
  });

  it('cuts a very long sentence at a comma or a space under the limit', () => {
    const long = `${'word '.repeat(70)}tail, ${'more '.repeat(30)}end.`;
    const pieces = splitSentences(long);
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.every((p) => p.length <= SENTENCE_MAX)).toBe(true);
    expect(pieces.join(' ').replace(/\s+/g, ' ')).toBe(long.trim());
  });

  it('is empty for text with no words', () => {
    expect(splitSentences('  ** ')).toEqual([]);
  });

  it('never returns a piece over the speak limit', () => {
    expect(SENTENCE_MAX).toBeLessThan(MAX_SPEAK_CHARS);
  });
});

describe('takeSentences (streaming)', () => {
  it('returns only complete sentences and the offset after them', () => {
    const text = 'Thanks for that. Tell me about a ti';
    const first = takeSentences(text, 0);
    expect(first.sentences).toEqual(['Thanks for that.']);
    expect(text.slice(first.next)).toBe('Tell me about a ti');
  });

  it('continues from the offset as more text arrives', () => {
    const text = 'Thanks for that. Tell me about a time you led. Go';
    expect(takeSentences(text, 17)).toEqual({ sentences: ['Tell me about a time you led.'], next: 47 });
  });

  it('waits for whitespace after the punctuation (the next piece may continue it)', () => {
    expect(takeSentences('The value was 3.', 0)).toEqual({ sentences: [], next: 0 });
  });
});
