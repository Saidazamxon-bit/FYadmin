import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { formatMoney, formatNumber } from '../lib/format';
import { AsyncView, Badge, Card, EmptyState, PageHeader, StatCard, StatGrid, Tabs, Alert, Button } from '../components/ui';

const BOARDS = [
  ['balance', 'Balans bo‘yicha'],
  ['referral', 'Referal bo‘yicha'],
  ['bots', 'Botlar bo‘yicha'],
];

export default function Dashboard() {
  const state = useAsync(() => api.get('/admin/dashboard.php'), []);
  const [tab, setTab] = useState('balance');

  return (
    <>
      <PageHeader
        title="Boshqaruv paneli"
        subtitle="Platformaning umumiy ko‘rsatkichlari"
        actions={<Button variant="secondary" icon="refresh" onClick={state.reload} loading={state.loading && !!state.data}>Yangilash</Button>}
      />
      <AsyncView state={state}>
        {({ stats = {}, recentUsers, auditLog, leaderboards }) => {
          const users = Array.isArray(recentUsers) ? recentUsers : [];
          const logs = Array.isArray(auditLog) ? auditLog : [];
          const board = Array.isArray(leaderboards?.[tab]) ? leaderboards[tab] : [];
          return (
            <div className="stack-lg">
              {Number(stats.pendingRequests) > 0 && (
                <Alert tone="info">
                  <b>{stats.pendingRequests} ta</b> so‘rov javob kutmoqda. <Link className="link" to="/sorovlar">Ko‘rish →</Link>
                </Alert>
              )}

              <StatGrid>
                <StatCard label="Foydalanuvchilar" value={formatNumber(stats.totalUsers)} />
                <StatCard label="Faol botlar" value={formatNumber(stats.activeBots)} />
                <StatCard label="Bugun kirganlar" value={formatNumber(stats.todayUsers)} tone="info" />
                <StatCard label="Umumiy balans" value={formatMoney(stats.totalBalance)} tone="warn" />
              </StatGrid>

              <div className="grid-2">
                <Card title="Foydalanuvchilar reytingi" padded={false}>
                  <div className="card-pad-x"><Tabs value={tab} onChange={setTab} items={BOARDS} /></div>
                  {board.length === 0 ? (
                    <EmptyState icon="trophy" title="Ma’lumot yo‘q" />
                  ) : (
                    <ul className="list">
                      {board.map((e) => (
                        <li key={`${tab}-${e.user_id}`} className="list-row">
                          <span className="rank">#{e.rank}</span>
                          <div className="grow">
                            <div className="strong">{e.ism || '—'}</div>
                            <div className="muted small">ID: {e.user_id}</div>
                          </div>
                          <span className="strong">{tab === 'balance' ? formatMoney(e.value) : `${e.value} ta`}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card title="Oxirgi foydalanuvchilar" padded={false}>
                  {users.length === 0 ? (
                    <EmptyState icon="users" title="Ma’lumot yo‘q" />
                  ) : (
                    <div className="table-wrap">
                      <table className="table">
                        <thead><tr><th>ID</th><th>Login</th><th>Balans</th><th>Tarif</th></tr></thead>
                        <tbody>
                          {users.map((u) => (
                            <tr key={u.user_id}>
                              <td className="mono">{u.user_id}</td>
                              <td>{u.login}</td>
                              <td>{formatMoney(u.pul)}</td>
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
