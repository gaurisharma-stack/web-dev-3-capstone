import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { money } from '../utils/format';
import { Stars } from './ui';

export default function ProductCard({ product }) {
  const { wishIds, toggleWish } = useShop();
  const wished = wishIds.includes(product._id);
  const out = product.stock < 1;
  const image = product.images?.[0];

  return (
    <article className="group relative">
      <Link to={`/products/${product.slug}`} className="block">
        <div className="aspect-square overflow-hidden rounded-lg bg-line">
          <img src={image} alt={product.name} loading="lazy" className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${out ? 'opacity-50' : ''}`} />
        </div>
        <h3 className="mt-3 text-base font-bold leading-snug">{product.name}</h3>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-semibold">{money(product.price)}</span>
          {product.mrp > product.price && <span className="text-sm text-mute line-through">{money(product.mrp)}</span>}
        </div>
        <div className="mt-1 flex items-center gap-2 text-sm">
          {product.ratingCount > 0 ? <Stars value={product.ratingAvg} count={product.ratingCount} /> : <span className="text-mute">No reviews yet</span>}
        </div>
        {out && <p className="mt-1 text-sm font-semibold text-madder">Out of stock</p>}
        {!out && product.stock <= 5 && <p className="mt-1 text-sm font-semibold text-[#7a5600]">Only {product.stock} left</p>}
      </Link>
      <button
        onClick={() => toggleWish(product._id)}
        className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm hover:bg-white"
        aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
        aria-pressed={wished}
      >
        <Heart size={18} className={wished ? 'fill-madder text-madder' : ''} />
      </button>
    </article>
  );
}
