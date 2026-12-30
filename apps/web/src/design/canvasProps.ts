import type { SceneElement } from '@interview-prep/shared';

/** What the lazy canvas takes; shared by the real canvas and test stand-ins. */
export interface CanvasProps {
  initialElements: readonly SceneElement[];
  /** Read-only: History shows the final diagram in view mode (D-323). */
  viewMode?: boolean;
  /** Called with the scene's elements after each change (not for view or selection changes). */
  onChange?: (elements: readonly SceneElement[]) => void;
}
