import { Link } from 'react-router-dom';
import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { formatCompact, formatMoney, formatNumber } from '../lib/format';
import { BarChart, BarList } from '../components/Chart';
import { AsyncView, Card, PageHeader, RefreshButton, StatCard, StatGrid, Tabs, UpdatedAt } from '../components/ui';

const DAYS = [[7, '7 kun'], [30, '30 kun'], [90, '90 kun'], [180, '180 kun']];
const sum = (s) => (s || []).reduce((a, x) => a + (Number(x.value) || 0), 0);
// Joriy davrning ikkinchi yarmi birinchi yarmiga nisbatan o'sishi
function trend(series) {
  if (!series?.length) return null;
  const h = Math.floor(series.length / 2);
  const a = sum(series.slice(0, h));
  const b = sum(series.slice(h));
  if (!a) return b ? '↑ yangi' : null;
  const pct = Math.round(((b - a) / a) * 100);
  return `${pct >= 0 ? '↑' : '↓'} ${Math.abs(pct)}% (davr yarmiga nisbatan)`;
}

export default function Stats() {
  const [days, setDays] = useState(30);
  const state = useAsync(() => api.get(`/admin/x_system.php?view=stats&days=${days}`), [days]);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Statistika"
        subtitle="Daromad, o‘sish va eng faol foydalanuvchilar/botlar"
        actions={<><Tabs value={days} onChange={setDays} items={DAYS} /><UpdatedAt ts={state.updatedAt} /><RefreshButton state={state} /></>}
      />
      <AsyncView state={state} rows={8}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="trend" tone="success" label={`Daromad (${d.days} kun)`} value={formatCompact(sum(d.revenue))} title={formatMoney(sum(d.revenue))} hint={trend(d.revenue)} to="/tolovlar" />
              <StatCard icon="bot" label="Yangi botlar" value={formatNumber(sum(d.newBots))} hint={trend(d.newBots)} to="/botlar" />
              <StatCard icon="users" label="Yangi foydalanuvchilar" value={d.newUsers ? formatNumber(sum(d.newUsers)) : '—'} hint={d.newUsers ? trend(d.newUsers) : 'Bazada ro‘yxatdan o‘tish sanasi yo‘q'} to="/foydalanuvchilar" />
              <StatCard icon="wallet" label="O‘rtacha kunlik daromad" value={formatCompact(sum(d.revenue) / d.days)} hint="so‘m" />
            </StatGrid>

            <Card title="Kunlik daromad"><BarChart series={d.revenue} format={formatMoney} tone="success" /></Card>
            <div className="grid-2">
              <Card title="Yangi botlar"><BarChart series={d.newBots} height={120} /></Card>
              <Card title="Yangi foydalanuvchilar">
                {d.newUsers ? <BarChart series={d.newUsers} height={120} /> : <p className="muted small">kabinet jadvalida ro‘yxatdan o‘tish sanasi ustuni topilmadi.</p>}
              </Card>
            </div>
            <div className="grid-2">
              <Card title="Bot turlari"><BarList items={d.types.map((t) => ({ label: t.k, value: t.n }))} /></Card>
              <Card title="Tariflar bo‘yicha foydalanuvchilar"><BarList items={d.plans.map((t) => ({ label: t.k, value: t.n }))} /></Card>
            </div>
            <div className="grid-2">
              <Card title="Eng ko‘p botli foydalanuvchilar">
                <BarList items={d.topOwners.map((u) => ({ key: u.user_id, label: <Link className="link" to={`/foydalanuvchilar/${u.user_id}`}>{u.ism || u.login || u.user_id}</Link>, value: u.n }))} />
              </Card>
              <Card title="Eng katta balanslar">
                <BarList format={formatMoney} items={d.topBalance.map((u) => ({ key: u.user_id, label: <Link className="link" to={`/foydalanuvchilar/${u.user_id}`}>{u.ism || u.login || u.user_id}</Link>, value: Number(u.pul) }))} />
              </Card>
            </div>
            <Card title="Eng ko‘p obunachili botlar">
              <BarList items={d.topBots.map((b) => ({ key: b.bot_user, label: <Link className="link" to={`/botlar/${encodeURIComponent(b.bot_user)}`}>@{b.bot_user}</Link>, value: b.n }))} empty="bot_users jadvali bo‘sh yoki mavjud emas" />
            </Card>
          </>
        )}
      </AsyncView>
    </div>
  );
}
