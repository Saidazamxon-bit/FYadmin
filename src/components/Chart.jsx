import { useState } from 'react';
import { formatCompact, formatNumber } from '../lib/format';

const pad = (n) => String(n).padStart(2, '0');
const shortDate = (d) => {
  const [, m, day] = String(d).split('-');
  return `${pad(+day)}.${pad(+m)}`;
};

/**
 * Kunlik ustunli grafik (SVG). series: [{ date: 'YYYY-MM-DD', value }]
 * Kursor ostidagi kun qiymati tepada ko'rsatiladi.
 */
export function BarChart({ series = [], height = 160, format = formatNumber, tone = 'accent', empty = 'Bu davrda ma’lumot yo‘q' }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(0, ...series.map((s) => Number(s.value) || 0));
  const total = series.reduce((a, s) => a + (Number(s.value) || 0), 0);
  const w = 100 / Math.max(1, series.length);
  const cur = hover != null ? series[hover] : null;
  const labelEvery = Math.ceil(series.length / 8);

  return (
    <div className="chart">
      <div className="chart-head">
        {cur ? (
          <span><b>{format(cur.value)}</b> <span className="muted small">· {shortDate(cur.date)}</span></span>
        ) : (
          <span><b>{format(total)}</b> <span className="muted small">· jami {series.length} kun</span></span>
        )}
        <span className="muted small">maks: {formatCompact(max)}</span>
      </div>
      {max === 0 ? (
        <div className="chart-empty muted small" style={{ height }}>{empty}</div>
      ) : (
        <svg className={`chart-svg chart-${tone}`} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" style={{ height }} onMouseLeave={() => setHover(null)} role="img" aria-label="Kunlik grafik">
          {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2="100" y1={height * g} y2={height * g} className="chart-grid" />)}
          {series.map((s, i) => {
            const h = max ? ((Number(s.value) || 0) / max) * (height - 4) : 0;
            return (
              <g key={s.date} onMouseEnter={() => setHover(i)}>
                <rect x={i * w} y={0} width={w} height={height} fill="transparent" />
                <rect x={i * w + w * 0.15} y={height - h} width={w * 0.7} height={Math.max(h, s.value > 0 ? 1.5 : 0)} rx={0.6} className={`chart-bar ${hover === i ? 'is-hover' : ''}`} />
              </g>
            );
          })}
        </svg>
      )}
      <div className="chart-axis">
        {series.map((s, i) => <span key={s.date} style={{ width: `${w}%` }}>{i % labelEvery === 0 ? shortDate(s.date) : ''}</span>)}
      </div>
    </div>
  );
}

/** Gorizontal ulushlar ro'yxati: items [{ label, value, hint? }] */
export function BarList({ items = [], format = formatNumber, empty = 'Ma’lumot yo‘q' }) {
  const max = Math.max(1, ...items.map((i) => Number(i.value) || 0));
  if (!items.length) return <div className="muted small card-pad">{empty}</div>;
  return (
    <ul className="barlist">
      {items.map((it) => (
        <li key={it.key ?? it.label}>
          <div className="barlist-fill" style={{ width: `${((Number(it.value) || 0) / max) * 100}%` }} />
          <span className="barlist-label">{it.label}{it.hint && <span className="muted small"> · {it.hint}</span>}</span>
          <span className="barlist-value">{format(it.value)}</span>
        </li>
      ))}
    </ul>
  );
}
