import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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

  // Biror so'rov ADMIN_REQUIRED qaytarsa — darhol chiqarib yubormaymiz: avval /auth/me orqali
  // sessiyani qayta tekshiramiz (kirishdan keyingi parallel so'rovlar yoki bitta endpoint xatosi
  // sabab "yolg'on chiqish" bo'lmasin). Faqat me ham admin emasligini tasdiqlasa — login sahifasi.
  const checking = useRef(null);
  useEffect(() => {
    const onUnauthorized = () => {
      if (checking.current) return;
      checking.current = (async () => {
        try {
          await new Promise((r) => setTimeout(r, 400));
          let data = await api.get('/auth/me.php');
          if (data?.role !== 'admin') {
            await new Promise((r) => setTimeout(r, 1200));
            data = await api.get('/auth/me.php');
          }
          setCsrfToken(data?.csrfToken ?? null);
          if (data?.role !== 'admin') setStatus((s) => (s === 'admin' ? (data?.authenticated ? 'forbidden' : 'guest') : s));
        } catch {
          // Tarmoq xatosi — sessiyani saqlab qolamiz
        } finally {
          setTimeout(() => { checking.current = null; }, 3000);
        }
      })();
    };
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
