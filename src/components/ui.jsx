import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { copyText, downloadCsv, norm, timeAgo } from '../lib/format';

/* ---------- Button ---------- */
export function Button({ variant = 'primary', size = 'md', icon, loading, children, className = '', type = 'button', disabled, ...rest }) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} btn-${size} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="spinner spinner-sm" aria-hidden="true" /> : icon ? <Icon name={icon} size={size === 'sm' ? 15 : 17} /> : null}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, variant = 'ghost', className = '', ...rest }) {
  return (
    <button type="button" className={`btn btn-${variant} btn-icon ${className}`} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

/* ---------- Layout bloklar ---------- */
export function Card({ title, actions, children, className = '', padded = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-head">
          {title && <h2 className="card-title">{title}</h2>}
          {actions && <div className="card-actions">{actions}</div>}
        </div>
      )}
      <div className={padded ? 'card-body' : ''}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatCard({ label, value, hint, tone, icon, to, title }) {
  const inner = (
    <>
      <div className="stat-top">
        <div className="stat-label">{label}</div>
        {icon && <span className="stat-icon"><Icon name={icon} size={17} /></span>}
      </div>
      <div className="stat-value" title={title}>{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </>
  );
  const cls = `stat ${tone ? `stat-${tone}` : ''} ${to ? 'stat-link' : ''}`;
  return to ? <Link to={to} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function StatGrid({ children }) {
  return <div className="stat-grid">{children}</div>;
}

export function Tabs({ value, onChange, items }) {
  return (
    <div className="tabs" role="tablist">
      {items.map(([key, label, count, tone]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          className={`tab ${value === key ? 'is-active' : ''}`}
          onClick={() => onChange(key)}
        >
          {label}
          {count != null && <span className={`tab-count ${tone === 'muted' ? 'tab-count-muted' : ''}`}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Formalar ---------- */
export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export const Input = ({ className = '', ...rest }) => <input className={`input ${className}`} {...rest} />;
export const Textarea = ({ className = '', ...rest }) => <textarea className={`input textarea ${className}`} {...rest} />;
export const Select = ({ className = '', children, ...rest }) => (
  <select className={`input select ${className}`} {...rest}>{children}</select>
);

export function Switch({ checked, onChange, label, disabled }) {
  const id = useId();
  return (
    <label className="switch" htmlFor={id}>
      <input id={id} type="checkbox" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true"><span className="switch-thumb" /></span>
      {label && <span className="switch-label">{label}</span>}
    </label>
  );
}

export function SearchInput({ value, onChange, placeholder, className = '' }) {
  return (
    <div className={`search ${className}`}>
      <Icon name="search" size={16} />
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

/* ---------- Holatlar ---------- */
export function Spinner({ size = 'md' }) {
  return <span className={`spinner spinner-${size}`} role="status" aria-label="Yuklanmoqda" />;
}

export function Skeleton({ h = 16, w = '100%', className = '' }) {
  return <div className={`skeleton ${className}`} style={{ height: h, width: w }} />;
}

export function Loading({ rows = 3 }) {
  return (
    <div className="stack">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} h={56} />)}
    </div>
  );
}

export function Alert({ tone = 'info', children, onClose }) {
  const icon = tone === 'danger' ? 'alert' : tone === 'success' ? 'check' : 'info';
  return (
    <div className={`alert alert-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon name={icon} size={17} />
      <div className="alert-body">{children}</div>
      {onClose && <button type="button" className="alert-close" onClick={onClose} aria-label="Yopish"><Icon name="x" size={15} /></button>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="empty">
      <div className="empty-icon empty-icon-danger"><Icon name="alert" size={26} /></div>
      <div className="empty-title">Ma’lumotni yuklab bo‘lmadi</div>
      <div className="empty-body">{error.message || String(error)}</div>
      {onRetry && <Button variant="secondary" icon="refresh" onClick={onRetry}>Qayta urinish</Button>}
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, body }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={26} /></div>
      <div className="empty-title">{title}</div>
      {body && <div className="empty-body">{body}</div>}
    </div>
  );
}

/** Yuklanish / xato / bo'sh holatlarini bir joyda boshqaradi */
export function AsyncView({ state, children, rows = 4 }) {
  if (state.error && !state.data) return <ErrorState error={state.error} onRetry={state.reload} />;
  if (state.loading && !state.data) return <Loading rows={rows} />;
  if (!state.data) return null;
  return children(state.data);
}

/* ---------- Modal ---------- */
export function Modal({ open, onClose, title, children, footer, width = 480 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('input, textarea, select, button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }} ref={ref}>
        <div className="modal-head">
          <h3>{title}</h3>
          <IconButton icon="x" label="Yopish" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Toast ---------- */
const ToastCtx = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);

  const push = useCallback((tone, text) => {
    const id = ++idRef.current;
    setItems((l) => [...l.slice(-3), { id, tone, text }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), tone === 'danger' ? 6000 : 3500);
  }, []);

  const api = useMemo(
    () => ({
      success: (t) => push('success', t),
      error: (t) => push('danger', t),
      info: (t) => push('info', t),
    }),
    [push],
  );

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`} role={t.tone === 'danger' ? 'alert' : 'status'}>
            <Icon name={t.tone === 'danger' ? 'alert' : t.tone === 'success' ? 'check' : 'info'} size={17} />
            <span className="grow">{t.text}</span>
            <button type="button" className="alert-close" aria-label="Yopish" onClick={() => setItems((l) => l.filter((x) => x.id !== t.id))}><Icon name="x" size={14} /></button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast ToastProvider ichida ishlatilishi kerak');
  return ctx;
}

/* ---------- Tasdiqlash oynasi (window.confirm o'rniga) ---------- */
const ConfirmCtx = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);

  const confirm = useCallback(
    (opts) => new Promise((resolve) => setState({ ...(typeof opts === 'string' ? { message: opts } : opts), resolve })),
    [],
  );
  const close = (result) => {
    state?.resolve(result);
    setState(null);
  };

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal
        open={!!state}
        onClose={() => close(false)}
        title={state?.title || 'Tasdiqlang'}
        width={420}
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>Bekor qilish</Button>
            <Button variant={state?.danger === false ? 'primary' : 'danger'} onClick={() => close(true)}>
              {state?.confirmText || 'Ha, davom etish'}
            </Button>
          </>
        }
      >
        <p className="confirm-text">{state?.message}</p>
      </Modal>
    </ConfirmCtx.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmCtx);
  if (!ctx) throw new Error('useConfirm ConfirmProvider ichida ishlatilishi kerak');
  return ctx;
}

/* ---------- Kichik yordamchilar ---------- */
export function Kbd({ children }) {
  return <kbd className="kbd">{children}</kbd>;
}

export function CopyButton({ value, label = 'Nusxa olish', size = 14, className = '' }) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`copy-btn ${className}`}
      title={label}
      aria-label={label}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const ok = await copyText(value);
        if (ok) { setDone(true); setTimeout(() => setDone(false), 1200); toast.success('Nusxa olindi.'); } else toast.error('Nusxa olib bo‘lmadi.');
      }}
    >
      <Icon name={done ? 'check' : 'copy'} size={size} />
    </button>
  );
}

/** ID + nusxa tugmasi */
export function IdTag({ id }) {
  if (id === null || id === undefined || id === '') return <span className="muted">—</span>;
  return <span className="id-tag mono">{id}<CopyButton value={id} label="ID nusxasi" size={12} /></span>;
}

export function Progress({ value = 0, max = 100, tone }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (Number(value) / Number(max)) * 100)) : 0;
  const t = tone || (pct >= 100 ? 'danger' : pct >= 80 ? 'warn' : 'accent');
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`progress-bar progress-${t}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** "Yangilandi: 2 daqiqa oldin" — har 30 soniyada qayta chiziladi */
export function UpdatedAt({ ts }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(iv);
  }, []);
  if (!ts) return null;
  return <span className="muted small nowrap" title={new Date(ts).toLocaleString()}><Icon name="clock" size={13} /> {timeAgo(new Date(ts))}</span>;
}

export function RefreshButton({ state, label = 'Yangilash' }) {
  return (
    <Button variant="secondary" icon="refresh" onClick={state.reload} loading={state.loading && !!state.data}>
      <span className="hide-sm">{label}</span>
    </Button>
  );
}

/* ---------- Sahifalash ---------- */
export function Pagination({ page, pages, onPage, total, from, to }) {
  if (pages <= 1 && total === undefined) return null;
  return (
    <div className="pager">
      {total !== undefined && <span className="muted small">{total > 0 ? `${from}–${to} / ${total}` : '0 ta'}</span>}
      {pages > 1 && (
        <div className="row gap-xs">
          <IconButton icon="chevronLeft" label="Oldingi sahifa" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)} />
          <span className="pager-num">{page} / {pages}</span>
          <IconButton icon="chevronRight" label="Keyingi sahifa" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)} />
        </div>
      )}
    </div>
  );
}

/**
 * Universal jadval: saralash, qidiruv, sahifalash, CSV eksport.
 * columns: [{ key, label, render?(row), sort?: (row)=>value | false, csv?: (row)=>value | false, className?, align? }]
 */
export function DataTable({
  rows = [], columns, rowKey = 'id', pageSize = 20, search, searchPlaceholder = 'Qidirish…', toolbar,
  csvName, empty, initialSort, onRowClick, dense,
}) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(initialSort || null); // { key, dir: 1|-1 }
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const nq = norm(q.trim());
    let out = rows;
    if (nq && search) out = out.filter((r) => norm(search(r)).includes(nq));
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const get = typeof col?.sort === 'function' ? col.sort : (r) => r[sort.key];
      out = [...out].sort((a, b) => {
        const x = get(a);
        const y = get(b);
        const nx = Number(x);
        const ny = Number(y);
        const bothNum = x !== '' && y !== '' && x !== null && y !== null && !Number.isNaN(nx) && !Number.isNaN(ny);
        const c = bothNum ? nx - ny : String(x ?? '').localeCompare(String(y ?? ''), 'uz');
        return c * sort.dir;
      });
    }
    return out;
  }, [rows, q, sort, columns, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * pageSize, cur * pageSize);
  useEffect(() => { setPage(1); }, [q, rows.length]);

  const toggleSort = (c) => {
    if (c.sort === false) return;
    setSort((s) => (s?.key === c.key ? (s.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 }));
  };

  const exportCsv = () => {
    const cols = columns.filter((c) => c.csv !== false && c.label).map((c) => [typeof c.csv === 'function' ? c.csv : (r) => r[c.key], c.label]);
    downloadCsv(`${csvName || 'export'}.csv`, filtered, cols);
  };

  return (
    <div className="dt">
      {(search || toolbar || csvName) && (
        <div className="dt-toolbar">
          {search && <SearchInput value={q} onChange={setQ} placeholder={searchPlaceholder} className="grow" />}
          {toolbar}
          {csvName && rows.length > 0 && <Button variant="secondary" size="sm" icon="download" onClick={exportCsv}>CSV</Button>}
        </div>
      )}
      {filtered.length === 0 ? (
        empty || <EmptyState icon="search" title={q ? 'Hech narsa topilmadi' : 'Ma’lumot yo‘q'} body={q ? 'Qidiruv so‘zini o‘zgartirib ko‘ring.' : undefined} />
      ) : (
        <div className="table-wrap">
          <table className={`table ${dense ? 'table-dense' : ''}`}>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className={`${c.align === 'right' ? 'ta-r' : ''} ${c.sort === false ? '' : 'th-sort'}`} onClick={() => toggleSort(c)} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                    {c.label}
                    {sort?.key === c.key && <Icon name={sort.dir === 1 ? 'up' : 'down'} size={12} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slice.map((r, i) => (
                <tr key={typeof rowKey === 'function' ? rowKey(r, i) : (r[rowKey] ?? i)} className={onRowClick ? 'tr-click' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                  {columns.map((c) => (
                    <td key={c.key} className={`${c.className || ''} ${c.align === 'right' ? 'ta-r' : ''}`}>{c.render ? c.render(r) : (r[c.key] ?? '—')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={cur} pages={pages} onPage={setPage} total={filtered.length} from={(cur - 1) * pageSize + 1} to={Math.min(cur * pageSize, filtered.length)} />
    </div>
  );
}

/* ---------- O'ng tomondan chiquvchi panel ---------- */
export function Drawer({ open, onClose, title, children, footer, width = 460 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }}>
        <div className="modal-head">
          <h3>{title}</h3>
          <IconButton icon="x" label="Yopish" onClick={onClose} />
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </aside>
    </div>
  );
}

/** Kalit–qiymat ro'yxati */
export function KV({ items }) {
  return (
    <dl className="kv">
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k} className="kv-row"><dt>{k}</dt><dd>{v === null || v === undefined || v === '' ? '—' : v}</dd></div>
      ))}
    </dl>
  );
}
