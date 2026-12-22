import { type CoachFrontMatter, CoachFrontMatterSchema, type CoachMessage, type CoachMode } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { parseFrontMatter, slugify } from '../content/index.ts';

/** `coach/<id>.md` (specs/015-coach-chat/contracts/files.md, D-229): front matter and a readable transcript. Pure. */

export interface ConversationRecord {
  front: CoachFrontMatter;
  messages: CoachMessage[];
}

export interface ConversationIssue {
  file: string;
  field: string;
  message: string;
}

export type ConversationRead = { ok: true; record: ConversationRecord } | { ok: false; issue: ConversationIssue };

const HEADING = /^## (You|Coach) · (\S+)( · stopped)?$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** A line that starts with `#` (after any backslashes) gets one more backslash, so it never reads as a heading. */
const escapeLine = (line: string) => (/^\\*#/.test(line) ? `\\${line}` : line);
const unescapeLine = (line: string) => (/^\\+#/.test(line) ? line.slice(1) : line);

function renderMessage(m: CoachMessage): string {
  const heading = `## ${m.who === 'you' ? 'You' : 'Coach'} · ${m.at}${m.stopped ? ' · stopped' : ''}`;
  return `${heading}\n\n${m.text.split('\n').map(escapeLine).join('\n')}\n`;
}

export function renderConversation(record: ConversationRecord): string {
  const yaml = stringify(record.front, { lineWidth: 0 });
  return `---\n${yaml}---\n# ${record.front.title}\n\n${record.messages.map(renderMessage).join('\n')}`;
}

type BodyRead = { ok: true; messages: CoachMessage[] } | { ok: false; message: string };

function parseBody(body: string): BodyRead {
  const messages: CoachMessage[] = [];
  const lines: string[][] = [];
  for (const line of body.split('\n')) {
    if (line.startsWith('## ')) {
      const match = HEADING.exec(line);
      if (!match || !ISO.test(match[2]!)) return { ok: false, message: `Use headings like "## You · 2026-12-22T10:00:00.000Z"; found "${line}".` };
      messages.push({ who: match[1] === 'You' ? 'you' : 'coach', at: match[2]!, text: '', stopped: match[3] !== undefined });
      lines.push([]);
    } else if (lines.length > 0) lines.at(-1)!.push(unescapeLine(line));
  }
  return { ok: true, messages: messages.map((m, i) => ({ ...m, text: lines[i]!.join('\n').trim() })) };
}

/** Parse and check a conversation file; a problem names the file and the field. */
export function readConversationText(text: string, file: string): ConversationRead {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) return { ok: false, issue: { file, field: '(file)', message: parsed.message } };
  const front = CoachFrontMatterSchema.safeParse(parsed.data);
  if (!front.success) {
    const issue = front.error.issues[0]!;
    return { ok: false, issue: { file, field: issue.path.join('.') || '(front matter)', message: issue.message } };
  }
  const body = parseBody(parsed.body);
  if (!body.ok) return { ok: false, issue: { file, field: 'body', message: body.message } };
  const bad = front.data.proposals.findIndex((p) => body.messages[p.message]?.who !== 'coach');
  if (bad >= 0) return { ok: false, issue: { file, field: `proposals.${bad}.message`, message: 'Point to one of the coach’s messages (counted from 0).' } };
  return { ok: true, record: { front: front.data, messages: body.messages } };
}

/** `<day>-<mode>-<first six words>` (at most 40 characters of words), `-2`, `-3` on a clash. */
export function conversationId(day: string, mode: CoachMode, firstMessage: string, taken: ReadonlySet<string>): string {
  const words = slugify(firstMessage.split(/\s+/).slice(0, 6).join(' ')).slice(0, 40).replace(/-+$/, '') || 'chat';
  const base = `${day}-${mode}-${words}`;
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  return id;
}

/** The conversation's title: the first line of the first message, at most 80 characters. */
export function titleOf(message: string): string {
  const line = message.trim().split('\n')[0]!.trim();
  return line.length > 80 ? `${line.slice(0, 79)}…` : line;
}
