import type { QuestionsSuggestion } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { reportedBatch, reportedCollectionName, reportedDescription, reportedEntries } from './reported.ts';

const suggestion: QuestionsSuggestion = {
  state: 'pending',
  items: [
    { text: 'Tell me about a time you stopped a launch.', category: 'behavioral', sources: [2, 1] },
    { text: 'How would you design a telemetry pipeline?', sources: [1] },
  ],
};
const urls = new Map([[1, 'https://reports.example/a'], [2, 'https://reports.example/b']]);
const draft = (text: string) => ({ draft: { text, category: 'behavioral', subcategory: 'conflict', tracks: ['em' as const], levels: [], tags: [], signals: [], followUps: [] } });

describe('reportedEntries', () => {
  it('turns each reported question into an import entry with its category', () => {
    expect(reportedEntries(suggestion)).toEqual([{ text: 'Tell me about a time you stopped a launch.', category: 'behavioral' }, { text: 'How would you design a telemetry pipeline?' }]);
  });
});

describe('reportedBatch', () => {
  it('marks each confirmed question unverified with the first source address of its report', () => {
    const batch = reportedBatch([draft('  Tell me about a time you stopped a launch. ')], suggestion, (n) => urls.get(n)!);
    expect(batch).toEqual([{ draft: draft('  Tell me about a time you stopped a launch. ').draft, preferredId: undefined, extra: { verified: false, source_url: 'https://reports.example/b' } }]);
  });

  it('refuses a question that is not one of the reported questions', () => {
    expect(() => reportedBatch([draft('Something else entirely')], suggestion, (n) => urls.get(n)!)).toThrow(expect.objectContaining({ code: 'validation_failed', fields: [{ field: 'items.0.text', message: 'This question is not one of the reported questions.' }] }));
  });
});

describe('the reported collection', () => {
  it('is named after the company and says the questions are unverified', () => {
    expect(reportedCollectionName('Northwind Robotics')).toBe('Reported: Northwind Robotics');
    expect(reportedDescription('Northwind Robotics')).toBe('Questions candidates report from Northwind Robotics interviews, collected by research. Unverified.');
  });
});
