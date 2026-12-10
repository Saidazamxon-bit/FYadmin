import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { downloadCsv, formatCompact, formatDate, formatMoney, formatNumber } from '../lib/format';
import { PAY_SOURCE, PAY_STATUS, useAction } from '../lib/admin';
import { BarChart } from '../components/Chart';
import FormModal from '../components/FormModal';
import {
  AsyncView, Badge, Button, Card, EmptyState, Field, IdTag, Input, PageHeader, Pagination, RefreshButton, SearchInput, Select, StatCard, StatGrid, Switch, Tabs, UpdatedAt,
} from '../components/ui';

const EP = '/admin/x_payments.php';
const DAYS = [[7, '7 kun'], [30, '30 kun'], [90, '90 kun'], [365, '1 yil']];

export function PayStatus({ p }) {
  const key = Number(p.credited) === 1 ? 'paid' : (PAY_STATUS[p.status] ? p.status : null);
  const [label, tone] = key ? PAY_STATUS[key] : [p.raw_status || p.status || '—', 'neutral'];
  return <Badge tone={tone}>{label}</Badge>;
}

export default function Payments() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const source = params.get('source') || 'all';
  const status = params.get('status') || 'all';
  const days = Number(params.get('days') || 30);
  const page = Number(params.get('page') || 1);
  const dq = useDebounced(q.trim());
  const [run, busy] = useAction();
  const [modal, setModal] = useState(null);

  const set = (patch) => {
    const next = Object.fromEntries(params.entries());
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v == null || (k === 'page' && v === 1) || (['source', 'status'].includes(k) && v === 'all') || (k === 'days' && v === 30)) delete next[k];
      else next[k] = String(v);
    });
    setParams(next, { replace: true });
  };
  useEffect(() => { if ((params.get('q') || '') !== dq) set({ q: dq, page: 1 }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [dq]);

  const qs = new URLSearchParams({ source, status, q: dq, days: String(days), page: String(page), per: '50' }).toString();
  const state = useAsync(() => api.get(`${EP}?${qs}`), [qs]);

  const decide = async () => {
    const { p, amal, summa, sabab, xabar_yubor } = modal;
    const res = await run(amal, EP, { amal, source: p.source, id: p.id, summa: summa || undefined, sabab, xabar_yubor });
    if (res) { setModal(null); state.reload(); }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="To‘lovlar"
        subtitle="Humo, Telegram Stars va chek to‘lovlari: daromad grafigi, kutilayotganlarni qo‘lda tasdiqlash yoki rad etish."
        actions={<><UpdatedAt ts={state.updatedAt} /><RefreshButton state={state} /></>}
      />
      <AsyncView state={state} rows={6}>
        {(d) => (
          <>
            <StatGrid>
              <StatCard icon="trend" label={`Daromad (${days} kun)`} tone="success" value={formatCompact(d.summary.paid_sum)} title={formatMoney(d.summary.paid_sum)} hint={`${formatNumber(d.summary.paid_count)} ta to‘lov`} />
              <StatCard icon="clock" label="Kutilmoqda" tone={d.summary.pending_count ? 'warn' : undefined} value={formatNumber(d.summary.pending_count)} hint={formatMoney(d.summary.pending_sum)} />
              <StatCard icon="alert" label="Bekor / xato" value={formatNumber(d.summary.failed_count)} />
              <StatCard icon="wallet" label="O‘rtacha to‘lov" value={formatCompact(d.summary.paid_count ? d.summary.paid_sum / d.summary.paid_count : 0)} hint="so‘m" />
            </StatGrid>

            <Card title="Kunlik daromad" actions={<Tabs value={days} onChange={(v) => set({ days: v, page: 1 })} items={DAYS} />}>
              <BarChart series={d.series} format={formatMoney} tone="success" />
              {Object.keys(d.summary.by_source).length > 0 && (
                <div className="mini-stats mt">
                  {Object.entries(d.summary.by_source).map(([k, v]) => (
                    <div key={k} className="mini-stat"><span className="muted small">{PAY_SOURCE[k] || k}</span><b>{formatMoney(v.paid_sum)}</b><span className="muted small">{v.paid_count} ta</span></div>
                  ))}
                </div>
              )}
            </Card>

            <Card padded={false}>
              <div className="card-pad stack-sm">
                <Tabs value={status} onChange={(v) => set({ status: v, page: 1 })} items={[['all', 'Hammasi'], ['pending', 'Kutilmoqda', d.summary.pending_count], ['paid', 'To‘langan'], ['failed', 'Bekor / xato']]} />
                <div className="toolbar">
                  <SearchInput value={q} onChange={(v) => setQ(v.replace(/\D/g, ''))} placeholder="Foydalanuvchi Telegram ID…" className="grow" />
                  <Select value={source} onChange={(e) => set({ source: e.target.value, page: 1 })} className="w-select">
                    <option value="all">Barcha manbalar</option>
                    {d.sources.map((s) => <option key={s} value={s}>{PAY_SOURCE[s] || s}</option>)}
                  </Select>
                  <Button variant="secondary" size="sm" icon="download" disabled={!d.items.length} onClick={() => downloadCsv(`tolovlar-${days}kun.csv`, d.items, [
                    ['created_at', 'Sana'], ['source', 'Manba'], ['ref', 'Raqam'], ['user_id', 'Foydalanuvchi'], ['user_name', 'Ism'], ['amount', 'Summa'], ['status', 'Holat'], ['paid_at', 'To‘langan'], ['note', 'Izoh'],
                  ])}>CSV</Button>
                </div>
              </div>
              {d.items.length === 0 ? <EmptyState icon="card" title="To‘lov topilmadi" body="Davr yoki filtrlarni o‘zgartirib ko‘ring." /> : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Sana</th><th>Manba</th><th>Foydalanuvchi</th><th className="ta-r">Summa</th><th>Holat</th><th>Izoh</th><th /></tr></thead>
                    <tbody>
                      {d.items.map((p) => (
                        <tr key={`${p.source}-${p.id}`}>
                          <td className="nowrap small">{formatDate(p.created_at)}{p.paid_at && <div className="muted small">to‘landi: {formatDate(p.paid_at)}</div>}</td>
                          <td><span className="chip">{PAY_SOURCE[p.source] || p.source}</span><div className="muted small mono">{p.ref}</div></td>
                          <td><Link className="link" to={`/foydalanuvchilar/${p.user_id}`}>{p.user_name || p.user_id}</Link><div className="muted small"><IdTag id={p.user_id} /></div></td>
                          <td className="ta-r nowrap"><b>{formatMoney(p.amount)}</b></td>
                          <td><PayStatus p={p} /></td>
                          <td className="muted small clamp-cell">{p.note || '—'}</td>
                          <td className="ta-r nowrap">
                            {p.source !== 'karta' && Number(p.credited) !== 1 && p.status !== 'paid' && (p.status === 'pending' || p.source !== 'chek') && (
                              <div className="row gap-xs justify-end">
                                <Button size="sm" variant={p.status === 'pending' ? 'primary' : 'secondary'} icon="check" title={p.status !== 'pending' ? 'Pul tushgan, lekin hisobga qo‘shilmagan bo‘lsa' : undefined} onClick={() => setModal({ p, amal: 'tasdiqla', summa: p.amount, xabar_yubor: true })}>Tasdiqlash</Button>
                                {p.status === 'pending' && <Button size="sm" variant="danger-soft" icon="x" onClick={() => setModal({ p, amal: 'rad', sabab: '', xabar_yubor: true })}>Rad</Button>}
                              </div>
                            )}
                          </td>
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

      <FormModal open={!!modal} onClose={() => setModal(null)} busy={!!busy} danger={modal?.amal === 'rad'}
        title={modal?.amal === 'rad' ? 'To‘lovni rad etish' : 'To‘lovni tasdiqlash'} submitText={modal?.amal === 'rad' ? 'Rad etish' : 'Tasdiqlash va balansga qo‘shish'} onSubmit={decide}>
        {modal && (
          <>
            <p className="confirm-text">
              {PAY_SOURCE[modal.p.source]} · <b>{modal.p.ref}</b> · foydalanuvchi <b>{modal.p.user_name || modal.p.user_id}</b> · {formatMoney(modal.p.amount)}
            </p>
            {modal.amal === 'tasdiqla' ? (
              <Field label="Balansga qo‘shiladigan summa" hint={modal.p.source === 'chek' ? 'Chekdagi summa bilan solishtiring' : 'Odatda buyurtma summasi'}>
                <Input type="number" min="1" value={modal.summa ?? ''} onChange={(e) => setModal({ ...modal, summa: e.target.value })} disabled={modal.p.source !== 'chek'} />
              </Field>
            ) : (
              <Field label="Sabab (foydalanuvchiga ko‘rsatiladi)"><Input value={modal.sabab || ''} onChange={(e) => setModal({ ...modal, sabab: e.target.value })} autoFocus /></Field>
            )}
            <Switch checked={modal.xabar_yubor} onChange={(v) => setModal({ ...modal, xabar_yubor: v })} label="Foydalanuvchiga xabar berish" />
          </>
        )}
      </FormModal>
    </div>
  );
}
