import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../services/api';
import useFetch from '../../utils/useFetch';
import { Empty, ErrorBox, Pagination, Spinner, StatusBadge, useConfirm } from '../../components/ui';
import { money } from '../../utils/format';

export default function AdminProducts() {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/admin/products?page=${page}&limit=10&q=${encodeURIComponent(term)}`);
  const [confirm, dialog] = useConfirm();

  const remove = async (p) => {
    if (!(await confirm({ title: `Delete “${p.name}”?`, message: 'The product disappears from the shop. Past orders keep their own copy of the details.' }))) return;
    try { await api.delete(`/admin/products/${p._id}`); toast.success('Product deleted'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-5">
      {dialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Products</h1>
        <Link to="/admin/products/new" className="btn-primary">Add product</Link>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setTerm(q); }}>
        <input className="input max-w-xs" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <button className="btn-ghost">Search</button>
      </form>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? (
        <Empty title="No products found" action={<Link to="/admin/products/new" className="btn-primary">Add a product</Link>}>Add your first product or try a different search.</Empty>
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full">
              <thead className="border-b border-line"><tr><th className="th">Product</th><th className="th">Category</th><th className="th">Price</th><th className="th">Stock</th><th className="th">Status</th><th className="th"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-line">
                {data.items.map((p) => (
                  <tr key={p._id}>
                    <td className="td"><div className="flex items-center gap-3"><img src={p.images[0]} alt="" className="h-10 w-10 rounded object-cover" /><span className="font-semibold">{p.name}</span></div></td>
                    <td className="td">{p.category?.name}</td>
                    <td className="td">{money(p.price)}</td>
                    <td className={`td font-semibold ${p.stock === 0 ? 'text-madder' : ''}`}>{p.stock}</td>
                    <td className="td"><StatusBadge status={p.status} /></td>
                    <td className="td whitespace-nowrap text-right"><Link to={`/admin/products/${p._id}/edit`} className="mr-3 font-semibold underline">Edit</Link><button className="font-semibold text-madder underline" onClick={() => remove(p)}>Delete</button></td>
                  </tr>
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
