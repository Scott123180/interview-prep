import { useState } from 'react';
import { defaultMessageMode, type MessageMode } from './messageMode.ts';

/**
 * The coach composer's mode and typed draft (027). Both live above the input so a draft outlives
 * the typed box while a voice mode is shown (FR-010). The draft belongs to one conversation, mode
 * and subject (`key`) and starts from the suggested first message (`starter`).
 */
export function useComposer(key: string, starter: string, available: boolean | undefined) {
  const [wanted, setWanted] = useState<MessageMode | undefined>(undefined);
  const [draft, setDraftState] = useState<{ key: string; text: string } | null>(null);
  // A new conversation, mode or subject starts again from its suggested first message, even one seen before.
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    setSeenKey(key);
    setDraftState(null);
    // A prefilled suggestion must stay visible (D-453), so it opens on Typing even after a voice choice.
    if (starter !== '' && wanted !== 'typing') setWanted(undefined);
  }
  const text = draft?.key === key ? draft.text : starter;
  const setDraft = (next: string) => setDraftState({ key, text: next });
  // Voice falls back to typing while speech to text is checked or unavailable (FR-003).
  const mode: MessageMode = available === true ? (wanted ?? defaultMessageMode(true, starter !== '')) : 'typing';
  return {
    mode,
    choose: setWanted,
    draft: text,
    setDraft,
    /** Typing in the box counts as choosing Typing, so a draft typed while checking stays shown (026, D-452). */
    type(next: string) {
      if (next !== '' && wanted !== 'typing') setWanted('typing');
      setDraft(next);
    },
  };
}

export type Composer = ReturnType<typeof useComposer>;
