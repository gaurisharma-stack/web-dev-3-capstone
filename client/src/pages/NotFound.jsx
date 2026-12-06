import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-display text-6xl font-bold">404</p>
      <h1 className="mt-4 text-2xl font-bold">We could not find that page</h1>
      <p className="mt-2 text-mute">The link may be old, or the page may have moved.</p>
      <Link to="/" className="btn-primary mt-6">Back to the shop</Link>
    </div>
  );
}
