import { Link } from 'react-router-dom';
import useFetch from '../utils/useFetch';
import ProductCard from '../components/ProductCard';
import { ErrorBox, Spinner } from '../components/ui';
import { money } from '../utils/format';

export default function Home() {
  const featured = useFetch('/products?featured=true&limit=4&sort=popular');
  const latest = useFetch('/products?limit=8&sort=newest');
  const cats = useFetch('/categories');
  const hero = featured.data?.items || [];

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div>
          <h1 className="text-4xl font-bold leading-[1.05] sm:text-5xl md:text-6xl">Things made by hand, sent to your door.</h1>
          <p className="mt-5 max-w-md text-lg text-mute">Pottery, brass, block-printed cotton and paper from makers across India. Free delivery above ₹999.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products" className="btn-primary px-6 py-3 text-base">Shop all products</Link>
            <Link to="/products?sort=popular" className="btn-ghost px-6 py-3 text-base">See what is popular</Link>
          </div>
        </div>

        {/* hero shows real products from the catalogue */}
        <div className="grid grid-cols-2 gap-3">
          {featured.loading && <div className="col-span-2"><Spinner /></div>}
          {hero.slice(0, 4).map((p, i) => (
            <Link key={p._id} to={`/products/${p.slug}`} className={`group relative overflow-hidden rounded-lg bg-line ${i === 0 ? 'row-span-2' : ''}`}>
              <img src={p.images[0]} alt={p.name} className={`h-full w-full object-cover ${i === 0 ? 'aspect-[3/4]' : 'aspect-square'}`} />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-3 text-sm font-semibold text-white">
                {p.name}<span className="block font-normal opacity-90">{money(p.price)}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <h2 className="text-2xl font-bold">Shop by category</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {(cats.data?.items || []).map((c) => (
            <Link key={c._id} to={`/products?category=${c.slug}`} className="panel px-5 py-3 hover:border-ink">
              <span className="font-semibold">{c.name}</span>
              <span className="ml-2 text-sm text-mute">{c.productCount}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-4">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold">New from the makers</h2>
          <Link to="/products" className="text-sm font-semibold underline">View all</Link>
        </div>
        {latest.loading ? <Spinner /> : latest.error ? <ErrorBox message={latest.error} onRetry={latest.reload} /> : (
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {latest.data.items.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </section>
    </>
  );
}
