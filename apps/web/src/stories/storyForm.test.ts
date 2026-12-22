import { describe, expect, it } from 'vitest';
import { emptyForm, formErrors, formOf, hintLines, sameForm, serverErrors, toInput } from './storyForm.ts';
import { makeStory } from './fixtures.ts';

describe('story form', () => {
  it('round-trips a story, metrics one per line and strength as text', () => {
    const form = formOf(makeStory({ metrics: ['0 missed pages', '60 days'], strength: 4 }));
    expect(form.metrics).toBe('0 missed pages\n60 days');
    expect(toInput({ ...form, metrics: ' a \n\n b ' })).toMatchObject({ metrics: ['a', 'b'], strength: 4 });
    expect(toInput({ ...form, strength: '' }).strength).toBeNull();
  });

  it('preselects a competency for a new story', () => {
    expect(emptyForm('conflict').competencies).toEqual(['conflict']);
    expect(sameForm(emptyForm(), emptyForm())).toBe(true);
  });

  it('names invalid fields with the server rules, and maps server fields', () => {
    expect(formErrors(emptyForm())).toEqual({ title: 'Must not be empty.', situation: 'Write at least one part of the story.' });
    expect(formErrors({ ...emptyForm(), title: 'T', action: 'Did it.' })).toEqual({});
    expect(serverErrors([{ field: 'input.title', message: 'x' }, { field: 'metrics.0', message: 'y' }])).toEqual({ title: 'x', metrics: 'y' });
  });

  it('hints the length against two minutes, missing parts and a missing number', () => {
    expect(hintLines(emptyForm())).toEqual(['0 words · aim for about 300 (two minutes)']);
    expect(hintLines({ ...emptyForm('conflict'), situation: 'A team.', result: 'It got better.' })).toEqual(['5 words · aim for about 300 (two minutes)', 'Missing: Task, Action', 'Add a number to the result or a metric']);
    expect(hintLines({ ...emptyForm('conflict'), situation: 'A team.' })).toContain('Add a number to the result or a metric');
    expect(hintLines({ ...emptyForm('conflict'), situation: 'A team.', metrics: '3 hires' })).not.toContain('Add a number to the result or a metric');
    expect(hintLines({ ...emptyForm('conflict'), situation: 'x '.repeat(301) })[0]).toBe('301 words · aim for about 300 (two minutes) · trim it');
    expect(hintLines({ ...emptyForm('conflict'), result: 'Cut pages by 40%.' })).toEqual(['4 words · aim for about 300 (two minutes)', 'Missing: Situation, Task, Action']);
    expect(hintLines({ ...emptyForm(), result: 'Cut pages by 40%.' })).toContain('Tag at least one competency');
  });
});
