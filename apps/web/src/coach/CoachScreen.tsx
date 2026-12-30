import {
  COACH_LIMITS,
  COACH_MODE_LABELS,
  COACH_MODES,
  type CoachHome,
  type CoachMode,
  type CoachSources,
  type CoachSubject,
  type ConversationSummary,
  defaultSources,
} from '@interview-prep/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useApi } from '../api/useApi.ts';
import { getQuestion } from '../questionBank/api.ts';
import { useDocumentTitle } from '../shell/index.ts';
import { deleteConversation, getHome } from './api.ts';
import { Chat } from './Chat.tsx';
import { ContextPanel } from './ContextPanel.tsx';
import { ConversationList } from './ConversationList.tsx';
import { starterFor } from './format.ts';
import { type CoachChat, useCoachChat } from './useCoachChat.ts';

/** Coach (wireframe `coach`, specs/015-coach-chat/contracts/ui.md). */

const modeParam = (raw: string | null): CoachMode => (COACH_MODES as readonly string[]).includes(raw ?? '') ? (raw as CoachMode) : 'ask';

function subjectParam(mode: CoachMode, params: URLSearchParams): CoachSubject | null {
  const session = params.get('session');
  const question = params.get('question');
  const offer = params.get('offer');
  if (mode === 'offers' && offer) return { kind: 'offer', id: offer };
  if (mode === 'debrief' && session) return { kind: 'session', id: session };
  if (mode === 'prep' && question) return { kind: 'question', id: question };
  return null;
}

function ModeChips({ mode, onPick }: { mode: CoachMode; onPick: (mode: CoachMode) => void }) {
  return (
    <div role="radiogroup" aria-label="Mode" className="chips">
      {COACH_MODES.map((m) => (
        <button key={m} type="button" role="radio" aria-checked={m === mode} className="chip" onClick={() => onPick(m)}>{COACH_MODE_LABELS[m]}</button>
      ))}
    </div>
  );
}

const SUBJECT_WORDS = { session: 'Debrief', question: 'Prep', offer: 'Offer' } as const;
const offerLabel = (home: CoachHome, slug: string) => home.offers.find((o) => o.slug === slug)?.label ?? slug;
/** "Ferrous Pay" from "Ferrous Pay · EM II". */
const companyOf = (label: string) => label.split(' · ')[0] ?? label;

function QuestionTitle({ id }: { id: string }) {
  const { state } = useApi(() => getQuestion(id), id);
  return <>{state.kind === 'ok' ? state.data.title : id}</>;
}

/** The subject line under the title, or the session picker of a new debrief (FR-004, FR-005). */
function SubjectLine({ mode, subject, home, chat, onSession }: { mode: CoachMode; subject: CoachSubject | null; home: CoachHome; chat: CoachChat; onSession: (id: string) => void }) {
  const known = chat.conversation?.subject;
  if (known) {
    if (known.missing) return <p className="notice notice-warning">{`This ${known.kind} was deleted.`}</p>;
    return <p className="sub">{SUBJECT_WORDS[known.kind]}: {known.label}</p>;
  }
  if (mode === 'offers') {
    if (subject?.kind === 'offer') return <p className="sub">Offer: {offerLabel(home, subject.id)}</p>;
    return <p className="hint">About all your offers. <Link to="/offers">Open Offers</Link> to focus on one.</p>;
  }
  if (mode === 'debrief') {
    if (subject?.kind === 'session') {
      const label = home.sessions.find((s) => s.id === subject.id)?.label ?? subject.id;
      return <p className="sub">Debrief: {label}</p>;
    }
    if (home.sessions.length === 0) return <p className="hint">No finished sessions yet. <Link to="/practice">Practice</Link> first.</p>;
    return (
      <label className="field">
        <span>Session to debrief</span>
        <select value="" onChange={(e) => onSession(e.target.value)}>
          <option value="" disabled>Pick a session</option>
          {home.sessions.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
    );
  }
  if (mode === 'prep') {
    if (subject?.kind === 'question') return <p className="sub">Prep: <QuestionTitle id={subject.id} /></p>;
    return <p className="hint">Open a question in the Question bank and choose Prep with coach. <Link to="/question-bank">Question bank</Link></p>;
  }
  return null;
}

function Failure({ chat }: { chat: CoachChat }) {
  const message = chat.error?.message ?? chat.failure?.message;
  if (!message) return null;
  return (
    <div role="alert" className="status status-error live-failure">
      <p>{message}</p>
      {chat.conversation?.canRetry && chat.streaming === null && <button type="button" onClick={() => void chat.retry()}>Try again</button>}
    </div>
  );
}

function Composer({ chat, initial, disabled, onSend }: { chat: CoachChat; initial: string; disabled: boolean; onSend: (message: string) => Promise<boolean> }) {
  const [text, setText] = useState(initial);
  const streaming = chat.streaming !== null;
  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message || streaming) return;
    setText('');
    if (!(await onSend(message))) setText(message);
  }
  return (
    <form className="card coach-composer" onSubmit={(e) => void submit(e)}>
      <label className="visually-hidden" htmlFor="coach-message">Message the coach</label>
      <textarea id="coach-message" rows={3} maxLength={COACH_LIMITS.message} value={text} disabled={disabled} placeholder="Type to the coach"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit(e); }} />
      <div className="actions">
        {streaming
          ? <button type="button" aria-label="Stop the reply" disabled={chat.stopping || !chat.conversation} onClick={() => void chat.stop()}>Stop</button>
          : <button type="submit" className="button-primary" disabled={disabled || !text.trim()}>Send</button>}
      </div>
    </form>
  );
}

function Coach({ home, reloadHome }: { home: CoachHome; reloadHome: () => void }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const chat = useCoachChat(id);
  const conversation = chat.conversation;
  const mode = conversation?.mode ?? modeParam(params.get('mode'));
  const subject: CoachSubject | null = conversation?.subject ? { kind: conversation.subject.kind, id: conversation.subject.id } as CoachSubject : subjectParam(mode, params);
  const sessionRole = subject?.kind === 'session' ? (home.sessions.find((s) => s.id === subject.id)?.role ?? null) : null;
  const fresh = (): CoachSources => defaultSources(mode, { activeRoles: home.roles.map((r) => r.slug), sessionRole });
  const sourcesKey = conversation ? `c:${conversation.id}` : `n:${mode}:${subject?.id ?? ''}`;
  const [picked, setPicked] = useState<{ key: string; sources: CoachSources } | null>(null);
  const sources = picked?.key === sourcesKey ? picked.sources : conversation ? conversation.sources : fresh();
  const setSources = (next: CoachSources) => setPicked({ key: sourcesKey, sources: next });
  const turns = conversation?.messages.length ?? 0;
  useEffect(() => {
    if (turns > 0) reloadHome();
  }, [turns, reloadHome]);

  const needsSubject = !conversation && ((mode === 'debrief' && subject?.kind !== 'session') || (mode === 'prep' && subject?.kind !== 'question'));
  const disabled = !home.library || needsSubject || chat.loading || chat.conversation?.subject?.missing === true;
  const pickMode = (m: CoachMode) => void navigate(`/coach?mode=${m}`);
  async function remove(c: ConversationSummary) {
    if (!window.confirm('Delete this conversation? Its file is removed.')) return;
    const result = await deleteConversation(c.id);
    if (!result.ok) return window.alert(result.error.message);
    reloadHome();
    if (c.id === id) void navigate('/coach');
  }
  return (
    <>
      <div className="screen-header">
        <h1 id="screen-title">Coach</h1>
        <ModeChips mode={mode} onPick={pickMode} />
      </div>
      {!home.library && <p className="notice notice-warning">Choose a library folder in Settings first. <Link to="/settings">Open Settings</Link></p>}
      <SubjectLine mode={mode} subject={subject} home={home} chat={chat} onSession={(s) => void navigate(`/coach?mode=debrief&session=${encodeURIComponent(s)}`)} />
      <div className="live-layout coach-layout">
        <div className="live-main-column">
          {chat.loading && <p className="hint">Loading the conversation…</p>}
          <Chat messages={conversation?.messages ?? []} proposals={conversation?.proposals ?? []} sent={chat.sent} streaming={chat.streaming} onProposal={chat.proposal} />
          {conversation?.busy && chat.streaming === null && <p className="hint">The coach is still answering. Open the conversation again in a moment.</p>}
          <Failure chat={chat} />
          <Composer key={`${id ?? 'new'}:${mode}:${subject?.id ?? ''}`} chat={chat} initial={id ? '' : starterFor(mode, params.get('from'), subject?.kind === 'offer' ? companyOf(offerLabel(home, subject.id)) : null)} disabled={disabled}
            onSend={(message) => chat.send(message, sources, { mode, subject })} />
        </div>
        <div className="live-side">
          <ContextPanel mode={mode} subject={subject} sources={sources} onChange={setSources} home={home} conversation={conversation?.id} refresh={turns} disabled={!home.library} />
          <ConversationList conversations={home.conversations} current={id} onDelete={(c) => void remove(c)} />
        </div>
      </div>
    </>
  );
}

export function CoachScreen() {
  useDocumentTitle('Coach');
  const { state, reload } = useApi(getHome);
  return (
    <section className="screen coach" aria-labelledby="screen-title">
      {state.kind === 'loading' && <><h1 id="screen-title">Coach</h1><p className="hint">Loading…</p></>}
      {state.kind === 'error' && <><h1 id="screen-title">Coach</h1><p role="alert" className="status status-error">{state.error.message}</p></>}
      {state.kind === 'ok' && <Coach home={state.data} reloadHome={reload} />}
    </section>
  );
}
