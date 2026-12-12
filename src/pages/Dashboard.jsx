import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useInterval } from '../lib/hooks';
import { formatCompact, formatMoney, formatNumber } from '../lib/format';
import { useBadges } from '../context/BadgesContext';
import Icon from '../components/Icon';
import { AsyncView, Badge, Card, EmptyState, IdTag, PageHeader, RefreshButton, StatCard, StatGrid, Tabs, Alert, UpdatedAt } from '../components/ui';

const BOARDS = [
  ['balance', 'Balans'],
  ['referral', 'Referal'],
  ['bots', 'Botlar'],
];

const QUICK = [
  { to: '/botlar?holat=expiring', icon: 'bot', label: 'Tugayotgan botlar', hint: 'Muddatni uzaytirish' },
  { to: '/tolovlar?status=pending', icon: 'wallet', label: 'Kutilayotgan to‘lovlar', hint: 'Tasdiqlash / rad etish' },
  { to: '/tizim', icon: 'shield', label: 'Tizim holati', hint: 'Xatolar va tekshiruv' },
  { to: '/platforma', icon: 'megaphone', label: 'E’lon yuborish', hint: 'Barcha foydalanuvchilarga' },
  { to: '/promokodlar', icon: 'ticket', label: 'Promokod yaratish', hint: 'Mukofotli kod' },
  { to: '/shablonlar', icon: 'refresh', label: 'Shablonlarni tarqatish', hint: 'Botlarni yangilash' },
  { to: '/kartalar', icon: 'card', label: 'Karta to‘lovlari', hint: 'Qo‘lda tekshiruv' },
  { to: '/ai', icon: 'sparkles', label: 'AI provayderlar', hint: 'Kalitlar va model' },
  { to: '/rozilik', icon: 'file', label: 'Rozilik qaydlari', hint: 'CSV eksport' },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Xayrli tun';
  if (h < 11) return 'Xayrli tong';
  if (h < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}

export default function Dashboard() {
  const state = useAsync(() => api.get('/admin/dashboard.php'), []);
  const platform = useAsync(() => api.get('/admin/platform.php').catch(() => null), []);
  // Yangi boshqaruv endpointlari hostingga yuklanmagan bo'lsa — jim o'tkazib yuboriladi
  const bots = useAsync(() => api.get('/admin/x_bots.php?per=10').catch(() => null), []);
  const pays = useAsync(() => api.get('/admin/x_payments.php?status=pending&days=30&per=10').catch(() => null), []);
  const { unread } = useBadges();
  const [tab, setTab] = useState('balance');

  useInterval(() => { state.reload(); platform.reload(); bots.reload(); pays.reload(); }, 60000);

  const p = platform.data;

  return (
    <>
      <PageHeader
        title={`${greeting()}!`}
        subtitle="Platformaning bugungi holati bir qarashda"
        actions={<><UpdatedAt ts={state.updatedAt} /><RefreshButton state={{ ...state, reload: () => { state.reload(); platform.reload(); } }} /></>}
      />
      <AsyncView state={state}>
        {({ stats = {}, recentUsers, auditLog, leaderboards }) => {
          const users = Array.isArray(recentUsers) ? recentUsers : [];
          const logs = Array.isArray(auditLog) ? auditLog : [];
          const board = Array.isArray(leaderboards?.[tab]) ? leaderboards[tab] : [];
          const pendingN = Number(stats.pendingRequests) || 0;
          const tasks = [
            Number(pays.data?.summary?.pending_count) > 0 && { to: '/tolovlar?status=pending', tone: 'warning', icon: 'wallet', text: `${pays.data.summary.pending_count} ta to‘lov tasdiq kutmoqda` },
            Number(bots.data?.summary?.expiring) > 0 && { to: '/botlar?holat=expiring', tone: 'warning', icon: 'clock', text: `${bots.data.summary.expiring} ta botning muddati 1–3 kunda tugaydi` },
            Number(bots.data?.summary?.paused) > 0 && { to: '/botlar?holat=paused', tone: 'neutral', icon: 'ban', text: `${bots.data.summary.paused} ta bot to‘xtatilgan` },
            pendingN > 0 && { to: '/sorovlar', tone: 'warning', icon: 'inbox', text: `${pendingN} ta so‘rov javob kutmoqda` },
            unread > 0 && { to: '/chat', tone: 'info', icon: 'chat', text: `Chatda ${unread} ta o‘qilmagan xabar` },
            Number(p?.errors24h) > 0 && { to: '/tizim?tab=logs', tone: 'danger', icon: 'alert', text: `So‘nggi 24 soatda ${p.errors24h} ta xato — jurnalni ochish` },
            Number(p?.queuePending) > 0 && { to: '/platforma', tone: 'neutral', icon: 'clock', text: `Navbatda ${p.queuePending} ta xabar` },
          ].filter(Boolean);

          return (
            <div className="stack-lg">
              {tasks.length > 0 ? (
                <div className="task-strip">
                  {tasks.map((t) => (
                    <Link key={t.text} to={t.to} className={`task task-${t.tone}`}>
                      <Icon name={t.icon} size={16} />
                      <span>{t.text}</span>
                      <Icon name="right" size={14} />
                    </Link>
                  ))}
                </div>
              ) : (
                <Alert tone="success">Hamma ishlar joyida — kutilayotgan so‘rov va o‘qilmagan xabar yo‘q.</Alert>
              )}

              {Array.isArray(p?.recentErrors) && p.recentErrors.length > 0 && (
                <Card title="So‘nggi xatolar" padded={false}>
                  <ul className="list">
                    {p.recentErrors.map((e, i) => (
                      <li key={i} className="list-row list-row-col">
                        <span className="muted small">{e.time || 'vaqt noma’lum'} · {e.file}</span>
                        <code className="small pre">{e.text}</code>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              <StatGrid>
                <StatCard icon="users" label="Foydalanuvchilar" value={formatNumber(stats.totalUsers)} to="/foydalanuvchilar"
                  hint={Number(stats.todayUsers) > 0 ? `Bugun +${formatNumber(stats.todayUsers)}` : undefined} />
                <StatCard icon="bot" label="Faol botlar" value={formatNumber(stats.activeBots)} tone="info" to="/botlar" hint={stats.botsToday > 0 ? `Bugun +${formatNumber(stats.botsToday)}` : (bots.data ? `Jami ${formatNumber(bots.data.summary.total)}` : undefined)} />
                {stats.revenueMonth !== undefined && <StatCard icon="trend" label="Tushum (bu oy)" value={formatCompact(stats.revenueMonth)} title={formatMoney(stats.revenueMonth)} tone="success" to="/tolovlar" hint={`bugun ${formatMoney(stats.revenueToday || 0)}`} />}
                <StatCard icon="wallet" label="Umumiy balans" value={formatCompact(stats.totalBalance)} title={formatMoney(stats.totalBalance)} tone="warn" hint="so‘m, foydalanuvchilar hisobida" />
                {p ? (
                  <StatCard icon="trend" label="Daromad (30 kun)" value={formatCompact(p.revenue30d)} title={formatMoney(p.revenue30d)} tone="success" hint="so‘m" to="/tolovlar" />
                ) : (
                  <StatCard icon="inbox" label="Kutilayotgan so‘rovlar" value={formatNumber(pendingN)} tone={pendingN ? 'warn' : undefined} to="/sorovlar" />
                )}
              </StatGrid>

              {p && (
                <div className="mini-stats">
                  <MiniStat label="Pullik tarif" value={formatNumber(p.paidPlans)} />
                  <MiniStat label="Bloklanganlar" value={formatNumber(p.blocked)} />
                  <MiniStat label="Botlar (jami)" value={formatNumber(p.bots)} />
                  <MiniStat label="Humo (30 kun)" value={formatMoney(p.humoPaid30d)} />
                  <MiniStat label="Navbat" value={formatNumber(p.queuePending)} />
                  <MiniStat label="Xatolar (24 soat)" value={formatNumber(p.errors24h)} danger={Number(p.errors24h) > 0} />
                </div>
              )}

              <section className="stack">
                <h2 className="section-title">Tezkor amallar</h2>
                <div className="quick-grid">
                  {QUICK.map((q) => (
                    <Link key={q.to} to={q.to} className="quick">
                      <span className="quick-icon"><Icon name={q.icon} size={19} /></span>
                      <span className="grow">
                        <span className="strong block">{q.label}</span>
                        <span className="muted small">{q.hint}</span>
                      </span>
                      <Icon name="chevronRight" size={16} className="muted" />
                    </Link>
                  ))}
                </div>
              </section>

              <div className="grid-2">
                <Card title="Foydalanuvchilar reytingi" padded={false} actions={<Tabs value={tab} onChange={setTab} items={BOARDS} />}>
                  {board.length === 0 ? (
                    <EmptyState icon="trophy" title="Ma’lumot yo‘q" />
                  ) : (
                    <ul className="list">
                      {board.map((e) => (
                        <li key={`${tab}-${e.user_id}`} className="list-row">
                          <span className={`rank rank-${e.rank}`}>{e.rank <= 3 ? ['🥇', '🥈', '🥉'][e.rank - 1] : `#${e.rank}`}</span>
                          <div className="grow">
                            <Link className="strong link-plain" to={`/foydalanuvchilar/${e.user_id}`}>{e.ism || '—'}</Link>
                            <div className="muted small"><IdTag id={e.user_id} /></div>
                          </div>
                          <span className="strong nowrap">{tab === 'balance' ? formatMoney(e.value) : `${formatNumber(e.value)} ta`}</span>
                          <Link className="btn btn-ghost btn-icon" to={`/chat/${e.user_id}`} aria-label="Chat"><Icon name="chat" size={16} /></Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Oxirgi foydalanuvchilar" padded={false} actions={<Link className="link small" to="/foydalanuvchilar">Hammasi →</Link>}>
                  {users.length === 0 ? (
                    <EmptyState icon="users" title="Ma’lumot yo‘q" />
                  ) : (
                    <div className="table-wrap">
                      <table className="table">
                        <thead><tr><th>ID</th><th>Login</th><th className="ta-r">Balans</th><th>Tarif</th></tr></thead>
                        <tbody>
                          {users.map((u) => (
                            <tr key={u.user_id}>
                              <td><IdTag id={u.user_id} /></td>
                              <td><Link className="link-plain" to={`/foydalanuvchilar/${encodeURIComponent(u.user_id)}`}>{u.login}</Link></td>
                              <td className="ta-r nowrap">{formatMoney(u.pul)}</td>
                              <td><Badge tone={u.tarif && u.tarif !== 'oddiy' ? 'accent' : 'neutral'}>{u.tarif || 'oddiy'}</Badge></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              </div>

              {logs.length > 0 && (
                <Card title="Xavfsizlik jurnali" padded={false}>
                  <ul className="list">
                    {logs.map((log, i) => (
                      <li key={i} className="list-row list-row-col">
                        <div className="row-between">
                          <Badge tone="warning">{log.event}</Badge>
                          <span className="muted small">{log.created_at}</span>
                        </div>
                        <div className="small">{log.message}</div>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          );
        }}
      </AsyncView>
    </>
  );
}

function MiniStat({ label, value, danger }) {
  return (
    <div className={`mini-stat ${danger ? 'is-danger' : ''}`}>
      <div className="muted small">{label}</div>
      <div className="strong">{value}</div>
    </div>
  );
}
