import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg, fieldErrors } from '../services/api';
import useFetch from '../utils/useFetch';
import { useAuth } from '../context/AuthContext';
import { Empty, Field, Spinner, useConfirm } from '../components/ui';

const blank = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', isDefault: false };

// Reused by the profile page and by checkout (when adding a new address).
export function AddressForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(initial ? { ...blank, ...initial } : blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.fullName.trim().length < 2) errs.fullName = 'Enter the recipient name';
    if (!/^[6-9]\d{9}$/.test(form.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    if (form.line1.trim().length < 3) errs.line1 = 'Enter the address line';
    if (form.city.trim().length < 2) errs.city = 'Enter the city';
    if (form.state.trim().length < 2) errs.state = 'Enter the state';
    if (!/^\d{6}$/.test(form.pincode)) errs.pincode = 'Pincode must be 6 digits';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const body = { ...form };
      delete body._id; delete body.user; delete body.createdAt; delete body.updatedAt; delete body.__v;
      const { data } = initial?._id ? await api.put(`/addresses/${initial._id}`, body) : await api.post('/addresses', body);
      toast.success('Address saved');
      onSaved(data.address);
    } catch (err) { setErrors(fieldErrors(err)); toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const text = (k, label, props = {}) => (
    <Field label={label} htmlFor={`a-${k}`} error={errors[k]}><input id={`a-${k}`} className="input" value={form[k]} onChange={set(k)} {...props} /></Field>
  );

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {text('fullName', 'Full name')}
      {text('phone', 'Mobile number', { inputMode: 'numeric', maxLength: 10 })}
      <div className="sm:col-span-2">{text('line1', 'Address line 1')}</div>
      <div className="sm:col-span-2">{text('line2', 'Address line 2 (optional)')}</div>
      {text('city', 'City')}
      {text('state', 'State')}
      {text('pincode', 'Pincode', { inputMode: 'numeric', maxLength: 6 })}
      <label className="flex items-center gap-2 self-end text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-ink" checked={form.isDefault} onChange={set('isDefault')} />Make this my default address</label>
      <div className="flex gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export default function Profile() {
  const [tab, setTab] = useState('details');
  const tabs = [['details', 'Details'], ['addresses', 'Addresses'], ['password', 'Password']];
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-bold">Your account</h1>
      <div className="mt-6 flex gap-1 border-b border-line" role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? 'border-ink' : 'border-transparent text-mute hover:text-ink'}`}>{l}</button>
        ))}
      </div>
      <div className="mt-6">
        {tab === 'details' && <Details />}
        {tab === 'addresses' && <Addresses />}
        {tab === 'password' && <Password />}
      </div>
    </div>
  );
}

function Details() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { const { data } = await api.put('/auth/me', form); setUser(data.user); toast.success('Profile updated'); }
    catch (err) { setErrors(fieldErrors(err)); toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="panel max-w-md space-y-4 p-6" noValidate>
      <Field label="Name" htmlFor="p-name" error={errors.name}><input id="p-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="Email"><input className="input bg-paper" value={user.email} disabled /></Field>
      <Field label="Mobile number" htmlFor="p-phone" error={errors.phone}><input id="p-phone" className="input" value={form.phone} maxLength={10} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
      <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}

function Password() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const p = form.newPassword;
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Enter your current password';
    if (p.length < 8 || !/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p)) errs.newPassword = 'Use 8+ characters with upper case, lower case and a number';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await api.put('/auth/change-password', form); toast.success('Password updated'); setForm({ currentPassword: '', newPassword: '' }); }
    catch (err) { setErrors({ currentPassword: errMsg(err) }); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="panel max-w-md space-y-4 p-6" noValidate>
      <Field label="Current password" htmlFor="cp" error={errors.currentPassword}><input id="cp" type="password" className="input" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></Field>
      <Field label="New password" htmlFor="np" error={errors.newPassword}><input id="np" type="password" className="input" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></Field>
      <button className="btn-primary" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
    </form>
  );
}

function Addresses() {
  const { data, loading, reload } = useFetch('/addresses');
  const [editing, setEditing] = useState(null); // null | 'new' | address
  const [confirm, dialog] = useConfirm();

  const remove = async (a) => {
    if (!(await confirm({ title: 'Delete this address?', message: `${a.line1}, ${a.city} will be removed. Past orders are not affected.` }))) return;
    try { await api.delete(`/addresses/${a._id}`); toast.success('Address deleted'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  if (loading) return <Spinner />;
  return (
    <div className="space-y-4">
      {dialog}
      {editing ? (
        <div className="panel p-6">
          <h2 className="mb-4 text-lg font-bold">{editing === 'new' ? 'New address' : 'Edit address'}</h2>
          <AddressForm initial={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
        </div>
      ) : (
        <>
          {data.items.length === 0 && <Empty title="No saved addresses">Add one now so checkout is faster.</Empty>}
          {data.items.map((a) => (
            <div key={a._id} className="panel flex flex-wrap justify-between gap-3 p-4 text-sm">
              <p><span className="font-bold">{a.fullName}</span> {a.isDefault && <span className="ml-1 rounded-full bg-ink/10 px-2 py-0.5 text-xs font-semibold">Default</span>}<br />
                {a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
              <div className="flex items-start gap-3"><button className="font-semibold underline" onClick={() => setEditing(a)}>Edit</button><button className="font-semibold text-madder underline" onClick={() => remove(a)}>Delete</button></div>
            </div>
          ))}
          <button className="btn-primary" onClick={() => setEditing('new')}>Add an address</button>
        </>
      )}
    </div>
  );
}
