import type { ProposalView } from '@interview-prep/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { PlanDiff } from '../plan/PlanDiff.tsx';

/** A plan change the coach proposed (wireframe `coach` note 2): nothing changes until Apply (FR-014 to FR-018). */

interface Props {
  proposal: ProposalView;
  onAction: (action: 'apply' | 'dismiss' | 'undo', basis?: string) => Promise<void>;
}

function Body({ proposal: p, onAction, busy }: Props & { busy: boolean }) {
  if (p.state === 'invalid' || p.state === 'no-plan') return <p className="notice notice-warning">{p.problem}</p>;
  if (p.state === 'dismissed') return <p className="hint">Dismissed.</p>;
  if (p.state === 'undone') return <p className="hint">Applied, then undone.</p>;
  if (p.state === 'applied') {
    return (
      <div className="actions">
        <span>Applied. Undo any time from What changed.</span>
        <button type="button" disabled={busy} onClick={() => void onAction('undo')}>Undo</button>
        <Link to="/plan">Open plan</Link>
      </div>
    );
  }
  return (
    <>
      {p.preview && <PlanDiff preview={p.preview} title={`What “${p.summary}” changes`} />}
      <div className="actions">
        <button type="button" className="button-primary" disabled={busy || !p.preview} onClick={() => p.preview && void onAction('apply', p.preview.basis)}>Apply</button>
        <button type="button" disabled={busy} onClick={() => void onAction('dismiss')}>Dismiss</button>
      </div>
    </>
  );
}

export function ProposalCard({ proposal, onAction }: Props) {
  const [busy, setBusy] = useState(false);
  const act = async (action: 'apply' | 'dismiss' | 'undo', basis?: string) => {
    setBusy(true);
    await onAction(action, basis);
    setBusy(false);
  };
  return (
    <section className="card coach-proposal" aria-label="Proposed plan change">
      <b>Proposed plan change</b>
      {!proposal.preview && <p>{proposal.summary}</p>}
      {proposal.warnings.length > 0 && <ul className="hint">{proposal.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      <Body proposal={proposal} onAction={act} busy={busy} />
    </section>
  );
}
