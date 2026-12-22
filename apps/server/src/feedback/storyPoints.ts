import { type Grade, type KeyPoint, type ReportStory, STORY_NOTE_MAX } from '@interview-prep/shared';

/** The story a rehearsal session told, as grading reads it (019). */
export interface GradingStory {
  slug: string;
  title: string;
  points: KeyPoint[];
}

/** The grader request's `story` section; empty for sessions that rehearse no story (FR-020). */
export function storyText(story: GradingStory | undefined): string {
  if (!story) return '';
  return [
    '# Story rehearsal',
    '',
    `The candidate was rehearsing their prepared story "${story.title}". For each numbered key point below, judge whether the answers make it (in any words) and answer \`storyPoints\`.`,
    '',
    ...story.points.map((p) => `${p.number}. ${p.label}: ${p.text}`),
  ].join('\n');
}

/** The grader's judgments per key point; numbers it did not give are "not judged", unknown numbers are dropped. */
export function checkStoryPoints(story: GradingStory, graded: Grade['storyPoints']): ReportStory {
  const byNumber = new Map((graded ?? []).map((g) => [g.number, g]));
  const points = story.points.map((p) => {
    const judged = byNumber.get(p.number);
    return { label: p.label, text: p.text, landed: judged?.landed ?? null, note: judged ? judged.note.trim().slice(0, STORY_NOTE_MAX) : 'not judged' };
  });
  return { slug: story.slug, title: story.title, points };
}
