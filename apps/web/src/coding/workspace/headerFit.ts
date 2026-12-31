import { type RefObject, useLayoutEffect, useRef } from 'react';

/**
 * The header's layouts, widest first: all pills with times; shorter (no upcoming times, AI line,
 * tags); short (also the persona leaves the title for its accessible name and tighter pills, 037);
 * phase menu; wrapping.
 */
export type HeaderFit = 'full' | 'mid' | 'short' | 'menu' | 'tight';

interface Measured {
  dataset: DOMStringMap | Record<string, string | undefined>;
  readonly scrollWidth: number;
  readonly clientWidth: number;
}

/**
 * Try each layout in turn and keep the first whose content fits the header's width (036 gate, D-557).
 * Fixed breakpoints cannot know how long a role name or the AI line is; measuring can.
 */
export function fitHeader(el: Measured, fits: readonly HeaderFit[]): HeaderFit {
  for (const fit of fits) {
    el.dataset.fit = fit;
    if (el.scrollWidth <= el.clientWidth + 1) return fit;
  }
  return fits.at(-1) ?? 'full';
}

/** Fit the header on every render (its text changes: a phase, the timer) and whenever the workspace is resized. Pass a constant list. */
export function useHeaderFit<T extends HTMLElement>(fits: readonly HeaderFit[]): RefObject<T | null> {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    if (ref.current) fitHeader(ref.current, fits);
  });
  useLayoutEffect(() => {
    const el = ref.current;
    // Watch the workspace, not the header: the header's own height changes when it wraps.
    const outer = el?.parentElement;
    if (!el || !outer || typeof ResizeObserver === 'undefined') return;
    let width = -1;
    const observer = new ResizeObserver(() => {
      if (outer.clientWidth === width) return;
      width = outer.clientWidth;
      fitHeader(el, fits);
    });
    observer.observe(outer);
    return () => observer.disconnect();
  }, [fits]);
  return ref;
}
