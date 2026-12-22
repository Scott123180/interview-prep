import type { CoachMessage, ProposalView } from '@interview-prep/shared';
import { type ReadAloud, SpeakButton, useReadAloud } from '../speech/index.ts';
import { ProposalCard } from './ProposalCard.tsx';

/** The transcript, each proposal after the reply it came with, and the reply streaming in (FR-001, FR-014). */

interface Props {
  messages: readonly CoachMessage[];
  proposals: readonly ProposalView[];
  sent: string;
  streaming: string | null;
  onProposal: (pid: string, action: 'apply' | 'dismiss' | 'undo', basis?: string) => Promise<void>;
}

function Message({ who, text, stopped, reader }: { who: 'you' | 'coach'; text: string; stopped?: boolean; reader?: { id: string; read: ReadAloud } }) {
  return (
    <li className={who === 'you' ? 'msg msg-you' : 'msg msg-ai'}>
      <span className="msg-who">{who === 'you' ? 'You' : 'Coach'}</span>
      <p className="msg-text">{text}{stopped && <span className="hint"> (stopped)</span>}</p>
      {reader && <SpeakButton id={reader.id} text={text} reader={reader.read} />}
    </li>
  );
}

export function Chat({ messages, proposals, sent, streaming, onProposal }: Props) {
  const read = useReadAloud();
  const readerOf = (m: CoachMessage, i: number) => (m.who === 'coach' ? { id: `m${i}`, read } : undefined);
  return (
    <div role="log" aria-label="Conversation">
      <ol className="chat">
        {messages.flatMap((m, i) => [
          ...(m.text !== '' || m.who === 'you' ? [<Message key={`m${i}`} who={m.who} text={m.text} stopped={m.stopped} reader={readerOf(m, i)} />] : []),
          ...proposals.filter((p) => p.message === i).map((p) => (
            <li key={p.id} className="coach-proposal-item"><ProposalCard proposal={p} onAction={(action, basis) => onProposal(p.id, action, basis)} /></li>
          )),
        ])}
        {sent && <Message who="you" text={sent} />}
        {streaming !== null && (
          <li className="msg msg-ai" aria-busy="true">
            <span className="msg-who">Coach</span>
            <p className="msg-text" aria-live="polite">{streaming || '…'}</p>
          </li>
        )}
      </ol>
    </div>
  );
}
