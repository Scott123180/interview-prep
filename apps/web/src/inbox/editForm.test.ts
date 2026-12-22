import type { Suggestion } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { editBody, editErrors, editFieldsOf, editValuesOf } from './editForm.ts';

const base = { id: 's1', quote: 'q', state: 'pending', change: null, collection: null } as const;
const s = (fields: Record<string, unknown>) => ({ ...base, ...fields }) as unknown as Suggestion;
const contact = s({ kind: 'contact', name: 'Dana Ruiz', relation: null, email: null });
const role = s({ kind: 'new-role', company: 'Kestrel', title: 'Staff', track: 'ic', levelName: 'L6', jobDescription: true });

describe('edit form', () => {
  it('lists the fields of each kind with the values as strings', () => {
    expect(editFieldsOf(contact).map((f) => f.label)).toEqual(['Name', 'Relation', 'Email']);
    expect(editValuesOf(contact)).toEqual({ name: 'Dana Ruiz', relation: '', email: '' });
    expect(editValuesOf(role)).toMatchObject({ track: 'ic', jobDescription: 'true' });
    expect(editFieldsOf(s({ kind: 'questions', questions: [] }))).toEqual([]);
  });

  it('turns blank optional fields into null and the checkbox into a boolean', () => {
    expect(editBody(contact, { name: ' Dana ', relation: '', email: '' })).toEqual({ name: 'Dana', relation: null, email: null });
    expect(editBody(role, { company: 'K', title: 'T', track: 'ic', levelName: '', jobDescription: '' })).toEqual({ company: 'K', title: 'T', track: 'ic', levelName: null, jobDescription: false });
  });

  it('names the invalid fields with the server rules', () => {
    expect(editErrors(contact, { name: 'Dana', relation: '', email: 'nope' })).toEqual({ email: 'Use an email address like name@example.com.' });
    expect(editErrors(contact, { name: '', relation: '', email: '' })).toEqual({ name: 'Required.' });
    expect(editErrors(contact, { name: 'Dana', relation: '', email: '' })).toEqual({});
  });
});
