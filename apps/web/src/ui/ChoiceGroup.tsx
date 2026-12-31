import type { ReactNode } from 'react';

export interface Choice {
  value: string;
  label: string;
  hint?: string | undefined;
  /** Why it cannot be chosen yet, e.g. "Coming in M7"; the radio is disabled. */
  unavailable?: string | undefined;
}

interface ChoiceGroupProps {
  legend: string;
  name: string;
  value: string;
  choices: readonly Choice[];
  onChange: (value: string) => void;
  /**
   * A click on the choice already shown as chosen: a radio fires no change then. For a group whose
   * shown choice can differ from what was asked for, such as Answer by's Typing while speech to
   * text is checked (038).
   */
  onReselect?: (value: string) => void;
  hint?: ReactNode;
  wide?: boolean;
}

/** A radio group in a fieldset, styled as chips or cards (contracts/ui.md). */
export function ChoiceGroup({ legend, name, value, choices, onChange, onReselect, hint, wide = false }: ChoiceGroupProps) {
  return (
    <fieldset className="choice-group">
      <legend>{legend}</legend>
      <div className={wide ? 'choices choices-wide' : 'choices'}>
        {choices.map((c) => (
          <label key={c.value} className={c.unavailable ? 'choice choice-unavailable' : 'choice'}>
            <input type="radio" name={name} value={c.value} checked={value === c.value} disabled={c.unavailable !== undefined} onChange={() => onChange(c.value)} onClick={onReselect && value === c.value ? () => onReselect(c.value) : undefined} />
            <span className="choice-label">{c.label}</span>
            {c.hint && <span className="choice-hint">{c.hint}</span>}
            {c.unavailable && <span className="choice-hint">{c.unavailable}</span>}
          </label>
        ))}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </fieldset>
  );
}
