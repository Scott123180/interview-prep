import { useState, type KeyboardEvent, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { destinations, findDestination, type Destination } from './destinations.ts';

const LIST_ID = 'app-nav-list';

function NavItem({ destination, current, onChoose }: { destination: Destination; current: boolean; onChoose: () => void }) {
  return (
    <li className={destination.bottom ? 'nav-item nav-item-bottom' : 'nav-item'}>
      <Link to={destination.path} aria-current={current ? 'page' : undefined} onClick={onChoose}>
        {destination.label}
      </Link>
    </li>
  );
}

/** App navigation. Below 768 px it collapses behind a Menu button (CSS decides visibility). */
export function NavMenu() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const currentId = findDestination(useLocation().pathname)?.id;

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    setOpen(false);
    menuButton.current?.focus();
  }

  return (
    <nav className="app-nav" aria-label="App" data-open={open} onKeyDown={onKeyDown}>
      <div className="app-nav-bar">
        <span className="brand">Interview Prep</span>
        <button ref={menuButton} type="button" className="menu-button" aria-expanded={open} aria-controls={LIST_ID} onClick={() => setOpen(!open)}>
          Menu
        </button>
      </div>
      <ul id={LIST_ID} className="app-nav-list">
        {destinations.map((d) => (
          <NavItem key={d.id} destination={d} current={d.id === currentId} onChoose={() => setOpen(false)} />
        ))}
      </ul>
    </nav>
  );
}
