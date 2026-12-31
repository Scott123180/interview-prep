import { type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { clampSplit, keyStep, type Split } from './splitter.ts';

interface SplitterProps {
  label: string;
  /** `vertical`: a bar between left and right panes; `horizontal`: between the editor and the console. */
  orientation: 'vertical' | 'horizontal';
  split: Split;
  value: number;
  onChange: (value: number) => void;
  /** The box the share is measured against. */
  area: RefObject<HTMLElement | null>;
}

/** The share of `area` the pointer is at: from the left for the problem bar, from the bottom for the console bar. */
function shareAt(event: { clientX: number; clientY: number }, box: DOMRect, orientation: SplitterProps['orientation']): number {
  if (orientation === 'vertical') return ((event.clientX - box.left) / Math.max(1, box.width)) * 100;
  return ((box.bottom - event.clientY) / Math.max(1, box.height)) * 100;
}

/** A focusable separator: drag it, or use the arrow keys, Home and End; double-click resets (wireframe note 9). */
export function Splitter({ label, orientation, split, value, onChange, area }: SplitterProps) {
  function onKeyDown(event: KeyboardEvent) {
    const next = keyStep(split, value, event.key);
    if (next === undefined) return;
    event.preventDefault();
    onChange(next);
  }
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const box = area.current?.getBoundingClientRect();
    if (!box || event.button !== 0) return;
    event.preventDefault();
    const move = (e: globalThis.PointerEvent) => onChange(Math.round(clampSplit(split, shareAt(e, box, orientation))));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
  return (
    <div
      role="separator" tabIndex={0} aria-label={label} aria-orientation={orientation}
      aria-valuemin={split.min} aria-valuemax={split.max} aria-valuenow={Math.round(value)}
      className={`ws-split ws-split-${orientation}`}
      onKeyDown={onKeyDown} onPointerDown={onPointerDown} onDoubleClick={() => onChange(split.initial)}
    />
  );
}
