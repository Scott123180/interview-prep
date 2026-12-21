import type { Effort } from '@interview-prep/shared';
import { AiFailure } from '../failures.ts';
import { agyErrorFailure } from './failures.ts';

type Payload = Record<string, unknown>;

export interface AgyExpected {
  model: string;
  effort: Effort;
}

function decode(line: string): Payload | undefined {
  try {
    const value: unknown = JSON.parse(line);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Payload) : undefined;
  } catch {
    return undefined;
  }
}

/** Each event's payload sits under a key named by the event: `{"event":"init","init":{…}}`. */
function payloadOf(event: Payload): Payload {
  const payload = event[String(event.event)];
  return typeof payload === 'object' && payload !== null ? (payload as Payload) : {};
}

const unusable = (detail: string) => new AiFailure('invalid_output', 'antigravity', detail);

export function isAgyResultLine(line: string): boolean {
  return decode(line)?.event === 'result';
}

/**
 * One `agy` stream (research R3, R6): an `init` naming the requested model must come before any
 * answer and before a SUCCESS result; any tool step ends the request. `modelConfirmed` lasts for
 * the whole process, since a conversation's later turns carry no `init`.
 */
export class AgyStreamReader {
  private modelConfirmed = false;
  /** The last turn's result payload. */
  result: Payload | undefined;

  private readonly expected: AgyExpected;

  constructor(expected: AgyExpected) {
    this.expected = expected;
  }

  /** Answer text of one turn as it arrives (trailing newlines held back until more text follows). Throws AiFailure. */
  async *turn(lines: AsyncIterable<string>): AsyncGenerator<string> {
    this.result = undefined;
    let held = '';
    let sawEvent = false;
    for await (const line of lines) {
      const event = decode(line);
      if (!event) continue;
      sawEvent = true;
      const text = this.accept(event);
      if (this.result) break;
      const body = (held + text).replace(/\n+$/, '');
      held = (held + text).slice(body.length);
      if (body) yield body;
    }
    this.end(sawEvent);
  }

  /** Read one event; returns its answer text. Throws AiFailure on a tool step or another model. */
  accept(event: Payload): string {
    const payload = payloadOf(event);
    if (event.event === 'init') this.checkModel(payload.model);
    else if (event.event === 'result') this.result = payload;
    else if (event.event === 'step_update') return this.stepText(payload);
    return '';
  }

  private checkModel(reported: unknown): void {
    const { model, effort } = this.expected;
    if (reported !== model && reported !== `${model}-${effort}`) throw unusable(`Answered by another model (${String(reported)})`);
    this.modelConfirmed = true;
  }

  private stepText(step: Payload): string {
    if (step.step_type === 'tool' || 'tool_name' in step || 'tool_info' in step) throw unusable(`Tool step: ${String(step.tool_name ?? 'unnamed')}`);
    if (step.step_type !== 'agent_response') return '';
    if (!this.modelConfirmed) throw unusable('No init naming the model before the answer');
    return typeof step.text_delta === 'string' ? step.text_delta : '';
  }

  /** Check the stream ended well: a SUCCESS result, the model confirmed, a non-empty answer. */
  end(sawEvent: boolean): void {
    const result = this.result;
    if (!result) throw new AiFailure('crashed', 'antigravity', sawEvent ? 'No result' : 'The CLI exited with no output');
    if (result.status !== 'SUCCESS') throw agyErrorFailure(result);
    if (!this.modelConfirmed) throw unusable('No init naming the model');
    const response = String(result.response ?? '');
    if (!response.trim() && result.structured_output === undefined) throw unusable('An empty answer');
  }
}

function structuredOf(result: Payload): unknown {
  if (result.structured_output !== undefined) return result.structured_output;
  try {
    return JSON.parse(String(result.response ?? ''));
  } catch {
    throw unusable('The result had no structured output and was not JSON');
  }
}

/** The structured answer of a one-shot `--json-schema` call. Throws AiFailure. */
export function agyResult(lines: string[], expected: AgyExpected): unknown {
  const reader = new AgyStreamReader(expected);
  const events = lines.map(decode).filter((e): e is Payload => e !== undefined);
  for (const event of events) {
    reader.accept(event);
    if (reader.result) break;
  }
  reader.end(events.length > 0);
  return structuredOf(reader.result!);
}
