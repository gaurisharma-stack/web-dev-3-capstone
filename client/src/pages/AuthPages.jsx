import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, fieldErrors } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Field } from '../components/ui';

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const pwProblem = (p) =>
  p.length < 8 ? 'Password must be at least 8 characters'
  : !/[a-z]/.test(p) ? 'Password needs a lowercase letter'
  : !/[A-Z]/.test(p) ? 'Password needs an uppercase letter'
  : !/\d/.test(p) ? 'Password needs a number' : '';

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold">{title}</h1>
      {subtitle && <p className="mt-2 text-mute">{subtitle}</p>}
      <div className="panel mt-6 p-6">{children}</div>
      <p className="mt-6 text-center text-sm text-mute">{footer}</p>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!EMAIL_RX.test(form.email)) errs.email = 'Enter a valid email address';
    if (!form.password) errs.password = 'Enter your password';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const user = await login(form);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      nav(loc.state?.from || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) { setErrors({ form: errMsg(err) }); } finally { setBusy(false); }
  };

  return (
    <Shell title="Log in" footer={<>New here? <Link to="/register" className="font-semibold text-ink underline">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <p className="rounded-md bg-madder/10 p-3 text-sm text-madder" role="alert">{errors.form}</p>}
        <Field label="Email" htmlFor="email" error={errors.email}><input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={set('email')} /></Field>
        <Field label="Password" htmlFor="password" error={errors.password}><input id="password" type="password" autoComplete="current-password" className="input" value={form.password} onChange={set('password')} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <Link to="/forgot-password" className="block text-center text-sm underline">Forgot your password?</Link>
      </form>
      <div className="mt-6 rounded-md bg-paper p-3 text-xs text-mute">
        Demo accounts: <br />Customer: customer@kaarigar.test / Customer@123<br />Admin: admin@kaarigar.test / Admin@123
      </div>
    </Shell>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (!EMAIL_RX.test(form.email)) errs.email = 'Enter a valid email address';
    if (pwProblem(form.password)) errs.password = pwProblem(form.password);
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      toast.success('Account created');
      nav('/', { replace: true });
    } catch (err) { setErrors({ ...fieldErrors(err), form: errMsg(err) }); } finally { setBusy(false); }
  };

  return (
    <Shell title="Create your account" footer={<>Already have an account? <Link to="/login" className="font-semibold text-ink underline">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && !errors.name && !errors.email && !errors.password && <p className="rounded-md bg-madder/10 p-3 text-sm text-madder" role="alert">{errors.form}</p>}
        <Field label="Full name" htmlFor="name" error={errors.name}><input id="name" autoComplete="name" className="input" value={form.name} onChange={set('name')} /></Field>
        <Field label="Email" htmlFor="email" error={errors.email}><input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={set('email')} /></Field>
        <Field label="Password" htmlFor="password" error={errors.password}><input id="password" type="password" autoComplete="new-password" className="input" value={form.password} onChange={set('password')} />
          <p className="mt-1 text-xs text-mute">At least 8 characters with upper case, lower case and a number.</p></Field>
        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}><input id="confirm" type="password" autoComplete="new-password" className="input" value={form.confirm} onChange={set('confirm')} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!EMAIL_RX.test(email)) return setError('Enter a valid email address');
    setError(''); setBusy(true);
    try { const { data } = await api.post('/auth/forgot-password', { email }); setDone(data); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Shell title="Reset your password" subtitle="Enter your email and we will generate a reset link." footer={<Link to="/login" className="font-semibold text-ink underline">Back to log in</Link>}>
      {done ? (
        <div className="space-y-3 text-sm">
          <p>{done.message}</p>
          {done.resetUrl && (
            <p className="rounded-md border border-turmeric bg-turmeric/10 p-3">
              Demo mode: there is no email service, so open the link here: <Link className="break-all font-semibold underline" to={new URL(done.resetUrl).pathname}>Reset password</Link>
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email" htmlFor="email" error={error}><input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Sending…' : 'Get reset link'}</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const nav = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (pwProblem(password)) errs.password = pwProblem(password);
    if (confirm !== password) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      toast.success('Password updated. Log in with your new password.');
      nav('/login', { replace: true });
    } catch (err) { setErrors({ form: errMsg(err) }); } finally { setBusy(false); }
  };

  return (
    <Shell title="Choose a new password" footer={<Link to="/login" className="font-semibold text-ink underline">Back to log in</Link>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <p className="rounded-md bg-madder/10 p-3 text-sm text-madder" role="alert">{errors.form}</p>}
        <Field label="New password" htmlFor="password" error={errors.password}><input id="password" type="password" autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Field label="Confirm new password" htmlFor="confirm" error={errors.confirm}><input id="confirm" type="password" autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
      </form>
    </Shell>
  );
}
