import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../services/api';
import useFetch from '../utils/useFetch';
import { useShop } from '../context/ShopContext';
import { Empty, Spinner } from '../components/ui';
import { Summary } from './Cart';
import { AddressForm } from './Profile';
import { money } from '../utils/format';

export default function Checkout() {
  const { cart, refresh } = useShop();
  const nav = useNavigate();
  const addresses = useFetch('/addresses');
  const [addressId, setAddressId] = useState('');
  const [adding, setAdding] = useState(false);
  const [method, setMethod] = useState('MOCK_CARD');
  const [simulate, setSimulate] = useState('success');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const list = addresses.data?.items || [];
  useEffect(() => {
    if (!addressId && list.length) setAddressId((list.find((a) => a.isDefault) || list[0])._id);
    if (addresses.data && list.length === 0) setAdding(true);
  }, [addresses.data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (cart.items.length === 0 && !busy)
    return <div className="mx-auto max-w-3xl px-4 py-12"><Empty title="Nothing to check out" action={<Link to="/products" className="btn-primary">Browse products</Link>}>Your cart is empty.</Empty></div>;

  const place = async () => {
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/orders', { addressId, paymentMethod: method, simulate: method === 'MOCK_CARD' ? simulate : 'success' });
      await refresh();
      nav(`/order-confirmation/${data.order._id}`, { replace: true });
    } catch (e) {
      const msg = errMsg(e);
      setError(msg); toast.error(msg);
      await refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold">Checkout</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-xl font-bold">Delivery address</h2>
            {addresses.loading ? <Spinner /> : (
              <div className="space-y-3">
                {list.map((a) => (
                  <label key={a._id} className={`panel flex cursor-pointer gap-3 p-4 ${addressId === a._id ? 'border-ink ring-1 ring-ink' : ''}`}>
                    <input type="radio" name="address" className="mt-1 accent-ink" checked={addressId === a._id} onChange={() => setAddressId(a._id)} />
                    <span className="text-sm">
                      <span className="font-bold">{a.fullName}</span> <span className="text-mute">{a.phone}</span><br />
                      {a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}
                    </span>
                  </label>
                ))}
                {adding ? (
                  <div className="panel p-4">
                    <h3 className="mb-3 font-bold">New address</h3>
                    <AddressForm onCancel={list.length ? () => setAdding(false) : undefined}
                      onSaved={(a) => { setAdding(false); setAddressId(a._id); addresses.reload(); }} />
                  </div>
                ) : <button className="btn-ghost" onClick={() => setAdding(true)}>Add a new address</button>}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold">Payment</h2>
            <div className="mb-3 rounded-md border border-turmeric bg-turmeric/10 p-3 text-sm">
              <strong>This is a demo store.</strong> Payments are simulated. No card details are collected and no money moves.
            </div>
            <div className="space-y-3">
              <label className={`panel flex cursor-pointer gap-3 p-4 ${method === 'MOCK_CARD' ? 'border-ink ring-1 ring-ink' : ''}`}>
                <input type="radio" name="pay" className="mt-1 accent-ink" checked={method === 'MOCK_CARD'} onChange={() => setMethod('MOCK_CARD')} />
                <span className="text-sm"><span className="font-bold">Test card payment</span><br /><span className="text-mute">Marked as paid when you place the order</span></span>
              </label>
              {method === 'MOCK_CARD' && (
                <div className="ml-7 flex flex-wrap items-center gap-4 text-sm">
                  <span className="text-mute">Test outcome:</span>
                  {['success', 'fail'].map((s) => (
                    <label key={s} className="flex items-center gap-1.5"><input type="radio" name="sim" className="accent-ink" checked={simulate === s} onChange={() => setSimulate(s)} />{s === 'success' ? 'Payment succeeds' : 'Payment fails'}</label>
                  ))}
                </div>
              )}
              <label className={`panel flex cursor-pointer gap-3 p-4 ${method === 'COD' ? 'border-ink ring-1 ring-ink' : ''}`}>
                <input type="radio" name="pay" className="mt-1 accent-ink" checked={method === 'COD'} onChange={() => setMethod('COD')} />
                <span className="text-sm"><span className="font-bold">Cash on delivery</span><br /><span className="text-mute">Pay when the order arrives</span></span>
              </label>
            </div>
          </section>
        </div>

        <aside className="panel h-fit p-5">
          <h2 className="mb-4 text-lg font-bold">Order summary</h2>
          <ul className="mb-4 space-y-2 text-sm">
            {cart.items.map((i) => (
              <li key={i._id} className="flex justify-between gap-3"><span>{i.product.name}{i.variant && <span className="text-mute"> ({i.variant})</span>} × {i.quantity}</span><span>{money(i.lineTotal)}</span></li>
            ))}
          </ul>
          <Summary cart={cart} />
          {error && <p className="mt-4 rounded-md bg-madder/10 p-3 text-sm text-madder" role="alert">{error}</p>}
          <button className="btn-primary mt-5 w-full py-3" disabled={busy || !addressId || cart.items.some((i) => !i.available)} onClick={place}>
            {busy ? 'Placing order…' : `Place order · ${money(cart.total)}`}
          </button>
          <Link to="/cart" className="mt-3 block text-center text-sm underline">Back to cart</Link>
        </aside>
      </div>
    </div>
  );
}
