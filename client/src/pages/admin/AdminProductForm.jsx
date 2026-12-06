import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, fieldErrors } from '../../services/api';
import useFetch from '../../utils/useFetch';
import { ErrorBox, Field, Spinner } from '../../components/ui';

const blank = { name: '', description: '', price: '', mrp: '', category: '', stock: '0', images: '', variants: '', status: 'active', featured: false };

// variants are typed one per line as  "Size: S, M, L"
const parseVariants = (text) =>
  text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const [name, opts = ''] = line.split(':');
    return { name: name.trim(), options: opts.split(',').map((o) => o.trim()).filter(Boolean) };
  });

export default function AdminProductForm() {
  const { id } = useParams();
  const editing = !!id;
  const nav = useNavigate();
  const cats = useFetch('/categories');
  const existing = useFetch(editing ? `/admin/products/${id}` : null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const p = existing.data?.product;
    if (!p) return;
    setForm({
      name: p.name, description: p.description, price: String(p.price), mrp: p.mrp ? String(p.mrp) : '', category: p.category,
      stock: String(p.stock), images: p.images.join('\n'), variants: p.variants.map((v) => `${v.name}: ${v.options.join(', ')}`).join('\n'),
      status: p.status, featured: p.featured,
    });
  }, [existing.data]);

  if (cats.loading || (editing && existing.loading)) return <Spinner />;
  if (existing.error) return <ErrorBox message={existing.error} />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const images = form.images.split('\n').map((s) => s.trim()).filter(Boolean);
    const variants = parseVariants(form.variants);
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Product name must be at least 2 characters';
    if (form.description.trim().length < 10) errs.description = 'Description must be at least 10 characters';
    if (!(Number(form.price) > 0)) errs.price = 'Price must be greater than 0';
    if (form.mrp && Number(form.mrp) < Number(form.price)) errs.mrp = 'Original price should not be lower than the price';
    if (!form.category) errs.category = 'Choose a category';
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) errs.stock = 'Stock must be a whole number, 0 or more';
    if (images.length === 0) errs.images = 'Add at least one image URL';
    else if (images.some((u) => !/^https?:\/\/\S+$/.test(u))) errs.images = 'Each line must be a full image URL starting with http';
    if (variants.some((v) => !v.name || v.options.length === 0)) errs.variants = 'Use the format “Size: S, M, L” on each line';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    const body = { name: form.name, description: form.description, price: Number(form.price), ...(form.mrp && { mrp: Number(form.mrp) }),
      category: form.category, stock: Number(form.stock), images, variants, status: form.status, featured: form.featured };
    try {
      if (editing) await api.put(`/admin/products/${id}`, body); else await api.post('/admin/products', body);
      toast.success(editing ? 'Product updated' : 'Product created');
      nav('/admin/products');
    } catch (err) { setErrors(fieldErrors(err)); toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div>
      <Link to="/admin/products" className="text-sm underline">All products</Link>
      <h1 className="mb-6 mt-1 text-3xl font-bold">{editing ? 'Edit product' : 'Add product'}</h1>
      <form onSubmit={submit} className="panel grid gap-4 p-6 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2"><Field label="Name" htmlFor="f-name" error={errors.name}><input id="f-name" className="input" value={form.name} onChange={set('name')} /></Field></div>
        <div className="sm:col-span-2"><Field label="Description" htmlFor="f-desc" error={errors.description}><textarea id="f-desc" rows="4" className="input" value={form.description} onChange={set('description')} /></Field></div>
        <Field label="Price (₹)" htmlFor="f-price" error={errors.price}><input id="f-price" type="number" min="1" step="0.01" className="input" value={form.price} onChange={set('price')} /></Field>
        <Field label="Original price (₹, optional)" htmlFor="f-mrp" error={errors.mrp}><input id="f-mrp" type="number" min="0" step="0.01" className="input" value={form.mrp} onChange={set('mrp')} /></Field>
        <Field label="Category" htmlFor="f-cat" error={errors.category}>
          <select id="f-cat" className="input" value={form.category} onChange={set('category')}>
            <option value="">Choose a category</option>
            {cats.data.items.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Stock" htmlFor="f-stock" error={errors.stock}><input id="f-stock" type="number" min="0" className="input" value={form.stock} onChange={set('stock')} /></Field>
        <div className="sm:col-span-2"><Field label="Image URLs (one per line)" htmlFor="f-img" error={errors.images}><textarea id="f-img" rows="3" className="input font-mono" value={form.images} onChange={set('images')} placeholder="https://…" /></Field></div>
        <div className="sm:col-span-2"><Field label="Variants (optional, one group per line)" htmlFor="f-var" error={errors.variants}><textarea id="f-var" rows="2" className="input font-mono" value={form.variants} onChange={set('variants')} placeholder="Size: S, M, L" /></Field></div>
        <Field label="Status" htmlFor="f-status"><select id="f-status" className="input" value={form.status} onChange={set('status')}><option value="active">Active (visible in shop)</option><option value="draft">Draft (hidden)</option></select></Field>
        <label className="flex items-center gap-2 self-end text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-ink" checked={form.featured} onChange={set('featured')} />Feature on the home page</label>
        <div className="flex gap-3 sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</button><Link to="/admin/products" className="btn-ghost">Cancel</Link></div>
      </form>
    </div>
  );
}
