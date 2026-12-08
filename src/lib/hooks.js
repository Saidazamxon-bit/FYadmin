import { useCallback, useEffect, useRef, useState } from 'react';

/** Ma'lumot yuklash: { data, error, loading, reload, setData }. Eskirgan javoblar e'tiborsiz qoldiriladi. */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true, updatedAt: 0 });
  const seq = useRef(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async () => {
    const id = ++seq.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fnRef.current();
      if (id === seq.current) setState({ data, error: null, loading: false, updatedAt: Date.now() });
    } catch (error) {
      if (id === seq.current) setState((s) => ({ ...s, error, loading: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
    return () => { seq.current += 1; };
  }, [run]);

  const setData = useCallback((next) => {
    setState((s) => ({ ...s, data: typeof next === 'function' ? next(s.data) : next }));
  }, []);

  return { ...state, reload: run, setData };
}

export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

/** Sahifa ko'rinib turganda har `ms` da `fn` ni chaqiradi; tab yashirilsa to'xtaydi, qaytganda darhol yangilaydi. */
export function useInterval(fn, ms, enabled = true) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    if (!enabled || !ms) return undefined;
    let iv = null;
    const start = () => { if (!iv) iv = setInterval(() => fnRef.current(), ms); };
    const stop = () => { clearInterval(iv); iv = null; };
    const onVis = () => {
      if (document.hidden) stop();
      else { fnRef.current(); start(); }
    };
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVis);
    return () => { stop(); document.removeEventListener('visibilitychange', onVis); };
  }, [ms, enabled]);
}

/** localStorage bilan sinxron holat (bir xil kalitli barcha komponentlar va tablar orasida) */
export function useStored(key, initial) {
  const read = () => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : JSON.parse(raw);
    } catch { return initial; }
  };
  const [v, setV] = useState(read);
  const set = useCallback((next) => {
    setV((prev) => {
      const val = typeof next === 'function' ? next(prev) : next;
      try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* saqlab bo'lmadi */ }
      queueMicrotask(() => window.dispatchEvent(new CustomEvent('mfa-store', { detail: key })));
      return val;
    });
  }, [key]);
  useEffect(() => {
    const onLocal = (e) => { if (e.detail === key) setV(read()); };
    const onStorage = (e) => { if (e.key === key) setV(read()); };
    window.addEventListener('mfa-store', onLocal);
    window.addEventListener('storage', onStorage);
    return () => { window.removeEventListener('mfa-store', onLocal); window.removeEventListener('storage', onStorage); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [v, set];
}

/** Brauzer tabidagi sarlavha */
export function useTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} · Makefy Admin`;
  }, [title]);
}

/** Klaviatura yorlig'i: combo = 'mod+k' | '/' | 'Escape' */
export function useHotkey(combo, handler, enabled = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled) return undefined;
    const parts = combo.toLowerCase().split('+');
    const key = parts.pop();
    const mod = parts.includes('mod');
    const onKey = (e) => {
      if (e.key?.toLowerCase() !== key) return;
      if (mod !== (e.metaKey || e.ctrlKey)) return;
      if (!mod) {
        const t = e.target;
        if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      }
      e.preventDefault();
      ref.current(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [combo, enabled]);
}

/** Tarmoq holati */
export function useOnline() {
  const [on, setOn] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const up = () => setOn(true);
    const down = () => setOn(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return on;
}

/** Saqlanmagan o'zgarishlar bo'lsa sahifani yopishdan oldin ogohlantiradi */
export function useUnsavedWarning(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;
    const fn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', fn);
    return () => window.removeEventListener('beforeunload', fn);
  }, [dirty]);
}
