import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { money } from '../utils/format';
import { Empty } from '../components/ui';
import { useConfirm } from '../components/ui';

export function Summary({ cart }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
      <div className="flex justify-between"><dt className="text-mute">Shipping</dt><dd>{cart.shipping === 0 ? 'Free' : money(cart.shipping)}</dd></div>
      <div className="flex justify-between"><dt className="text-mute">Tax (5%)</dt><dd>{money(cart.tax)}</dd></div>
      <div className="flex justify-between border-t border-line pt-3 text-base font-bold"><dt>Total</dt><dd>{money(cart.total)}</dd></div>
    </dl>
  );
}

export default function Cart() {
  const { cart, updateQty, removeItem } = useShop();
  const [confirm, dialog] = useConfirm();
  const blocked = cart.items.some((i) => !i.available);

  const remove = async (item) => {
    if (await confirm({ title: 'Remove this item?', message: `${item.product.name} will be removed from your cart.`, confirmLabel: 'Remove' })) removeItem(item._id);
  };

  if (cart.items.length === 0)
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Empty title="Your cart is empty" action={<Link to="/products" className="btn-primary">Browse products</Link>}>Add something you like and it will be waiting here when you come back.</Empty>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {dialog}
      <h1 className="text-3xl font-bold">Your cart</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <ul className="space-y-4">
          {cart.items.map((i) => (
            <li key={i._id} className="panel flex gap-4 p-4">
              <Link to={`/products/${i.product.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-md bg-line"><img src={i.product.image} alt="" className="h-full w-full object-cover" /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link to={`/products/${i.product.slug}`} className="font-bold hover:underline">{i.product.name}</Link>
                    {i.variant && <p className="text-sm text-mute">{i.variant}</p>}
                    <p className="text-sm text-mute">{money(i.product.price)} each</p>
                  </div>
                  <p className="font-semibold">{money(i.lineTotal)}</p>
                </div>
                {!i.available && <p className="mt-1 text-sm font-semibold text-madder">{i.product.stock === 0 ? 'Out of stock. Remove it to continue.' : `Only ${i.product.stock} left. Lower the quantity to continue.`}</p>}
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center rounded-md border border-line">
                    <button className="px-3 py-1.5" onClick={() => i.quantity > 1 && updateQty(i._id, i.quantity - 1)} disabled={i.quantity <= 1} aria-label="Decrease quantity">−</button>
                    <span className="w-8 text-center text-sm font-semibold">{i.quantity}</span>
                    <button className="px-3 py-1.5" onClick={() => updateQty(i._id, i.quantity + 1)} disabled={i.quantity >= i.product.stock} aria-label="Increase quantity">+</button>
                  </div>
                  <button className="flex items-center gap-1 text-sm font-semibold text-madder" onClick={() => remove(i)}><Trash2 size={15} />Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="panel h-fit p-5">
          <h2 className="mb-4 text-lg font-bold">Order summary</h2>
          <Summary cart={cart} />
          {cart.shipping > 0 && <p className="mt-3 text-xs text-mute">Add {money(999 - cart.subtotal)} more for free delivery.</p>}
          {blocked ? <p className="mt-4 text-sm text-madder">Fix the items marked above to continue.</p>
            : <Link to="/checkout" className="btn-primary mt-5 w-full py-3">Go to checkout</Link>}
        </aside>
      </div>
    </div>
  );
}
