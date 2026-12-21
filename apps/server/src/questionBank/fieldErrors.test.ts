import type { LoadIssue } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { toFieldErrors } from './fieldErrors.ts';

const issue = (field: string, message = `bad ${field}`): LoadIssue => ({ file: '/x.md', origin: 'library', field, message, severity: 'error' });

describe('toFieldErrors', () => {
  it('keeps top-level form fields as they are', () => {
    const fields = ['title', 'text', 'category', 'subcategory', 'difficulty'];

    expect(toFieldErrors(fields.map((f) => issue(f))).map((e) => e.field)).toEqual(fields);
  });

  it('maps list items and file keys to their form field', () => {
    const errors = toFieldErrors([issue('follow_ups.2'), issue('levels.1'), issue('tags.0'), issue('signals.3'), issue('tracks')]);

    expect(errors.map((e) => e.field)).toEqual(['followUps', 'levels', 'tags', 'signals', 'tracks']);
  });

  it('reports id problems on the title, which the id is made from', () => {
    expect(toFieldErrors([issue('id', 'Bad id.')])).toEqual([{ field: 'title', message: 'Bad id.' }]);
  });

  it('reports anything else on the form as a whole', () => {
    expect(toFieldErrors([issue('(file)'), issue('rubric')]).map((e) => e.field)).toEqual(['form']);
  });

  it('joins several messages for one field', () => {
    expect(toFieldErrors([issue('levels.0', 'Unknown level "a".'), issue('levels.2', 'Unknown level "b".')])).toEqual([
      { field: 'levels', message: 'Unknown level "a". Unknown level "b".' },
    ]);
  });
});
