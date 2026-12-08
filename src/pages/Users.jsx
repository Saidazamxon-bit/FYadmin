import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { downloadCsv, formatCompact, formatDate, formatMoney, formatNumber } from '../lib/format';
import {
  AsyncView, Badge, Button, Card, EmptyState, IdTag, PageHeader, Pagination, RefreshButton, SearchInput, Select, StatCard, StatGrid, Tabs, UpdatedAt,
} from '../components/ui';

const FILTERS = [
  ['all', 'Hammasi'],
  ['active', 'Faol'],
  ['blocked', 'Bloklangan'],
  ['paid', 'Pullik tarif'],
  ['bots', 'Boti bor'],
  ['rich', 'Balansi bor'],
];
const SORTS = [
  ['new', 'Avval yangilari'],
  ['old', 'Avval eskilari'],
  ['balance', 'Balans bo‘yicha'],
  ['bots', 'Botlar soni bo‘yicha'],
];

export default function Users() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const filter = params.get('filter') || 'all';
  const sort = params.get('sort') || 'new';
  const page = Number(params.get('page') || 1);
  const dq = useDebounced(q.trim());

  const set = (patch) => {
    const next = Object.fromEntries(params.entries());
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v == null || (k === 'page' && v === 1) || (k === 'filter' && v === 'all') || (k === 'sort' && v === 'new')) delete next[k];
      else next[k] = String(v);
    });
    setParams(next, { replace: true });
  };
  // Ctrl+K dan ?q= bilan kelganda
  useEffect(() => { const u = params.get('q') || ''; if (u !== dq) setQ(u); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [params.get('q')]);
  useEffect(() => { if ((params.get('q') || '') !== dq) set({ q: dq, page: 1 }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dq]);

  const qs = new URLSearchParams({ q: dq, filter, sort, page: String(page), per: '50' }).toString();
  const state = useAsync(() => api.get(`/admin/x_users.php?${qs}`), [qs]);

  // Aniq Telegram ID bitta natija bersa — to'g'ridan-to'g'ri profilga
  const onEnter = (e) => {
    const u = state.data?.users;
    if (e.key === 'Enter' && u?.length === 1) navigate(`/foydalanuvchilar/${u[0].user_id}`);
  };

  const exportCsv = () => downloadCsv('foydalanuvchilar.csv', state.data?.users || [], [
    ['user_id', 'Telegram ID'], ['ism', 'Ism'], ['login', 'Login'], ['tg_username', 'Username'], ['email', 'Email'], ['pul', 'Balans'], ['tarif', 'Tarif'], ['bots', 'Botlar'], [(u) => (u.blocked ? 'bloklangan' : 'faol'), 'Holat'],
  ]);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Foydalanuvchilar"
        subtitle="Qidiring, filtrlang va foydalanuvchini bosib — balans, tarif, botlar, to‘lovlar va barcha amallar."
        actions={<><UpdatedAt ts={state.updatedAt} /><RefreshButton state={state} /></>}
      />
      <AsyncView state={state} rows={6}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="users" label="Jami" value={formatNumber(d.summary.total)} />
              <StatCard icon="crown" label="Pullik tarifda" tone="success" value={formatNumber(d.summary.paid)} />
              <StatCard icon="ban" label="Bloklangan" tone={d.summary.blocked ? 'danger' : undefined} value={formatNumber(d.summary.blocked)} />
              <StatCard icon="wallet" label="Umumiy balans" value={formatCompact(d.summary.balance)} title={formatMoney(d.summary.balance)} hint="Foydalanuvchilar hisobida" />
            </StatGrid>
            <Card padded={false}>
              <div className="card-pad stack-sm">
                <Tabs value={filter} onChange={(v) => set({ filter: v, page: 1 })} items={FILTERS} />
                <div className="toolbar" onKeyDown={onEnter}>
                  <SearchInput value={q} onChange={setQ} placeholder="Telegram ID, login, ism, email yoki @username…" className="grow" />
                  <Select value={sort} onChange={(e) => set({ sort: e.target.value, page: 1 })} className="w-select">
                    {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </Select>
                  <Button variant="secondary" size="sm" icon="download" onClick={exportCsv} disabled={!d.users.length}>CSV</Button>
                </div>
              </div>
              {d.users.length === 0 ? (
                <EmptyState icon="users" title="Foydalanuvchi topilmadi" body={dq ? 'Qidiruv so‘zini o‘zgartirib ko‘ring.' : undefined} />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Foydalanuvchi</th><th>Telegram ID</th><th className="ta-r">Balans</th><th>Tarif</th><th className="ta-r">Botlar</th><th>Holat</th><th>Ro‘yxatdan</th></tr></thead>
                    <tbody>
                      {d.users.map((u) => (
                        <tr key={u.user_id} className="tr-click" onClick={() => navigate(`/foydalanuvchilar/${u.user_id}`)}>
                          <td>
                            <div className="strong">{u.ism || u.login || '—'}</div>
                            <div className="muted small">{[u.login && `@${u.login}`, u.tg_username && `tg: @${String(u.tg_username).replace(/^@/, '')}`].filter(Boolean).join(' · ')}</div>
                          </td>
                          <td onClick={(e) => e.stopPropagation()}><IdTag id={u.user_id} /></td>
                          <td className="ta-r nowrap">{formatMoney(u.pul)}</td>
                          <td>{u.tarif && u.tarif !== 'oddiy' ? <Badge tone="accent">{u.tarif}</Badge> : <span className="muted">oddiy</span>}</td>
                          <td className="ta-r">{u.bots ? <Link className="link" to={`/botlar?q=${u.user_id}`} onClick={(e) => e.stopPropagation()}>{u.bots}</Link> : <span className="muted">0</span>}</td>
                          <td>{u.blocked ? <Badge tone="danger">Bloklangan</Badge> : <Badge tone="success">Faol</Badge>}</td>
                          <td className="muted small nowrap">{formatDate(u.created_at || u.reg_sana || u.sana)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="card-pad-x">
                <Pagination page={d.page} pages={d.pages} onPage={(p) => set({ page: p })} total={d.total} from={(d.page - 1) * d.per + 1} to={Math.min(d.page * d.per, d.total)} />
              </div>
            </Card>
          </>
        )}
      </AsyncView>
    </div>
  );
}
