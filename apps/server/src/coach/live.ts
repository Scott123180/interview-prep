import { COACH_LIMITS, type CoachMessage, type CoachMode, type TurnFailure } from '@interview-prep/shared';
import { isAiFailure, type JobAi, type LlmConversation, type PromptLoader } from '../ai/index.ts';
import { createBlockFilter, type RawBlock } from './block.ts';

/**
 * One coach reply on a long-lived streaming conversation (research R1, R6, D-230). The service
 * saves messages; this part opens and replays conversations, sends the context when it changed,
 * streams the visible text and honours Stop.
 */

export interface LiveState {
  conversation: LlmConversation | undefined;
  /** The context text this provider conversation last received ('' = none). */
  sent: string | null;
  busy: boolean;
  stop: boolean;
  failure: TurnFailure | null;
}

export type ReplyResult =
  | { kind: 'done'; text: string; block: RawBlock | null }
  | { kind: 'stopped'; text: string }
  | { kind: 'failed'; failure: TurnFailure };

export interface ReplyRequest {
  mode: CoachMode;
  /** Earlier messages (before the one being answered). */
  history: readonly CoachMessage[];
  context: string;
  message: string;
  onText: (text: string) => void;
}

const NOTHING_SHARED = 'The candidate shares no context now: no plan, roles, sessions or inbox items.';

/** The newest messages that fit in the replay budget, oldest first. */
export function replayText(messages: readonly CoachMessage[], budget: number = COACH_LIMITS.replay): string {
  const kept: string[] = [];
  let used = 0;
  for (const m of [...messages].reverse()) {
    const text = `${m.who === 'you' ? 'Candidate' : 'Coach'}: ${m.text}${m.stopped ? ' (stopped)' : ''}`;
    if (used + text.length > budget) break;
    kept.unshift(text);
    used += text.length + 2;
  }
  return kept.join('\n\n');
}

export function createLive(deps: { job: JobAi; prompts: PromptLoader }) {
  const states = new Map<string, LiveState>();

  const state = (id: string): LiveState => {
    let current = states.get(id);
    if (!current) states.set(id, (current = { conversation: undefined, sent: null, busy: false, stop: false, failure: null }));
    return current;
  };

  async function drop(s: LiveState): Promise<void> {
    const conversation = s.conversation;
    s.conversation = undefined;
    s.sent = null;
    await conversation?.close().catch((error: unknown) => console.error('Closing a coach conversation failed', error));
  }

  /** The context block when it changed since this conversation last received one (D-223). */
  async function contextPart(s: LiveState, context: string): Promise<string> {
    if (context === (s.sent ?? '')) return '';
    const text = await deps.prompts.render('coach/context', { context: context === '' ? NOTHING_SHARED : context });
    s.sent = context;
    return `${text}\n\n`;
  }

  async function open(s: LiveState, mode: CoachMode): Promise<LlmConversation> {
    const system = `${await deps.prompts.render('coach/system')}\n\n${await deps.prompts.render(`coach/${mode}`)}`;
    s.conversation = deps.job.openConversation({ promptId: `coach/${mode}`, system });
    s.sent = null;
    return s.conversation;
  }

  /** The conversation and the text to send: a new conversation first gets the transcript (resume). */
  async function outgoing(s: LiveState, request: ReplyRequest): Promise<{ to: LlmConversation; text: string }> {
    const fresh = s.conversation === undefined;
    const to = s.conversation ?? (await open(s, request.mode));
    const message = `${await contextPart(s, request.context)}${request.message}`;
    if (!fresh || request.history.length === 0) return { to, text: message };
    return { to, text: await deps.prompts.render('coach/resume', { transcript: replayText(request.history), message }) };
  }

  type Filter = ReturnType<typeof createBlockFilter>;

  async function stream(s: LiveState, request: ReplyRequest, filter: Filter): Promise<ReplyResult> {
    // A Stop pressed before the reply started ends it before anything is sent.
    if (s.stop) return { kind: 'stopped', text: '' };
    const { to, text } = await outgoing(s, request);
    if (s.stop) {
      await drop(s);
      return { kind: 'stopped', text: '' };
    }
    for await (const piece of to.send(text)) {
      if (s.stop) break;
      const shown = filter.push(piece);
      if (shown) request.onText(shown);
    }
    const end = filter.end();
    if (s.stop) {
      await drop(s);
      return { kind: 'stopped', text: end.text };
    }
    if (end.flush) request.onText(end.flush);
    return { kind: 'done', text: end.text, block: end.block };
  }

  /** One reply; a failure drops the conversation so the next message replays the transcript. */
  async function reply(id: string, request: ReplyRequest): Promise<ReplyResult> {
    const s = state(id);
    s.failure = null;
    const filter = createBlockFilter();
    try {
      return await stream(s, request, filter);
    } catch (error) {
      await drop(s);
      // Stop closes the process, which ends the pending piece with an error: that is a stop, not a failure.
      if (s.stop) return { kind: 'stopped', text: filter.end().text };
      if (!isAiFailure(error)) console.error('A coach reply failed', error);
      const failure = isAiFailure(error) ? { kind: error.kind, message: error.userMessage } : { kind: 'crashed' as const, message: `The coach stopped before it finished: ${error instanceof Error ? error.message : String(error)}` };
      s.failure = failure;
      return { kind: 'failed', failure };
    }
  }

  /** Stop the reply now: the process is closed at once, so a reply still thinking ends too (SC-006). */
  function stop(id: string): boolean {
    const s = states.get(id);
    if (!s?.busy) return false;
    s.stop = true;
    const conversation = s.conversation;
    s.conversation = undefined;
    s.sent = null;
    void conversation?.close().catch((error: unknown) => console.error('Closing a coach conversation failed', error));
    return true;
  }

  /** Close the provider conversation but keep the state, so the next message replays the saved transcript. */
  async function reset(id: string): Promise<void> {
    const s = states.get(id);
    if (s) await drop(s);
  }

  async function forget(id: string): Promise<void> {
    const s = states.get(id);
    states.delete(id);
    if (s) await drop(s);
  }

  return { state, peek: (id: string) => states.get(id), reply, stop, reset, forget };
}

export type Live = ReturnType<typeof createLive>;
