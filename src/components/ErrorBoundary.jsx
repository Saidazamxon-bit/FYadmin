import { Component } from 'react';
import Icon from './Icon';

/** Sahifadagi kutilmagan xato butun panelni oq ekranga aylantirmasligi uchun */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI xatosi:', error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunk = /dynamically imported module|Loading chunk|Failed to fetch/i.test(String(this.state.error?.message));
    return (
      <div className="empty" role="alert">
        <div className="empty-icon empty-icon-danger"><Icon name="alert" size={26} /></div>
        <div className="empty-title">{chunk ? 'Panel yangilangan' : 'Sahifada xatolik yuz berdi'}</div>
        <div className="empty-body">{chunk ? 'Yangi versiyani yuklash uchun sahifani qayta oching.' : String(this.state.error?.message || this.state.error)}</div>
        <div className="row gap-sm">
          {!chunk && <button type="button" className="btn btn-secondary btn-md" onClick={() => this.setState({ error: null })}>Qayta urinish</button>}
          <button type="button" className="btn btn-primary btn-md" onClick={() => window.location.reload()}>Sahifani yangilash</button>
        </div>
      </div>
    );
  }
}
