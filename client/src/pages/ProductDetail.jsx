import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../services/api';
import useFetch from '../utils/useFetch';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { date, money } from '../utils/format';
import { Empty, ErrorBox, Pagination, Spinner, Stars, useConfirm } from '../components/ui';

export default function ProductDetail() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useFetch(`/products/${slug}`);
  const product = data?.product;
  const { user } = useAuth();
  const { addToCart, toggleWish, wishIds } = useShop();
  const nav = useNavigate();
  const [img, setImg] = useState(0);
  const [choice, setChoice] = useState({});
  const [qty, setQty] = useState(1);

  useEffect(() => { setImg(0); setChoice({}); setQty(1); }, [slug]);

  if (loading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-12"><ErrorBox message={error === 'Product not found' ? 'This product is not available.' : error} onRetry={reload} /></div>;

  const out = product.stock < 1;
  const label = product.variants.map((v) => choice[v.name] && `${v.name}: ${choice[v.name]}`).filter(Boolean).join(', ');
  const missing = product.variants.find((v) => !choice[v.name]);

  const add = async () => {
    if (!user) { toast('Log in to add items to your cart'); return nav('/login', { state: { from: `/products/${slug}` } }); }
    if (missing) return toast.error(`Choose a ${missing.name.toLowerCase()}`);
    await addToCart(product._id, qty, label);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="mb-4 text-sm text-mute">
        <Link to="/products" className="hover:underline">Shop</Link> / <Link to={`/products?category=${product.category.slug}`} className="hover:underline">{product.category.name}</Link>
      </p>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-lg bg-line"><img src={product.images[img]} alt={product.name} className="h-full w-full object-cover" /></div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((src, i) => (
                <button key={src} onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`}
                  className={`h-16 w-16 overflow-hidden rounded-md border-2 ${i === img ? 'border-ink' : 'border-transparent'}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <div className="mt-2">{product.ratingCount > 0 ? <Stars value={product.ratingAvg} count={product.ratingCount} size={16} /> : <span className="text-sm text-mute">No reviews yet</span>}</div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{money(product.price)}</span>
            {product.mrp > product.price && <span className="text-mute line-through">{money(product.mrp)}</span>}
          </div>
          <p className="mt-1 text-sm text-mute">Inclusive of taxes where applicable. Free delivery above ₹999.</p>
          <p className="mt-5 max-w-prose leading-relaxed">{product.description}</p>

          {product.variants.map((v) => (
            <div key={v.name} className="mt-5">
              <p className="label">{v.name}{choice[v.name] && <span className="ml-2 font-normal text-mute">{choice[v.name]}</span>}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={v.name}>
                {v.options.map((o) => (
                  <button key={o} role="radio" aria-checked={choice[v.name] === o} onClick={() => setChoice({ ...choice, [v.name]: o })}
                    className={`rounded-md border px-4 py-2 text-sm font-semibold ${choice[v.name] === o ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>{o}</button>
                ))}
              </div>
            </div>
          ))}

          <p className={`mt-5 text-sm font-semibold ${out ? 'text-madder' : product.stock <= 5 ? 'text-[#7a5600]' : 'text-leaf'}`}>
            {out ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-md border border-line bg-white">
              <button className="px-3 py-2.5" onClick={() => setQty(Math.max(1, qty - 1))} disabled={out} aria-label="Decrease quantity">−</button>
              <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
              <button className="px-3 py-2.5" onClick={() => setQty(Math.min(product.stock, qty + 1))} disabled={out} aria-label="Increase quantity">+</button>
            </div>
            <button className="btn-primary flex-1 py-3 sm:flex-none sm:px-10" disabled={out} onClick={add}>{out ? 'Out of stock' : 'Add to cart'}</button>
            <button className="btn-ghost py-3" onClick={() => toggleWish(product._id)} aria-pressed={wishIds.includes(product._id)}>
              <Heart size={18} className={wishIds.includes(product._id) ? 'fill-madder text-madder' : ''} />
              {wishIds.includes(product._id) ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      <Reviews product={product} onChange={reload} />
    </div>
  );
}

function Reviews({ product, onChange }) {
  const { user, isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useFetch(`/products/${product._id}/reviews?page=${page}`);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, dialog] = useConfirm();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/products/${product._id}/reviews`, { rating, comment });
      toast.success('Thanks for your review');
      setRating(0); setComment(''); reload(); onChange();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!(await confirm({ title: 'Delete this review?', message: 'This cannot be undone.' }))) return;
    try { await api.delete(`/reviews/${id}`); toast.success('Review deleted'); reload(); onChange(); } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <section className="mt-16 max-w-3xl">
      {dialog}
      <h2 className="text-2xl font-bold">Reviews</h2>
      {user && (
        <form onSubmit={submit} className="panel mt-4 space-y-3 p-4">
          <p className="text-sm font-semibold">Bought this? Tell others what you think.</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setRating(n)} role="radio" aria-checked={rating === n} aria-label={`${n} stars`} className="text-2xl leading-none">
                <span className={n <= rating ? 'text-turmeric' : 'text-line'}>★</span>
              </button>
            ))}
          </div>
          <textarea className="input" rows="3" placeholder="What did you like or dislike? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} />
          <button className="btn-primary" disabled={busy || !rating}>Post review</button>
          <p className="text-xs text-mute">Reviews open after your order is delivered.</p>
        </form>
      )}
      {loading ? <Spinner /> : data.items.length === 0 ? (
        <div className="mt-4"><Empty title="No reviews yet">Reviews from verified buyers will show up here.</Empty></div>
      ) : (
        <ul className="mt-6 divide-y divide-line">
          {data.items.map((r) => (
            <li key={r._id} className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3"><Stars value={r.rating} /><span className="text-sm font-semibold">{r.user?.name || 'Customer'}</span></div>
                <span className="text-xs text-mute">{date(r.createdAt)}</span>
              </div>
              {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
              {(isAdmin || r.user?._id === user?._id) && <button className="mt-2 text-xs font-semibold text-madder underline" onClick={() => remove(r._id)}>Delete</button>}
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </section>
  );
}
