import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useInterval } from '../lib/hooks';

// Menyudagi raqamlar (kutilayotgan so'rovlar, o'qilmagan chat xabarlari) — butun panel uchun bitta manba.
const Ctx = createContext({ pending: 0, unread: 0, refresh: () => {} });

export function BadgesProvider({ children }) {
  const [pending, setPending] = useState(0);
  const [unread, setUnread] = useState(0);
  const prevUnread = useRef(null);

  const refresh = useCallback(() => {
    api.get('/admin/dashboard.php').then((d) => setPending(Number(d?.stats?.pendingRequests) || 0)).catch(() => {});
    api.get('/admin/chat_list.php').then((d) => {
      const n = (d?.chats || []).reduce((a, c) => a + (Number(c.unread) || 0), 0);
      setUnread(n);
      // Yangi xabar kelsa (va panel boshqa tabda bo'lsa) — brauzer bildirishnomasi
      if (prevUnread.current !== null && n > prevUnread.current && document.hidden && 'Notification' in window && Notification.permission === 'granted') {
        try { new Notification('Makefy Admin', { body: `Chatda ${n} ta o‘qilmagan xabar`, tag: 'mfa-chat' }); } catch { /* e'tiborsiz */ }
      }
      prevUnread.current = n;
    }).catch(() => {});
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useInterval(refresh, 30000);

  const value = useMemo(() => ({ pending, unread, refresh }), [pending, unread, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useBadges = () => useContext(Ctx);
