import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, Spinner } from './ui';

export function FullScreenLoader() {
  return (
    <div className="fullscreen">
      <Spinner size="lg" />
    </div>
  );
}

export function RequireAdmin({ children }) {
  const { status, logout } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'admin') return children;
  if (status === 'forbidden') {
    return (
      <div className="fullscreen">
        <div className="gate">
          <h1>Ruxsat yo‘q</h1>
          <p>Bu hisob admin emas. Admin hisobi bilan qayta kiring.</p>
          <Button variant="secondary" onClick={logout}>Chiqish</Button>
        </div>
      </div>
    );
  }
  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

export function RequireGuest({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'admin') return <Navigate to={location.state?.from || '/'} replace />;
  return children;
}
