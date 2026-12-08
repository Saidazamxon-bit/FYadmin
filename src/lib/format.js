const nf = new Intl.NumberFormat('ru-RU');

export function formatMoney(value) {
  const n = Number(value) || 0;
  return `${nf.format(n).replace(/ /g, ' ')} so‘m`;
}

export function formatNumber(value) {
  return nf.format(Number(value) || 0).replace(/ /g, ' ');
}

/** Qisqa son: 12 500 -> 12,5K */
export function formatCompact(value) {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, '')} mlrd`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')} mln`;
  if (abs >= 1e4) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')} ming`;
  return formatNumber(n);
}

/** Har xil sana formatlarini Date ga aylantiradi (unix, ISO, "dd.mm.yyyy HH:ii") */
export function parseDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const s = String(value).trim();
  if (/^\d{9,10}$/.test(s)) return new Date(Number(s) * 1000);
  if (/^\d{12,13}$/.test(s)) return new Date(Number(s));
  const m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  const d = new Date(s.includes('T') || s.includes('Z') ? s : s.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d;
}

const pad = (n) => String(n).padStart(2, '0');

export function formatDate(value) {
  if (!value) return '—';
  const d = parseDate(value);
  if (!d) return String(value);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "5 daqiqa oldin" */
export function timeAgo(value) {
  const d = value instanceof Date ? value : parseDate(value);
  if (!d) return value ? String(value) : '—';
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 0) return formatDate(d.getTime() / 1000 | 0);
  if (sec < 45) return 'hozirgina';
  if (sec < 3600) return `${Math.round(sec / 60)} daqiqa oldin`;
  if (sec < 86400) return `${Math.round(sec / 3600)} soat oldin`;
  if (sec < 86400 * 7) return `${Math.round(sec / 86400)} kun oldin`;
  return formatDate(Math.round(d.getTime() / 1000));
}

export function errMsg(e, fallback = 'Xatolik yuz berdi.') {
  return e instanceof Error && e.message ? e.message : fallback;
}

/** Massivni CSV fayl qilib yuklab beradi. columns: [[key|fn, sarlavha], ...] */
export function downloadCsv(filename, rows, columns) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = columns.map(([, label]) => esc(label)).join(',');
  const body = rows.map((r) => columns.map(([k]) => esc(typeof k === 'function' ? k(r) : r[k])).join(',')).join('\r\n');
  const blob = new Blob([`﻿${head}\r\n${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(String(text));
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = String(text);
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

/** Qidiruv uchun: kichik harf, apostroflar bir xil */
export function norm(s) {
  return String(s ?? '').toLowerCase().replace(/[‘’ʻʼ`']/g, "'");
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
