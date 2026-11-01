import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setCsrfToken } from '../lib/api';

const AuthContext = createContext(null);

/**
 * status: loading | guest | admin | forbidden
 * `forbidden` — tizimga kirgan, lekin admin emas (oddiy foydalanuvchi sessiyasi).
 */
export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    const data = await api.get('/auth/me.php');
    setCsrfToken(data?.csrfToken ?? null);
    if (!data?.authenticated) setStatus('guest');
    else if (data.role === 'admin') setStatus('admin');
    else setStatus('forbidden');
    return data;
  }, []);

  useEffect(() => {
    refresh().catch((e) => {
      setError(e.message || '');
      setStatus('guest');
    });
  }, [refresh]);

  // Sessiya tugasa (ADMIN_REQUIRED) — login sahifasiga qaytaramiz
  useEffect(() => {
    const onUnauthorized = () => setStatus((s) => (s === 'admin' ? 'guest' : s));
    window.addEventListener('admin:unauthorized', onUnauthorized);
    return () => window.removeEventListener('admin:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(
    async (loginValue, pass) => {
      setError('');
      try {
        await api.post('/auth/login.php', { login: loginValue, pass });
        const data = await refresh();
        if (data?.authenticated && data.role !== 'admin') {
          setError('Bu hisobda admin huquqi yo‘q.');
          return false;
        }
        return data?.role === 'admin';
      } catch (e) {
        setError(e.message || 'Kirishda xatolik.');
        return false;
      }
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    await api.post('/auth/logout.php').catch(() => {});
    setStatus('guest');
  }, []);

  const value = useMemo(() => ({ status, error, setError, login, logout, refresh }), [status, error, login, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth AuthProvider ichida ishlatilishi kerak');
  return ctx;
}
