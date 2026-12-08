import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { downloadCsv, formatDate, formatMoney, formatNumber } from '../lib/format';
import { BOT_HOLAT } from '../lib/admin';
import {
  AsyncView, Badge, Card, EmptyState, IdTag, PageHeader, Pagination, RefreshButton, SearchInput, Select, StatCard, StatGrid, Tabs, UpdatedAt, Button,
} from '../components/ui';

const HOLAT_TABS = [
  ['all', 'Hammasi', 'total'],
  ['active', 'Faol', 'active'],
  ['expiring', '1–3 kun qoldi', 'expiring'],
  ['expired', 'Muddati tugagan', 'expired'],
  ['paused', 'To‘xtatilgan', 'paused'],
  ['no_token', 'Tokensiz', 'no_token'],
];

const SORTS = [
  ['new', 'Avval yangilari'],
  ['old', 'Avval eskilari'],
  ['kun', 'Kam kun qolgan'],
  ['kun_desc', 'Ko‘p kun qolgan'],
  ['users', 'Ko‘p obunachili'],
];

export function BotHolat({ bot }) {
  const key = bot.holat === 'active' && bot.kun <= 3 ? 'expiring' : bot.holat;
  const [label, tone] = BOT_HOLAT[key] || [bot.holat, 'neutral'];
  return <Badge tone={tone}>{label}</Badge>;
}

export default function Bots() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const holat = params.get('holat') || 'all';
  const turi = params.get('turi') || '';
  const sort = params.get('sort') || 'new';
  const page = Number(params.get('page') || 1);
  const dq = useDebounced(q.trim());

  const set = (patch) => {
    const next = Object.fromEntries(params.entries());
    Object.entries(patch).forEach(([k, v]) => { if (v === '' || v == null || (k === 'page' && v === 1) || (k === 'holat' && v === 'all') || (k === 'sort' && v === 'new')) delete next[k]; else next[k] = String(v); });
    setParams(next, { replace: true });
  };
  useEffect(() => { if ((params.get('q') || '') !== dq) set({ q: dq, page: 1 }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dq]);

  const qs = new URLSearchParams({ q: dq, holat, turi, sort, page: String(page), per: '50' }).toString();
  const state = useAsync(() => api.get(`/admin/x_bots.php?${qs}`), [qs]);

  const exportCsv = () => downloadCsv('botlar.csv', state.data?.bots || [], [
    ['useri', 'Bot'], ['turi', 'Turi'], ['user_id', 'Egasi ID'], ['owner_login', 'Egasi login'], ['kun', 'Qolgan kun'], ['narxi', 'Kunlik narx'], ['holat', 'Holat'], ['users', 'Obunachilar'], ['vaqti', 'Yaratilgan'],
  ]);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Botlar"
        subtitle="Barcha botlar: muddat, holat, egasi. Botni bosib — to‘liq boshqaruv."
        actions={<><UpdatedAt ts={state.updatedAt} /><RefreshButton state={state} /></>}
      />

      <AsyncView state={state}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="bot" label="Jami botlar" value={formatNumber(d.summary.total)} />
              <StatCard icon="zap" label="Faol" tone="success" value={formatNumber(d.summary.active)} />
              <StatCard icon="clock" label="1–3 kun qoldi" tone={d.summary.expiring ? 'warn' : undefined} value={formatNumber(d.summary.expiring)} hint="Egalarini ogohlantiring" />
              <StatCard icon="alert" label="Muddati tugagan" tone={d.summary.expired ? 'danger' : undefined} value={formatNumber(d.summary.expired)} />
            </StatGrid>

            <Card padded={false}>
              <div className="card-pad stack-sm">
                <Tabs value={holat} onChange={(v) => set({ holat: v, page: 1 })} items={HOLAT_TABS.map(([k, l, s]) => [k, l, d.summary[s], 'muted'])} />
                <div className="toolbar">
                  <SearchInput value={q} onChange={setQ} placeholder="@username, egasi ID yoki login…" className="grow" />
                  <Select value={turi} onChange={(e) => set({ turi: e.target.value, page: 1 })} className="w-select">
                    <option value="">Barcha turlar</option>
                    {d.types.map((t) => <option key={t.turi} value={t.turi}>{t.turi} ({t.n})</option>)}
                  </Select>
                  <Select value={sort} onChange={(e) => set({ sort: e.target.value, page: 1 })} className="w-select">
                    {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </Select>
                  <Button variant="secondary" size="sm" icon="download" onClick={exportCsv} disabled={!d.bots.length}>CSV</Button>
                </div>
              </div>
              {d.bots.length === 0 ? (
                <EmptyState icon="bot" title="Bot topilmadi" body={dq ? 'Qidiruvni o‘zgartirib ko‘ring.' : undefined} />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr><th>Bot</th><th>Turi</th><th>Egasi</th><th className="ta-r">Qolgan</th><th className="ta-r">Narx/kun</th><th className="ta-r">Obunachi</th><th>Holat</th><th>Yaratilgan</th></tr>
                    </thead>
                    <tbody>
                      {d.bots.map((b) => (
                        <tr key={b.id} className="tr-click" onClick={() => navigate(`/botlar/${encodeURIComponent(b.useri)}`)}>
                          <td><span className="strong">@{b.useri}</span></td>
                          <td><span className="chip">{b.turi || '—'}</span></td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <Link className="link" to={`/foydalanuvchilar/${b.user_id}`}>{b.owner_ism || b.owner_login || b.user_id}</Link>
                            <div className="muted small"><IdTag id={b.user_id} /></div>
                          </td>
                          <td className="ta-r nowrap">{formatNumber(b.kun)} kun</td>
                          <td className="ta-r nowrap">{formatMoney(b.narxi)}</td>
                          <td className="ta-r">{formatNumber(b.users)}</td>
                          <td><BotHolat bot={b} /></td>
                          <td className="nowrap muted small">{formatDate(b.vaqti)}</td>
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
