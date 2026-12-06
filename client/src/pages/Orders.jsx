import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../utils/useFetch';
import { Empty, ErrorBox, Pagination, Spinner, StatusBadge } from '../components/ui';
import { date, money } from '../utils/format';

export default function Orders() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/orders?page=${page}`);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-bold">My orders</h1>
      <div className="mt-6">
        {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? (
          <Empty title="No orders yet" action={<Link to="/products" className="btn-primary">Start shopping</Link>}>When you place an order it will show up here.</Empty>
        ) : (
          <>
            <ul className="space-y-4">
              {data.items.map((o) => (
                <li key={o._id} className="panel p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><Link to={`/orders/${o._id}`} className="font-bold hover:underline">{o.orderNumber}</Link><p className="text-sm text-mute">Placed {date(o.createdAt)}</p></div>
                    <div className="text-right"><StatusBadge status={o.orderStatus} /><p className="mt-1 font-semibold">{money(o.total)}</p></div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {o.items.slice(0, 5).map((i) => <img key={i.product + i.variant} src={i.image} alt={i.name} className="h-12 w-12 rounded-md object-cover" />)}
                    {o.items.length > 5 && <span className="grid h-12 w-12 place-items-center rounded-md bg-line text-sm">+{o.items.length - 5}</span>}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
