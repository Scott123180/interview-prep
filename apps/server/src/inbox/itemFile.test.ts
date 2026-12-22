import { describe, expect, it } from 'vitest';
import { itemId, readItemText, renderItemFile } from './itemFile.ts';
import { makeItem } from './testing.ts';

const FILE = '/library/inbox/2026-12-21-re-phone-screen.md';

describe('item files', () => {
  it('round-trips an extracted item with suggestions of every state', () => {
    const item = makeItem({
      role: 'larkspur', roleQuote: 'Larkspur', status: 'new', fileName: null,
      extraction: { at: '2026-12-21T10:01:00.000Z', ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'low' }, summary: 'Recruiter email.', dropped: 1 },
      suggestions: [
        { id: 's1', kind: 'stage', quote: 'screening', state: 'applied', change: 'c1', collection: null, stage: 'screening' },
        { id: 's2', kind: 'contact', quote: 'Dana', state: 'pending', change: null, collection: null, name: 'Dana', relation: null, email: null },
        { id: 's3', kind: 'new-role', quote: 'Staff', state: 'dismissed', change: null, collection: null, company: 'K', title: 'Staff', track: 'ic', levelName: 'L6', jobDescription: true },
        { id: 's4', kind: 'questions', quote: 'Tell me', state: 'imported', change: null, collection: 'c-x', questions: [{ text: 'Tell me about it.', quote: 'Tell me', category: null, subcategory: null, tags: [] }] },
      ],
    });
    const text = renderItemFile(item);
    expect(text).toContain('level_name: L6');
    expect(text).not.toContain('relation:');
    expect(readItemText(text, FILE, item.id)).toEqual({ ok: true, item: { ...item, file: FILE } });
  });

  it('keeps the text exactly, including lines that look like front matter', () => {
    const item = makeItem({ text: 'Subject: Hi\n\n---\nNot front matter\n---\nEnd.', source: 'watch', fileName: 'mail.eml' });
    expect(readItemText(renderItemFile(item), FILE, item.id)).toMatchObject({ ok: true, item: { text: item.text, fileName: 'mail.eml' } });
  });

  it('says a Markdown file without `received` is not an item', () => {
    expect(readItemText('# Notes\nHello', FILE, 'x')).toEqual({ ok: false, notItem: true });
    expect(readItemText('---\ntitle: Notes\n---\nHello', FILE, 'x')).toEqual({ ok: false, notItem: true });
  });

  it('reports an invalid item with the file and field', () => {
    const text = renderItemFile(makeItem()).replace('source: paste', 'source: email');
    expect(readItemText(text, FILE, 'x')).toEqual({ ok: false, issue: { file: FILE, field: 'source', message: expect.any(String) } });
    expect(readItemText('---\nreceived: [\n---\nx', FILE, 'x')).toMatchObject({ ok: false, issue: { file: FILE, field: '(file)' } });
  });
});

describe('itemId', () => {
  it('names the item by day and title, numbered while taken', () => {
    expect(itemId('2026-12-21', 'Re: Phone screen with Larkspur!', () => false)).toBe('2026-12-21-re-phone-screen-with-larkspur');
    const taken = new Set(['2026-12-21-notes', '2026-12-21-notes-2']);
    expect(itemId('2026-12-21', 'Notes', (id) => taken.has(id))).toBe('2026-12-21-notes-3');
    expect(itemId('2026-12-21', '???', () => false)).toBe('2026-12-21-item');
    expect(itemId('2026-12-21', 'word '.repeat(30), () => false).length).toBeLessThanOrEqual(61);
  });
});
