import { type FileIssue, type TimelineEvent, TimelineEventSchema } from '@interview-prep/shared';

export interface TimelineRead {
  events: TimelineEvent[];
  issues: FileIssue[];
}

function readLine(line: string): { ok: true; event: TimelineEvent } | { ok: false; message: string } {
  let json: unknown;
  try {
    json = JSON.parse(line);
  } catch {
    return { ok: false, message: 'Not valid JSON.' };
  }
  const parsed = TimelineEventSchema.safeParse(json);
  if (parsed.success) return { ok: true, event: parsed.data };
  const issue = parsed.error.issues[0]!;
  return { ok: false, message: `${issue.path.join('.') || 'event'}: ${issue.message}` };
}

/** Every valid event of a `timeline.jsonl`, in file order; bad lines are skipped and named (research R2). */
export function readTimelineText(text: string, file: string): TimelineRead {
  const read: TimelineRead = { events: [], issues: [] };
  text.split('\n').forEach((line, i) => {
    if (line.trim() === '') return;
    const result = readLine(line);
    if (result.ok) read.events.push(result.event);
    else read.issues.push({ file, field: `line ${i + 1}`, message: result.message });
  });
  return read;
}

/** One event as a `timeline.jsonl` line. */
export const eventLine = (event: TimelineEvent): string => `${JSON.stringify(event)}\n`;
