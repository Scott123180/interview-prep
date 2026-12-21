import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { NavMenu } from './NavMenu.tsx';

/** Moves focus to <main> after each navigation, so keyboard and screen-reader users land on the new screen. */
function useFocusMainOnNavigate() {
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // Compare with the previous path (not a "first render" flag) so StrictMode's double effect run is a no-op.
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    main.current?.focus();
  }, [pathname]);
  return main;
}

export function AppLayout() {
  const main = useFocusMainOnNavigate();
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="shell">
        <NavMenu />
        <main id="main" ref={main} tabIndex={-1} className="shell-main">
          <Outlet />
        </main>
      </div>
    </>
  );
}
