// To'liq boshqaruv (x_*.php) endpointlari uchun umumiy yorliqlar va yordamchilar.
import { useCallback, useState } from 'react';
import { api } from './api';
import { errMsg } from './format';
import { useToast } from '../components/ui';

export const BOT_HOLAT = {
  active: ['Faol', 'success'],
  expiring: ['Tugayapti', 'warning'],
  expired: ['Muddati tugagan', 'danger'],
  paused: ['To‘xtatilgan', 'warning'],
  no_token: ['Tokensiz', 'neutral'],
};

export const PAY_STATUS = {
  paid: ['To‘langan', 'success'],
  pending: ['Kutilmoqda', 'warning'],
  failed: ['Bekor / xato', 'danger'],
};

export const PAY_SOURCE = { humo: 'Humo', karta: 'Karta avto-to‘lov', stars: 'Telegram Stars', chek: 'Chek (karta)' };

export const AUDIT_LABELS = {
  'user.balance': 'Balans o‘zgartirildi',
  'user.plan': 'Tarif berildi',
  'user.block': 'Bloklandi',
  'user.unblock': 'Blokdan chiqarildi',
  'user.edit': 'Ma’lumotlari tahrirlandi',
  'user.message': 'Xabar yuborildi',
  'user.password_reset': 'Parol tiklandi',
  'user.delete': 'O‘chirildi',
  'bot.days': 'Muddat o‘zgartirildi',
  'bot.price': 'Narx o‘zgartirildi',
  'bot.pause': 'To‘xtatildi',
  'bot.resume': 'Qayta ishga tushirildi',
  'bot.webhook_fix': 'Webhook tiklandi',
  'bot.transfer': 'Egasi o‘zgartirildi',
  'bot.message_owner': 'Egasiga xabar',
  'bot.panel_open': 'Bot paneli ochildi',
  'bot.delete': 'O‘chirildi',
  'payment.approve': 'To‘lov tasdiqlandi',
  'payment.reject': 'To‘lov rad etildi',
  'system.log_clear': 'Jurnal tozalandi',
  'system.main_webhook_fix': 'Asosiy bot webhooki tiklandi',
};

export const auditLabel = (a) => AUDIT_LABELS[a] || a;

export function auditDetails(raw) {
  if (!raw) return '';
  let d = raw;
  if (typeof raw === 'string') {
    try { d = JSON.parse(raw); } catch { return raw; }
  }
  if (!d || typeof d !== 'object') return String(d);
  return Object.entries(d)
    .filter(([, v]) => v !== '' && v !== null && v !== undefined)
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
    .join(' · ');
}

export const userName = (u) => (u ? (u.ism || u.login || u.user_id || '—') : '—');

/** POST amal: toast + xato boshqaruvi. Muvaffaqiyatda javobni qaytaradi, xatoda null. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(null);
  const run = useCallback(async (key, path, body, { success, silent } = {}) => {
    setBusy(key);
    try {
      const res = await api.post(path, body);
      if (!silent) toast.success(success || res?.message || 'Bajarildi.');
      return res || {};
    } catch (e) {
      toast.error(errMsg(e));
      return null;
    } finally {
      setBusy(null);
    }
  }, [toast]);
  return [run, busy];
}
