import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import useFetch from '../utils/useFetch';
import { ErrorBox, Spinner, StatusBadge } from '../components/ui';
import { money } from '../utils/format';

export default function OrderConfirmation() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/orders/${id}`);
  if (loading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-xl px-4 py-12"><ErrorBox message={error} onRetry={reload} /></div>;
  const o = data.order;

  return (
    <div className="mx-auto max-w-xl px-4 py-12 text-center">
      <CheckCircle2 size={48} className="mx-auto text-leaf" />
      <h1 className="mt-4 text-3xl font-bold">Order placed</h1>
      <p className="mt-2 text-mute">Thanks, {o.addressSnapshot.fullName.split(' ')[0]}. We will let you know as it moves.</p>
      <div className="panel mt-8 space-y-3 p-5 text-left text-sm">
        <div className="flex justify-between"><span className="text-mute">Order number</span><strong>{o.orderNumber}</strong></div>
        <div className="flex justify-between"><span className="text-mute">Total</span><strong>{money(o.total)}</strong></div>
        <div className="flex justify-between"><span className="text-mute">Payment</span><span>{o.paymentMethod === 'COD' ? 'Cash on delivery' : 'Test card payment'} <StatusBadge status={o.paymentStatus} /></span></div>
        <div className="flex justify-between"><span className="text-mute">Delivering to</span><span className="text-right">{o.addressSnapshot.city}, {o.addressSnapshot.pincode}</span></div>
      </div>
      <div className="mt-8 flex justify-center gap-3">
        <Link to={`/orders/${o._id}`} className="btn-primary">Track this order</Link>
        <Link to="/products" className="btn-ghost">Keep shopping</Link>
      </div>
    </div>
  );
}
