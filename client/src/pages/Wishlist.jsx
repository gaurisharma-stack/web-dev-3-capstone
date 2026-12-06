import { Link } from 'react-router-dom';
import useFetch from '../utils/useFetch';
import { useShop } from '../context/ShopContext';
import ProductCard from '../components/ProductCard';
import { Empty, ErrorBox, Spinner } from '../components/ui';

export default function Wishlist() {
  const { wishIds } = useShop();
  const { data, loading, error, reload } = useFetch('/wishlist');
  // Show only items that are still in the wishlist (so unhearting removes the card immediately).
  const items = (data?.items || []).filter((p) => wishIds.includes(p._id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold">Wishlist</h1>
      <div className="mt-6">
        {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : items.length === 0 ? (
          <Empty title="Nothing saved yet" action={<Link to="/products" className="btn-primary">Find something you like</Link>}>Tap the heart on any product to keep it here.</Empty>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        )}
      </div>
    </div>
  );
}
