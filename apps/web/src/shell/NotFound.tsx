import { Link } from 'react-router';
import { useDocumentTitle } from './useDocumentTitle.ts';

export function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <section className="screen" aria-labelledby="screen-title">
      <h1 id="screen-title">Page not found</h1>
      <p className="lead">There is no screen at this address yet.</p>
      <p>
        <Link to="/today">Go to Today</Link>
      </p>
    </section>
  );
}
