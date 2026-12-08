import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { downloadCsv, formatDate, timeAgo } from '../lib/format';
import { auditDetails, auditLabel } from '../lib/admin';
import { AsyncView, Badge, Button, Card, EmptyState, PageHeader, Pagination, RefreshButton, SearchInput, Tabs, UpdatedAt } from '../components/ui';

const TYPES = [['', 'Hammasi'], ['user', 'Foydalanuvchilar'], ['bot', 'Botlar'], ['system', 'Tizim']];
const TONE = { user: 'info', bot: 'accent', system: 'neutral' };

function Target({ a }) {
  if (a.target_type === 'user') return <Link className="link" to={`/foydalanuvchilar/${a.target_id}`}>{a.target_id}</Link>;
  if (a.target_type === 'bot') return <Link className="link" to={`/botlar/${encodeURIComponent(a.target_id)}`}>@{a.target_id}</Link>;
  return <span>{a.target_id}</span>;
}

export default function Audit() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q.trim());
  const state = useAsync(() => api.get(`/admin/x_system.php?view=audit&q=${encodeURIComponent(dq)}&type=${type}&page=${page}`), [dq, type, page]);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Admin jurnali"
        subtitle="Panel orqali bajarilgan har bir amal: kim, qachon, nimani o‘zgartirdi"
        actions={<><UpdatedAt ts={state.updatedAt} /><RefreshButton state={state} /></>}
      />
      <Card padded={false}>
        <div className="card-pad stack-sm">
          <Tabs value={type} onChange={(v) => { setType(v); setPage(1); }} items={TYPES} />
          <div className="toolbar">
            <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="ID, bot nomi yoki amal bo‘yicha…" className="grow" />
            <Button variant="secondary" size="sm" icon="download" disabled={!state.data?.items?.length} onClick={() => downloadCsv('admin-jurnal.csv', state.data.items, [
              ['created_at', 'Sana'], ['admin_id', 'Admin'], [(a) => auditLabel(a.action), 'Amal'], ['target_type', 'Turi'], ['target_id', 'Obyekt'], [(a) => auditDetails(a.details), 'Tafsilotlar'], ['ip', 'IP'],
            ])}>CSV</Button>
          </div>
        </div>
        <AsyncView state={state} rows={8}>
          {(d) => (d.items.length === 0 ? <EmptyState icon="clock" title="Yozuvlar yo‘q" body="Panel orqali amal bajarilganda bu yerda paydo bo‘ladi." /> : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Vaqt</th><th>Amal</th><th>Obyekt</th><th>Tafsilotlar</th><th>Admin</th></tr></thead>
                  <tbody>
                    {d.items.map((a) => (
                      <tr key={a.id}>
                        <td className="nowrap small" title={formatDate(a.created_at)}>{timeAgo(a.created_at)}</td>
                        <td><Badge tone={TONE[a.target_type] || 'neutral'}>{auditLabel(a.action)}</Badge></td>
                        <td className="nowrap"><Target a={a} /></td>
                        <td className="muted small clamp-cell" title={auditDetails(a.details)}>{auditDetails(a.details) || '—'}</td>
                        <td className="muted small nowrap">{a.admin_id}{a.ip && <div>{a.ip}</div>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card-pad-x"><Pagination page={d.page} pages={d.pages} onPage={setPage} total={d.total} from={(d.page - 1) * 50 + 1} to={Math.min(d.page * 50, d.total)} /></div>
            </>
          ))}
        </AsyncView>
      </Card>
    </div>
  );
}
