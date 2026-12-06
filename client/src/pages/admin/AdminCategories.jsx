import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../services/api';
import useFetch from '../../utils/useFetch';
import { Empty, ErrorBox, Field, Spinner, useConfirm } from '../../components/ui';

export default function AdminCategories() {
  const { data, loading, error, reload } = useFetch('/categories');
  const [editing, setEditing] = useState(null); // null | {_id?, name, description}
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, dialog] = useConfirm();

  const save = async (e) => {
    e.preventDefault();
    if (editing.name.trim().length < 2) return setErr('Category name must be at least 2 characters');
    setErr(''); setBusy(true);
    const body = { name: editing.name, description: editing.description || '' };
    try {
      if (editing._id) await api.put(`/admin/categories/${editing._id}`, body); else await api.post('/admin/categories', body);
      toast.success(editing._id ? 'Category updated' : 'Category created');
      setEditing(null); reload();
    } catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); }
  };

  const remove = async (c) => {
    if (!(await confirm({ title: `Delete “${c.name}”?`, message: 'You can only delete a category that has no products.' }))) return;
    try { await api.delete(`/admin/categories/${c._id}`); toast.success('Category deleted'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-5">
      {dialog}
      <div className="flex items-center justify-between"><h1 className="text-3xl font-bold">Categories</h1>
        {!editing && <button className="btn-primary" onClick={() => setEditing({ name: '', description: '' })}>Add category</button>}</div>

      {editing && (
        <form onSubmit={save} className="panel space-y-4 p-5" noValidate>
          <Field label="Name" htmlFor="c-name" error={err}><input id="c-name" className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus /></Field>
          <Field label="Description (optional)" htmlFor="c-desc"><input id="c-desc" className="input" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
          <div className="flex gap-3"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save category'}</button><button type="button" className="btn-ghost" onClick={() => { setEditing(null); setErr(''); }}>Cancel</button></div>
        </form>
      )}

      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <Empty title="No categories">Add a category before you add products.</Empty> : (
        <div className="table-wrap">
          <table className="w-full">
            <thead className="border-b border-line"><tr><th className="th">Name</th><th className="th">Products</th><th className="th"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {data.items.map((c) => (
                <tr key={c._id}><td className="td"><span className="font-semibold">{c.name}</span>{c.description && <span className="block text-xs text-mute">{c.description}</span>}</td>
                  <td className="td">{c.productCount}</td>
                  <td className="td whitespace-nowrap text-right"><button className="mr-3 font-semibold underline" onClick={() => { setEditing(c); setErr(''); }}>Edit</button><button className="font-semibold text-madder underline" onClick={() => remove(c)}>Delete</button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
