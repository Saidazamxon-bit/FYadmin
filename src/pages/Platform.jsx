import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { formatMoney, formatNumber, errMsg } from '../lib/format';
import { AsyncView, Button, Card, Input, PageHeader, StatCard, StatGrid, Textarea, useConfirm, useToast, Alert } from '../components/ui';

const LIMIT_FIELDS = [
  ['max_bots', 'Botlar'],
  ['max_bot_users', 'Bot foydalanuvchilari'],
  ['monthly_messages', 'Xabar / oy'],
  ['max_members', 'Jamoa'],
  ['max_api_keys', 'API kalitlar'],
];

export default function Platform() {
  const stats = useAsync(() => api.get('/admin/platform.php'), []);
  return (
    <>
      <PageHeader title="Platforma" subtitle="Umumiy ko‘rsatkichlar, e’lon yuborish va tarif limitlari" />
      <div className="stack-lg">
        <AsyncView state={stats} rows={2}>
          {(st) => (
            <StatGrid>
              <StatCard label="Foydalanuvchilar" value={formatNumber(st.users)} />
              <StatCard label="Bloklanganlar" value={formatNumber(st.blocked)} tone="danger" />
              <StatCard label="Botlar" value={formatNumber(st.bots)} />
              <StatCard label="Pullik tarif" value={formatNumber(st.paidPlans)} tone="info" />
              <StatCard label="Daromad (30 kun)" value={formatMoney(st.revenue30d)} tone="success" />
              <StatCard label="Humo (30 kun)" value={formatMoney(st.humoPaid30d)} />
              <StatCard label="Navbat" value={formatNumber(st.queuePending)} tone="warn" />
              <StatCard label="Xatolar (24 soat)" value={formatNumber(st.errors24h)} tone="danger" />
            </StatGrid>
          )}
        </AsyncView>
        <Announce />
        <Limits />
      </div>
    </>
  );
}

function Announce() {
  const toast = useToast();
  const confirm = useConfirm();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    const ok = await confirm({ title: 'E’lon yuborish', message: 'E’lon barcha foydalanuvchilarga yuboriladi. Davom etasizmi?', confirmText: 'Yuborish', danger: false });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await api.post('/admin/announce.php', { matn: text });
      toast.success(r?.message || 'E’lon yuborildi.');
      setText('');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="E’lon yuborish">
      <form className="stack" onSubmit={send}>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={4} placeholder="Barcha foydalanuvchilarga yuboriladigan matn…" aria-label="E’lon matni" />
        <div className="row-between">
          <span className="muted small">{text.length} / 2000</span>
          <Button type="submit" icon="send" loading={busy} disabled={!text.trim()}>Hammaga yuborish</Button>
        </div>
      </form>
    </Card>
  );
}

function Limits() {
  const toast = useToast();
  const state = useAsync(() => api.get('/admin/limits.php'), []);
  const [rows, setRows] = useState(null);
  const [busyKey, setBusyKey] = useState('');

  useEffect(() => { if (state.data?.limits) setRows(state.data.limits); }, [state.data]);

  const setField = (kalit, f, v) => setRows((rs) => rs.map((l) => (l.kalit === kalit ? { ...l, [f]: v } : l)));

  async function save(l) {
    setBusyKey(l.kalit);
    try {
      await api.post('/admin/limits.php', l);
      toast.success(`“${l.kalit}” limiti saqlandi.`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyKey('');
    }
  }

  if (state.error && !rows) return null;
  return (
    <Card title="Tarif limitlari" padded={false}>
      <div className="card-pad-x"><Alert tone="info">0 — cheksiz degani.</Alert></div>
      {!rows ? null : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Tarif</th>{LIMIT_FIELDS.map(([, label]) => <th key={label}>{label}</th>)}<th /></tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.kalit}>
                  <td className="strong">{l.kalit}</td>
                  {LIMIT_FIELDS.map(([f, label]) => (
                    <td key={f}>
                      <Input className="input-sm" type="number" min="0" value={l[f]} onChange={(e) => setField(l.kalit, f, e.target.value)} aria-label={`${l.kalit}: ${label}`} />
                    </td>
                  ))}
                  <td><Button size="sm" onClick={() => save(l)} loading={busyKey === l.kalit}>Saqlash</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
