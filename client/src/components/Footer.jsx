import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <p className="font-display text-xl font-bold">Kaarigar</p>
          <p className="mt-2 text-sm text-mute">Handmade goods, bought directly from the people who make them.</p>
        </div>
        <div className="flex gap-12 text-sm">
          <div className="flex flex-col gap-2">
            <Link to="/products" className="hover:underline">All products</Link>
            <Link to="/orders" className="hover:underline">Track an order</Link>
            <Link to="/wishlist" className="hover:underline">Wishlist</Link>
          </div>
          <div className="flex flex-col gap-2 text-mute">
            <span>Free delivery above ₹999</span>
            <span>Demo store. Payments are simulated.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
