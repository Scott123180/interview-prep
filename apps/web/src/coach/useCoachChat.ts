import type { CoachEvent, CoachMode, CoachSources, CoachSubject, ConversationView, TurnFailure } from '@interview-prep/shared';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { RequestError, Result } from '../api/request.ts';
import { applyProposal, dismissProposal, getConversation, retryMessage, sendMessage, startConversation, stopReply, undoProposal } from './api.ts';

/** The open conversation, the reply streaming in, and the requests that change them (contracts/ui.md). */
export function useCoachChat(id: string | undefined) {
  const navigate = useNavigate();
  const [conversation, setConversation] = useState<ConversationView | null>(null);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [sent, setSent] = useState('');
  const [stopping, setStopping] = useState(false);
  /** A failure or refused request, for the conversation (or 'new') it happened in. */
  const [problem, setProblem] = useState<{ key: string; failure: TurnFailure | null; error: RequestError | null } | null>(null);
  const key = id ?? 'new';
  const shown = conversation && conversation.id === id ? conversation : null;
  const mine = problem?.key === key ? problem : null;
  const loading = id !== undefined && !shown && !mine?.error;
  /** Resolves the running send once the coach has your message saved (027: a voice review closes then). */
  const accepted = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    if (id === undefined || conversation?.id === id) return;
    let active = true;
    void getConversation(id).then((result) => {
      if (!active) return;
      if (result.ok) setConversation(result.data);
      setProblem(result.ok ? (result.data.failure ? { key: id, failure: result.data.failure, error: null } : null) : { key: id, failure: null, error: result.error });
    });
    return () => {
      active = false;
    };
  }, [id, conversation?.id]);

  function onEvent(event: CoachEvent) {
    if (event.type === 'text') return setStreaming((s) => (s ?? '') + event.text);
    setConversation(event.conversation);
    if (event.type === 'conversation') {
      accepted.current?.();
      setSent('');
      if (event.conversation.id !== id) void navigate(`/coach/${event.conversation.id}`);
      return;
    }
    setStreaming(null);
    if (event.type === 'failed') setProblem({ key: event.conversation.id, failure: event.failure, error: null });
  }

  /** Send and stream the reply; true once the message is saved, false if it was refused. */
  function run(message: string, request: () => Promise<Result<null>>): Promise<boolean> {
    setSent(message);
    setStreaming('');
    setProblem(null);
    return new Promise((resolve) => {
      accepted.current = () => resolve(true);
      void request().then((result) => {
        accepted.current = undefined;
        setStreaming(null);
        setStopping(false);
        setSent('');
        if (!result.ok) setProblem({ key, failure: null, error: result.error });
        resolve(result.ok);
      });
    });
  }

  const send = (message: string, sources: CoachSources, start: { mode: CoachMode; subject: CoachSubject | null }) =>
    run(message, () => (shown ? sendMessage(shown.id, { message, sources }, onEvent) : startConversation({ ...start, sources, message }, onEvent)));
  const retry = () => (shown ? run('', () => retryMessage(shown.id, onEvent)) : Promise.resolve(false));

  async function stop() {
    if (!shown) return;
    setStopping(true);
    await stopReply(shown.id);
  }

  /** Apply, Dismiss or Undo a proposal; a stale Apply reloads the conversation for a fresh preview. */
  async function proposal(pid: string, action: 'apply' | 'dismiss' | 'undo', basis = '') {
    if (!shown) return;
    const cid = shown.id;
    const result = action === 'apply' ? await applyProposal(cid, pid, basis) : action === 'dismiss' ? await dismissProposal(cid, pid) : await undoProposal(cid, pid);
    setProblem(result.ok ? null : { key: cid, failure: null, error: result.error });
    if (result.ok) return setConversation(result.data);
    if (result.error.code === 'stale') {
      const fresh = await getConversation(cid);
      if (fresh.ok) setConversation(fresh.data);
    }
  }

  return { conversation: shown, loading, streaming, sent, failure: mine?.failure ?? null, error: mine?.error ?? null, stopping, send, retry, stop, proposal };
}

export type CoachChat = ReturnType<typeof useCoachChat>;
