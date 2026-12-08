import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NAV_FLAT } from '../lib/nav';
import { norm } from '../lib/format';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import { Kbd } from './ui';

/** Ctrl+K — sahifaga o'tish, foydalanuvchi/chat qidirish va tezkor amallar */
export default function CommandPalette({ open, onClose, onShortcuts }) {
  const navigate = useNavigate();
  const { toggle } = useTheme();
  const { logout } = useAuth();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) { setQ(''); setIdx(0); setTimeout(() => inputRef.current?.focus(), 0); }
  }, [open]);

  const items = useMemo(() => {
    const t = q.trim();
    const nq = norm(t);
    const out = [];
    if (t) {
      if (/^\d{3,}$/.test(t)) {
        out.push({ id: 'profile', icon: 'users', label: `Profilni ochish: ID ${t}`, hint: 'Foydalanuvchi', run: () => navigate(`/foydalanuvchilar/${t}`) });
        out.push({ id: 'chat', icon: 'chat', label: `Chat ochish: ID ${t}`, hint: 'Chat', run: () => navigate(`/chat/${t}`) });
      }
      if (/^@?[a-z0-9_]{3,}$/i.test(t) && !/^\d+$/.test(t)) {
        const b = t.replace(/^@/, '');
        if (/bot$/i.test(b)) out.push({ id: 'botopen', icon: 'bot', label: `Botni ochish: @${b}`, hint: 'Bot', run: () => navigate(`/botlar/${encodeURIComponent(b)}`) });
        out.push({ id: 'bot', icon: 'bot', label: `Bot qidirish: “${b}”`, hint: 'Botlar', run: () => navigate(`/botlar?q=${encodeURIComponent(b)}`) });
      }
      out.push({ id: 'user', icon: 'users', label: `Foydalanuvchi qidirish: “${t}”`, hint: 'Foydalanuvchilar', run: () => navigate(`/foydalanuvchilar?q=${encodeURIComponent(t)}`) });
    }
    const pages = NAV_FLAT.filter((i) => !nq || norm(`${i.label} ${i.keys || ''} ${i.group}`).includes(nq))
      .map((i) => ({ id: i.to, icon: i.icon, label: i.label, hint: i.group, run: () => navigate(i.to) }));
    const actions = [
      { id: 'theme', icon: 'moon', label: 'Mavzuni almashtirish (yorug‘/qorong‘i)', hint: 'Amal', run: toggle },
      { id: 'reload', icon: 'refresh', label: 'Sahifani yangilash', hint: 'Amal', run: () => window.location.reload() },
      { id: 'keys', icon: 'keyboard', label: 'Klaviatura yorliqlari', hint: 'Yordam', run: onShortcuts },
      { id: 'logout', icon: 'logout', label: 'Chiqish', hint: 'Amal', run: logout },
    ].filter((a) => !nq || norm(a.label).includes(nq));
    return /^\d+$/.test(t) || /^@/.test(t) || /bot$/i.test(t) ? [...out, ...pages, ...actions] : [...pages, ...out, ...actions];
  }, [q, navigate, toggle, logout, onShortcuts]);

  useEffect(() => { setIdx(0); }, [q]);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  if (!open) return null;

  const run = (it) => { onClose(); it?.run?.(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(items[idx]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };

  return (
    <div className="modal-backdrop cmd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cmd" role="dialog" aria-modal="true" aria-label="Buyruqlar oynasi">
        <div className="cmd-input">
          <Icon name="search" size={18} />
          <input ref={inputRef} autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Sahifa, amal, foydalanuvchi ID yoki ism…" aria-label="Qidirish" />
          <Kbd>Esc</Kbd>
        </div>
        <ul className="cmd-list" ref={listRef} role="listbox">
          {items.length === 0 && <li className="cmd-empty">Hech narsa topilmadi</li>}
          {items.map((it, i) => (
            <li
              key={it.id}
              role="option"
              aria-selected={i === idx}
              className={`cmd-item ${i === idx ? 'is-active' : ''}`}
              onMouseEnter={() => setIdx(i)}
              onMouseDown={(e) => { e.preventDefault(); run(it); }}
            >
              <Icon name={it.icon} size={17} />
              <span className="grow">{it.label}</span>
              <span className="muted small">{it.hint}</span>
            </li>
          ))}
        </ul>
        <div className="cmd-foot muted small">
          <span><Kbd>↑</Kbd><Kbd>↓</Kbd> tanlash</span>
          <span><Kbd>Enter</Kbd> ochish</span>
          <span><Kbd>Ctrl</Kbd>+<Kbd>K</Kbd> istalgan joyda</span>
        </div>
      </div>
    </div>
  );
}
