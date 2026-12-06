import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../services/api';
import useFetch from '../utils/useFetch';
import { ErrorBox, Spinner, StatusBadge, useConfirm } from '../components/ui';
import { dateTime, money, STATUS_STEPS } from '../utils/format';

export function Tracker({ order }) {
  if (order.orderStatus === 'Cancelled')
    return <p className="rounded-md bg-madder/10 p-3 text-sm font-semibold text-madder">This order was cancelled.{order.paymentStatus === 'refunded' && ' Your test payment was refunded.'}</p>;
  const at = Object.fromEntries(order.statusHistory.map((h) => [h.status, h.at]));
  const current = STATUS_STEPS.indexOf(order.orderStatus);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {STATUS_STEPS.map((s, i) => (
        <li key={s}>
          <div className={`h-1.5 rounded-full ${i <= current ? 'bg-leaf' : 'bg-line'}`} />
          <p className={`mt-2 text-sm ${i <= current ? 'font-bold' : 'text-mute'}`}>{s}</p>
          {at[s] && <p className="text-xs text-mute">{dateTime(at[s])}</p>}
        </li>
      ))}
    </ol>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/orders/${id}`);
  const [confirm, dialog] = useConfirm();

  if (loading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-12"><ErrorBox message={error} onRetry={reload} /></div>;
  const o = data.order;
  const a = o.addressSnapshot;

  const cancel = async () => {
    if (!(await confirm({ title: 'Cancel this order?', message: 'Items go back into stock. Test payments are marked as refunded.', confirmLabel: 'Cancel order' }))) return;
    try { await api.patch(`/orders/${o._id}/cancel`); toast.success('Order cancelled'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {dialog}
      <Link to="/orders" className="text-sm underline">All orders</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{o.orderNumber}</h1>
        <StatusBadge status={o.orderStatus} />
      </div>
      <div className="panel mt-6 p-5"><Tracker order={o} /></div>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_300px]">
        <ul className="panel divide-y divide-line">
          {o.items.map((i) => (
            <li key={i.product + i.variant} className="flex gap-4 p-4">
              <img src={i.image} alt="" className="h-16 w-16 rounded-md object-cover" />
              <div className="flex-1 text-sm"><p className="font-bold">{i.name}</p>{i.variant && <p className="text-mute">{i.variant}</p>}<p className="text-mute">Qty {i.quantity} × {money(i.price)}</p></div>
              <p className="text-sm font-semibold">{money(i.price * i.quantity)}</p>
            </li>
          ))}
          {o.orderStatus === 'Delivered' && (
            <li className="p-4 text-sm">Enjoying it? Leave a review from the product page: {o.items.map((i) => <Link key={i.product} to={`/products/${i.product}`} className="mr-2 underline">{i.name}</Link>)}</li>
          )}
        </ul>
        <div className="space-y-4">
          <div className="panel p-4 text-sm">
            <h2 className="mb-2 font-bold">Delivering to</h2>
            <p>{a.fullName}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
          </div>
          <div className="panel space-y-2 p-4 text-sm">
            <h2 className="font-bold">Payment</h2>
            <p>{o.paymentMethod === 'COD' ? 'Cash on delivery' : 'Test card payment'} <StatusBadge status={o.paymentStatus} /></p>
            <div className="flex justify-between"><span className="text-mute">Subtotal</span>{money(o.subtotal)}</div>
            <div className="flex justify-between"><span className="text-mute">Shipping</span>{o.shipping ? money(o.shipping) : 'Free'}</div>
            <div className="flex justify-between"><span className="text-mute">Tax</span>{money(o.tax)}</div>
            <div className="flex justify-between border-t border-line pt-2 font-bold"><span>Total</span>{money(o.total)}</div>
          </div>
          {o.orderStatus === 'Placed' && <button className="btn-ghost w-full text-madder" onClick={cancel}>Cancel order</button>}
        </div>
      </div>
    </div>
  );
}
