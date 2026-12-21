import { useEffect } from 'react';

/** Name the current screen in the browser tab and for screen readers. */
export function useDocumentTitle(screenName: string): void {
  useEffect(() => {
    document.title = `${screenName} · Interview Prep`;
  }, [screenName]);
}
