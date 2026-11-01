import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Alert, Spinner } from '../components/ui';

/**
 * Botdagi /panelweb tugmasi shu sahifaga olib keladi: /enter?token=...
 * Token backendda (auth/admin_token) bir martalik admin sessiyasiga aylanadi.
 */
export default function Enter() {
  const { status, refresh } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (status === 'loading' || started.current) return;
    started.current = true;

    const token = (params.get('token') || '').trim();
    // Token manzil satri va tarixda qolib ketmasin
    window.history.replaceState(null, '', '/enter');

    if (status === 'admin') {
      navigate('/', { replace: true });
      return;
    }
    if (!token) {
      setError('Havola to‘liq emas. Botga /panelweb deb qayta yozing.');
      return;
    }

    (async () => {
      try {
        await api.post('/auth/admin_token.php', { token });
        const data = await refresh();
        if (data?.role === 'admin') navigate('/', { replace: true });
        else setError('Kirish amalga oshmadi. Botga /panelweb deb qayta yozing.');
      } catch (e) {
        setError(e.message || 'Kirishda xatolik.');
      }
    })();
  }, [status, params, navigate, refresh]);

  return (
    <div className="fullscreen">
      <div className="gate">
        {error ? (
          <>
            <h1>Kirib bo‘lmadi</h1>
            <Alert tone="danger">{error}</Alert>
            <p>Botga <b>/panelweb</b> deb yozing — yangi havola 2 daqiqa amal qiladi va faqat 1 marta ishlaydi.</p>
          </>
        ) : (
          <Spinner size="lg" />
        )}
      </div>
    </div>
  );
}
