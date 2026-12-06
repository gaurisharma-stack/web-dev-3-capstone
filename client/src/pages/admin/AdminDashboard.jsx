import { Link } from 'react-router-dom';
import useFetch from '../../utils/useFetch';
import { ErrorBox, Spinner, StatusBadge } from '../../components/ui';
import { date, money } from '../../utils/format';

const Tile = ({ label, value }) => (
  <div className="panel p-4"><p className="text-sm text-mute">{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p></div>
);

export default function AdminDashboard() {
  const { data: s, loading, error, reload } = useFetch('/admin/stats');
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const maxRev = Math.max(...s.last7.map((d) => d.revenue), 1);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Revenue (excl. cancelled)" value={money(s.revenue)} />
        <Tile label="Orders" value={s.orders} />
        <Tile label="Customers" value={s.customers} />
        <Tile label="Products" value={s.products} />
      </div>

      <section className="panel p-5">
        <h2 className="text-lg font-bold">Revenue, last 7 days</h2>
        <div className="mt-4 flex h-40 items-end gap-3" role="img" aria-label="Bar chart of daily revenue for the last seven days">
          {s.last7.map((d) => (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs text-mute">{d.revenue ? money(d.revenue) : ''}</span>
              <div className="w-full rounded-t bg-ink" style={{ height: `${Math.max((d.revenue / maxRev) * 100, d.revenue ? 4 : 1)}%`, opacity: d.revenue ? 1 : 0.15 }} />
              <span className="text-xs text-mute">{new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="text-lg font-bold">Orders by status</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((k) => (
              <li key={k} className="flex items-center justify-between"><StatusBadge status={k} /><span className="font-semibold">{s.ordersByStatus[k] || 0}</span></li>
            ))}
          </ul>
        </section>
        <section className="panel p-5">
          <h2 className="text-lg font-bold">Low stock</h2>
          {s.lowStock.length === 0 ? <p className="mt-3 text-sm text-mute">Everything is well stocked.</p> : (
            <ul className="mt-3 space-y-2 text-sm">
              {s.lowStock.map((p) => (
                <li key={p._id} className="flex justify-between"><Link className="hover:underline" to={`/admin/products/${p._id}/edit`}>{p.name}</Link>
                  <span className={`font-semibold ${p.stock === 0 ? 'text-madder' : 'text-[#7a5600]'}`}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span></li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel p-5">
          <h2 className="text-lg font-bold">Best sellers</h2>
          {s.topProducts.length === 0 ? <p className="mt-3 text-sm text-mute">No sales yet.</p> : (
            <ul className="mt-3 space-y-2 text-sm">{s.topProducts.map((p) => <li key={p._id} className="flex justify-between"><span>{p.name}</span><span className="font-semibold">{p.soldCount} sold</span></li>)}</ul>
          )}
        </section>
        <section className="panel p-5">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Recent orders</h2><Link to="/admin/orders" className="text-sm font-semibold underline">All orders</Link></div>
          <ul className="mt-3 space-y-2 text-sm">
            {s.recentOrders.map((o) => (
              <li key={o._id} className="flex items-center justify-between gap-2"><span>{o.orderNumber}<span className="block text-xs text-mute">{o.user?.name} · {date(o.createdAt)}</span></span><span className="text-right font-semibold">{money(o.total)}<br /><StatusBadge status={o.orderStatus} /></span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
