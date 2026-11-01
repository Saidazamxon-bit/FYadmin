import { useAuth } from '../context/AuthContext';
import { Button, Alert } from '../components/ui';

/**
 * Backend admin sessiyasini faqat botdagi /panelweb bir martalik havolasi bilan beradi
 * (login/parol orqali admin bo'lib kirish backendda ataylab o'chirilgan).
 */
export default function Login() {
  const { error, status, logout } = useAuth();

  return (
    <div className="fullscreen">
      <div className="login-card">
        <div className="brand brand-center">
          <span className="brand-mark brand-mark-lg">M</span>
        </div>
        <h1 className="login-title">Admin panelga kirish</h1>
        <p className="login-sub">Faqat administratorlar uchun</p>

        {error && <Alert tone="danger">{error}</Alert>}

        <Alert tone="info">
          Telegramda Makefy botiga <b>/panelweb</b> deb yozing va chiqqan <b>“Admin panelga kirish”</b> tugmasini
          bosing. Havola 2 daqiqa amal qiladi va faqat 1 marta ishlaydi.
        </Alert>

        {status === 'forbidden' && (
          <Button variant="ghost" onClick={logout} className="btn-block">Joriy sessiyadan chiqish</Button>
        )}
      </div>
    </div>
  );
}
