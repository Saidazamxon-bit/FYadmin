import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useBadges } from '../context/BadgesContext';
import { NAV, titleFor } from '../lib/nav';
import { useHotkey, useOnline, useStored } from '../lib/hooks';
import Icon from './Icon';
import CommandPalette from './CommandPalette';
import ErrorBoundary from './ErrorBoundary';
import { IconButton, Kbd, Modal, Button, Loading, useConfirm } from './ui';

const SHORTCUTS = [
  [['Ctrl', 'K'], 'Buyruqlar oynasi: sahifaga o‘tish, qidirish'],
  [['/'], 'Buyruqlar oynasini ochish'],
  [['['], 'Yon menyuni yig‘ish / yoyish'],
  [['T'], 'Mavzuni almashtirish'],
  [['?'], 'Shu yordam oynasi'],
  [['Enter'], 'Chatda xabar yuborish'],
  [['Shift', 'Enter'], 'Chatda yangi qator'],
  [['Esc'], 'Oynani yopish'],
];

export default function Layout() {
  const { logout } = useAuth();
  const confirm = useConfirm();
  const { theme, toggle } = useTheme();
  const { pending, unread } = useBadges();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useStored('mfa_sidebar_collapsed', false);
  const [cmd, setCmd] = useState(false);
  const [help, setHelp] = useState(false);
  const location = useLocation();
  const online = useOnline();
  const mainRef = useRef(null);
  const title = titleFor(location.pathname);

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  useEffect(() => {
    const total = pending + unread;
    document.title = `${total > 0 ? `(${total}) ` : ''}${title} · Makefy Admin`;
  }, [title, pending, unread]);

  const openCmd = useCallback(() => setCmd(true), []);
  useHotkey('mod+k', () => setCmd((v) => !v));
  useHotkey('/', openCmd);
  useHotkey('[', () => setCollapsed((v) => !v));
  useHotkey('t', toggle);
  useHotkey('?', () => setHelp(true));

  const badgeFor = (b) => (b === 'pending' ? pending : b === 'unread' ? unread : 0);

  async function doLogout() {
    if (await confirm({ title: 'Chiqish', message: 'Admin paneldan chiqasizmi? Qayta kirish uchun botga /panelweb yozish kerak bo‘ladi.', confirmText: 'Chiqish' })) logout();
  }

  return (
    <div className={`shell ${collapsed ? 'is-collapsed' : ''}`}>
      <a href="#main" className="skip-link">Asosiy qismga o‘tish</a>
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">M</span>
          <div className="brand-text">
            <div className="brand-name">Makefy</div>
            <div className="brand-sub">Admin panel</div>
          </div>
          <IconButton icon="chevronsLeft" label={collapsed ? 'Menyuni yoyish' : 'Menyuni yig‘ish'} className="collapse-btn" onClick={() => setCollapsed((v) => !v)} />
        </div>
        <button type="button" className="side-search" onClick={openCmd}>
          <Icon name="search" size={16} />
          <span className="grow">Qidirish…</span>
          <Kbd>Ctrl K</Kbd>
        </button>
        <nav className="nav" aria-label="Asosiy menyu">
          {NAV.map((group) => (
            <div key={group.title} className="nav-group">
              <div className="nav-title">{group.title}</div>
              {group.items.map((item) => {
                const n = badgeFor(item.badge);
                return (
                  <NavLink key={item.to} to={item.to} end={item.end} title={collapsed ? item.label : undefined} className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
                    <Icon name={item.icon} />
                    <span className="nav-label">{item.label}</span>
                    {n > 0 && <span className="nav-badge">{n > 99 ? '99+' : n}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
        <button type="button" className="nav-link nav-logout" onClick={doLogout} title={collapsed ? 'Chiqish' : undefined}>
          <Icon name="logout" />
          <span className="nav-label">Chiqish</span>
        </button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <IconButton icon="menu" label="Menyu" className="topbar-menu" onClick={() => setOpen(true)} />
          <div className="topbar-title">{title}</div>
          <div className="topbar-spacer" />
          {!online && <span className="badge badge-danger"><Icon name="wifiOff" size={13} />&nbsp;Internet yo‘q</span>}
          <button type="button" className="topbar-search" onClick={openCmd} aria-label="Qidirish (Ctrl+K)">
            <Icon name="search" size={16} />
            <span className="hide-sm">Qidirish</span>
            <Kbd>Ctrl K</Kbd>
          </button>
          <IconButton icon="keyboard" label="Klaviatura yorliqlari (?)" className="hide-sm" onClick={() => setHelp(true)} />
          <IconButton icon={theme === 'dark' ? 'sun' : 'moon'} label={theme === 'dark' ? 'Yorug‘ rejim' : 'Qorong‘i rejim'} onClick={toggle} />
        </header>
        {!online && <div className="offline-bar" role="status">Internet aloqasi uzildi — ma’lumotlar yangilanmaydi. Aloqa tiklanishi bilan davom etadi.</div>}
        <main className="content" id="main" ref={mainRef} tabIndex={-1}>
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<Loading rows={4} />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <CommandPalette open={cmd} onClose={() => setCmd(false)} onShortcuts={() => setHelp(true)} />
      <Modal open={help} onClose={() => setHelp(false)} title="Klaviatura yorliqlari" width={460} footer={<Button variant="secondary" onClick={() => setHelp(false)}>Yopish</Button>}>
        <ul className="list list-flush">
          {SHORTCUTS.map(([keys, label]) => (
            <li key={label} className="list-row">
              <span className="grow">{label}</span>
              <span className="row gap-xs">{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</span>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
