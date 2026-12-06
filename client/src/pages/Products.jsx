import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../utils/useFetch';
import ProductCard from '../components/ProductCard';
import { Empty, ErrorBox, Pagination, Spinner } from '../components/ui';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const cats = useFetch('/categories');
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const inStock = params.get('inStock') === 'true';
  const page = Number(params.get('page') || 1);
  const [min, setMin] = useState(params.get('minPrice') || '');
  const [max, setMax] = useState(params.get('maxPrice') || '');

  useEffect(() => { setMin(params.get('minPrice') || ''); setMax(params.get('maxPrice') || ''); }, [params]);

  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: undefined, ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  const { data, loading, error, reload } = useFetch(`/products?${params.toString()}&limit=12`);
  const activeCat = cats.data?.items.find((c) => c.slug === category);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold">{q ? `Results for “${q}”` : activeCat ? activeCat.name : 'All products'}</h1>
      {data && <p className="mt-1 text-sm text-mute">{data.total} {data.total === 1 ? 'product' : 'products'}</p>}

      <div className="mt-6 grid gap-8 md:grid-cols-[220px_1fr]">
        <aside className="space-y-6">
          <div>
            <h2 className="mb-2 text-sm font-bold">Category</h2>
            <div className="flex flex-col items-start gap-1.5 text-sm">
              <button onClick={() => set({ category: '' })} className={!category ? 'font-bold' : 'text-mute hover:text-ink'}>All</button>
              {cats.data?.items.map((c) => (
                <button key={c._id} onClick={() => set({ category: c.slug })} className={category === c.slug ? 'font-bold' : 'text-mute hover:text-ink'}>
                  {c.name} <span className="text-xs">({c.productCount})</span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); set({ minPrice: min, maxPrice: max }); }}>
            <h2 className="mb-2 text-sm font-bold">Price (₹)</h2>
            <div className="flex items-center gap-2">
              <input className="input" type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minimum price" />
              <input className="input" type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} aria-label="Maximum price" />
            </div>
            <button className="btn-ghost mt-2 w-full">Apply price</button>
          </form>

          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={inStock} onChange={(e) => set({ inStock: e.target.checked ? 'true' : '' })} className="h-4 w-4 accent-ink" />
            In stock only
          </label>

          {(q || category || inStock || params.get('minPrice') || params.get('maxPrice')) && (
            <button className="text-sm font-semibold underline" onClick={() => setParams({})}>Clear all filters</button>
          )}
        </aside>

        <div>
          <div className="mb-5 flex justify-end">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-mute">Sort by</span>
              <select className="input w-auto py-2" value={sort} onChange={(e) => set({ sort: e.target.value })}>
                <option value="newest">Newest</option>
                <option value="popular">Most popular</option>
                <option value="rating">Top rated</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </label>
          </div>

          {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? (
            <Empty title="No products match" action={<button className="btn-primary" onClick={() => setParams({})}>Clear filters</button>}>
              Try a different search or remove some filters.
            </Empty>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3">
                {data.items.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(n) => set({ page: String(n) })} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
