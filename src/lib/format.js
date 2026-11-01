const nf = new Intl.NumberFormat('ru-RU');

export function formatMoney(value) {
  const n = Number(value) || 0;
  return `${nf.format(n).replace(/\u00a0/g, ' ')} so‘m`;
}

export function formatNumber(value) {
  return nf.format(Number(value) || 0).replace(/\u00a0/g, ' ');
}

export function formatDate(value) {
  if (!value) return '—';
  const s = String(value);
  if (/^\d{9,}$/.test(s)) return new Date(Number(s) * 1000).toLocaleString('uz-UZ');
  return s.replace('T', ' ').slice(0, 19);
}

export function errMsg(e, fallback = 'Xatolik yuz berdi.') {
  return e instanceof Error && e.message ? e.message : fallback;
}
