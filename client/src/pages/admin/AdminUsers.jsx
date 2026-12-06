import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../services/api';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { Empty, ErrorBox, Pagination, Spinner, useConfirm } from '../../components/ui';
import { date } from '../../utils/format';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/admin/users?page=${page}&q=${encodeURIComponent(term)}`);
  const [confirm, dialog] = useConfirm();

  const toggle = async (u) => {
    if (u.isActive && !(await confirm({ title: `Deactivate ${u.name}?`, message: 'They will be signed out of every session and unable to log in.', confirmLabel: 'Deactivate' }))) return;
    try { await api.patch(`/admin/users/${u._id}/active`); toast.success(u.isActive ? 'Account deactivated' : 'Account reactivated'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-5">
      {dialog}
      <h1 className="text-3xl font-bold">Customers</h1>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setTerm(q); }}>
        <input className="input max-w-xs" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" /><button className="btn-ghost">Search</button>
      </form>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <Empty title="No users found">Try a different search.</Empty> : (
        <>
          <div className="table-wrap">
            <table className="w-full">
              <thead className="border-b border-line"><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Role</th><th className="th">Joined</th><th className="th">Account</th></tr></thead>
              <tbody className="divide-y divide-line">
                {data.items.map((u) => (
                  <tr key={u._id}>
                    <td className="td font-semibold">{u.name}{u._id === me._id && <span className="ml-2 text-xs font-normal text-mute">(you)</span>}</td>
                    <td className="td">{u.email}</td><td className="td capitalize">{u.role}</td><td className="td">{date(u.createdAt)}</td>
                    <td className="td">{u.role === 'admin' ? <span className="text-xs text-mute">Protected</span> : (
                      <button onClick={() => toggle(u)} className={`font-semibold underline ${u.isActive ? 'text-madder' : 'text-leaf'}`}>{u.isActive ? 'Deactivate' : 'Reactivate'}</button>)}</td>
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
