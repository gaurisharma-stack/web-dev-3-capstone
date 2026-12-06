import { useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';

export const Spinner = ({ label = 'Loading' }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-mute" role="status">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-ink" />
    <span className="text-sm">{label}</span>
  </div>
);

export const Empty = ({ title, children, action }) => (
  <div className="panel px-6 py-14 text-center">
    <h3 className="text-lg font-bold">{title}</h3>
    {children && <p className="mx-auto mt-1 max-w-md text-sm text-mute">{children}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="panel border-madder/40 px-6 py-10 text-center">
    <p className="font-semibold text-madder">{message}</p>
    {onRetry && <button onClick={onRetry} className="btn-ghost mt-4">Try again</button>}
  </div>
);

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
      <button className="btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={16} />Previous</button>
      <span className="text-sm text-mute">Page {page} of {pages}</span>
      <button className="btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next<ChevronRight size={16} /></button>
    </nav>
  );
}

export function Stars({ value = 0, count, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? 'fill-turmeric text-turmeric' : 'text-line'} />
      ))}
      {count !== undefined && <span className="ml-1 text-xs text-mute">({count})</span>}
    </span>
  );
}

export function Field({ label, error, children, htmlFor }) {
  return (
    <div>
      {label && <label htmlFor={htmlFor} className="label">{label}</label>}
      {children}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}

// Confirmation before destructive actions (required by the handbook).
//   const [confirm, dialog] = useConfirm();
//   if (await confirm({ title, message, confirmLabel })) { ...delete... }   // render {dialog} once
export function useConfirm() {
  const [state, setState] = useState(null);
  const confirm = (opts) => new Promise((resolve) => setState({ ...opts, resolve }));
  const close = (v) => { state.resolve(v); setState(null); };
  const dialog = state && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" role="dialog" aria-modal="true">
      <div className="panel w-full max-w-sm p-6">
        <h3 className="text-lg font-bold">{state.title || 'Are you sure?'}</h3>
        <p className="mt-2 text-sm text-mute">{state.message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => close(false)}>Keep it</button>
          <button className="btn-danger" onClick={() => close(true)} autoFocus>{state.confirmLabel || 'Delete'}</button>
        </div>
      </div>
    </div>
  );
  return [confirm, dialog];
}

export const StatusBadge = ({ status }) => {
  const tone = {
    Placed: 'bg-turmeric/20 text-[#7a5600]', Confirmed: 'bg-ink/10 text-ink', Shipped: 'bg-ink/10 text-ink',
    Delivered: 'bg-leaf/15 text-leaf', Cancelled: 'bg-madder/10 text-madder',
    paid: 'bg-leaf/15 text-leaf', pending: 'bg-turmeric/20 text-[#7a5600]', refunded: 'bg-mute/15 text-mute',
    active: 'bg-leaf/15 text-leaf', draft: 'bg-mute/15 text-mute',
  }[status] || 'bg-mute/15 text-mute';
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone}`}>{status}</span>;
};
