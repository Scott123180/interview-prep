import type { Language } from '@interview-prep/shared';

/** What the lazy code editor takes; shared by the real editor and test stand-ins. */
export interface EditorProps {
  /** The code to show; a different value from outside (language switch, reset) replaces the text. */
  value: string;
  language: Language;
  /** The accessible name of the editing area. */
  label: string;
  /** The id of the text that says how to leave the editor with the keyboard. */
  describedBy?: string;
  /** History shows the final code read-only (FR-022). */
  readOnly?: boolean;
  onChange?: (code: string) => void;
}
