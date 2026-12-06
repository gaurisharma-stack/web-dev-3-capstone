import { Fragment, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../services/api';
import useFetch from '../../utils/useFetch';
import { Empty, ErrorBox, Pagination, Spinner, StatusBadge, useConfirm } from '../../components/ui';
import { date, money } from '../../utils/format';

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const { data, loading, error, reload } = useFetch(`/admin/orders?page=${page}&status=${status}`);
  const [confirm, dialog] = useConfirm();

  const move = async (o, next) => {
    if (next === 'Cancelled' && !(await confirm({ title: `Cancel ${o.orderNumber}?`, message: 'Stock is restored and paid orders are marked refunded.', confirmLabel: 'Cancel order' }))) return;
    try { await api.patch(`/admin/orders/${o._id}/status`, { status: next }); toast.success(`${o.orderNumber} is now ${next}`); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-5">
      {dialog}
      <h1 className="text-3xl font-bold">Orders</h1>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {['', 'Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
          <button key={s || 'all'} onClick={() => { setStatus(s); setPage(1); }} aria-pressed={status === s}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${status === s ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>{s || 'All'}</button>
        ))}
      </div>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <Empty title="No orders here">Orders with this status will appear here.</Empty> : (
        <>
          <div className="table-wrap">
            <table className="w-full">
              <thead className="border-b border-line"><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Total</th><th className="th">Payment</th><th className="th">Status</th><th className="th">Update</th></tr></thead>
              <tbody className="divide-y divide-line">
                {data.items.map((o) => (
                  <Fragment key={o._id}>
                    <tr>
                      <td className="td"><button className="font-semibold underline" onClick={() => setOpen(open === o._id ? null : o._id)} aria-expanded={open === o._id}>{o.orderNumber}</button><span className="block text-xs text-mute">{date(o.createdAt)}</span></td>
                      <td className="td">{o.user?.name}<span className="block text-xs text-mute">{o.user?.email}</span></td>
                      <td className="td font-semibold">{money(o.total)}</td>
                      <td className="td"><StatusBadge status={o.paymentStatus} /></td>
                      <td className="td"><StatusBadge status={o.orderStatus} /></td>
                      <td className="td">{o.nextStatuses.length === 0 ? <span className="text-xs text-mute">Final</span> : (
                        <div className="flex flex-wrap gap-2">{o.nextStatuses.map((n) => <button key={n} onClick={() => move(o, n)} className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${n === 'Cancelled' ? 'border-madder/40 text-madder' : 'border-line hover:border-ink'}`}>{n === 'Cancelled' ? 'Cancel' : `Mark ${n.toLowerCase()}`}</button>)}</div>
                      )}</td>
                    </tr>
                    {open === o._id && (
                      <tr className="bg-paper"><td colSpan={6} className="px-4 py-3 text-sm">
                        <ul className="space-y-1">{o.items.map((i) => <li key={i.product + i.variant}>{i.name}{i.variant && ` (${i.variant})`} × {i.quantity}: {money(i.price * i.quantity)}</li>)}</ul>
                        <p className="mt-2 text-mute">Ship to {o.addressSnapshot.fullName}, {o.addressSnapshot.line1}, {o.addressSnapshot.city} {o.addressSnapshot.pincode}, {o.addressSnapshot.phone}</p>
                      </td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
