import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../lib/api';
import Icon from './Icon';
import { IconButton } from './ui';

const NAV = [
  {
    title: 'Asosiy',
    items: [
      { to: '/', end: true, icon: 'dashboard', label: 'Boshqaruv paneli' },
      { to: '/platforma', icon: 'globe', label: 'Platforma' },
      { to: '/foydalanuvchilar', icon: 'users', label: 'Foydalanuvchilar' },
    ],
  },
  {
    title: 'Moliya va so‘rovlar',
    items: [
      { to: '/sorovlar', icon: 'inbox', label: 'So‘rovlar', badge: 'pending' },
      { to: '/kartalar', icon: 'card', label: 'Karta to‘lovlari' },
      { to: '/promokodlar', icon: 'ticket', label: 'Promokodlar' },
      { to: '/kanallar', icon: 'megaphone', label: 'Pul ishlash kanallari' },
    ],
  },
  {
    title: 'Tariflar va turlar',
    items: [
      { to: '/tariflar', icon: 'crown', label: 'Umumiy tariflar' },
      { to: '/bot-tariflar', icon: 'layers', label: 'Bot tariflari' },
      { to: '/turlar', icon: 'shapes', label: 'Bot turlari' },
      { to: '/shablonlar', icon: 'refresh', label: 'Shablonlar (yangilash)' },
    ],
  },
  {
    title: 'Tizim',
    items: [
      { to: '/chat', icon: 'chat', label: 'Chat' },
      { to: '/ai', icon: 'sparkles', label: 'AI sozlamalari' },
      { to: '/rozilik', icon: 'file', label: 'Rozilik qaydlari' },
    ],
  },
];

function usePendingCount() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .get('/admin/dashboard.php')
        .then((d) => alive && setCount(Number(d?.stats?.pendingRequests) || 0))
        .catch(() => {});
    load();
    const iv = setInterval(load, 60000);
    return () => { alive = false; clearInterval(iv); };
  }, []);
  return count;
}

export default function Layout() {
  const { logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const pending = usePendingCount();

  useEffect(() => { setOpen(false); }, [location.pathname]);

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">M</span>
          <div>
            <div className="brand-name">Makefy</div>
            <div className="brand-sub">Admin panel</div>
          </div>
        </div>
        <nav className="nav" aria-label="Asosiy menyu">
          {NAV.map((group) => (
            <div key={group.title} className="nav-group">
              <div className="nav-title">{group.title}</div>
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  {item.badge === 'pending' && pending > 0 && <span className="nav-badge">{pending}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button type="button" className="nav-link nav-logout" onClick={logout}>
          <Icon name="logout" />
          <span>Chiqish</span>
        </button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <IconButton icon="menu" label="Menyu" className="topbar-menu" onClick={() => setOpen(true)} />
          <div className="topbar-spacer" />
          <IconButton icon={theme === 'dark' ? 'sun' : 'moon'} label={theme === 'dark' ? 'Yorug‘ rejim' : 'Qorong‘i rejim'} onClick={toggle} />
        </header>
        <main className="content" id="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
