import { QuestionFrontMatterSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { compareIssues, fileIssue, zodIssues } from './issues.ts';

const ref = { file: '/lib/questions/a.md', origin: 'library' as const, path: 'questions/a.md' };

describe('zodIssues', () => {
  it('names each failing field with a dotted path and reports every problem', () => {
    const input = { category: 'behavioral', subcategory: 'conflict', tracks: ['manager'], difficulty: 'brutal' };
    const result = QuestionFrontMatterSchema.safeParse(input);

    const issues = zodIssues(ref, result.error!, input);

    expect(issues.map((i) => i.field)).toEqual(['tracks.0', 'difficulty']);
    expect(issues[0]).toMatchObject({ file: ref.file, origin: 'library', severity: 'error' });
    expect(issues[0]!.message).toContain('em');
  });

  it('says a missing field is required', () => {
    const result = QuestionFrontMatterSchema.safeParse({ subcategory: 'conflict' });

    expect(zodIssues(ref, result.error!, { subcategory: 'conflict' })[0]).toMatchObject({ field: 'category', message: 'Required.' });
  });

  it('uses (file) for a problem with the whole document', () => {
    const result = z.object({ a: z.string() }).safeParse('text');

    expect(zodIssues(ref, result.error!, 'text')[0]!.field).toBe('(file)');
  });
});

describe('fileIssue', () => {
  it('builds an error by default and a warning on request', () => {
    expect(fileIssue(ref, 'x', 'm').severity).toBe('error');
    expect(fileIssue(ref, 'x', 'm', 'warning').severity).toBe('warning');
  });
});

describe('compareIssues', () => {
  it('orders by file then field', () => {
    const a = fileIssue({ ...ref, file: '/b.md' }, 'a', 'm');
    const b = fileIssue({ ...ref, file: '/a.md' }, 'z', 'm');
    const c = fileIssue({ ...ref, file: '/a.md' }, 'b', 'm');

    expect([a, b, c].sort(compareIssues)).toEqual([c, b, a]);
  });
});
