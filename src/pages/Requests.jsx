import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg, formatMoney } from '../lib/format';
import { AsyncView, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Tabs, Textarea, useToast } from '../components/ui';

const STATUS = {
  pending: ['Kutilmoqda', 'warning'],
  approved: ['Qabul qilindi', 'info'],
  rejected: ['Rad etildi', 'danger'],
  paid: ['To‘langan', 'accent'],
  delivered: ['Yetkazildi', 'success'],
  cancelled: ['Bekor qilindi', 'neutral'],
};

export default function Requests() {
  const state = useAsync(() => api.get('/admin/sorovlar.php'), []);
  const [tab, setTab] = useState('requests');
  const [acting, setActing] = useState(null);

  return (
    <>
      <PageHeader title="So‘rovlar" subtitle="Maxsus bot so‘rovlari va egalikni o‘tkazish" />
      <AsyncView state={state}>
        {({ requests = [], transfers = [] }) => (
          <div className="stack">
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                ['requests', 'Bot so‘rovlari', requests.filter((r) => r.status === 'pending').length || null],
                ['transfers', 'Egalik o‘tkazish', transfers.length || null],
              ]}
            />
            {tab === 'requests' ? (
              requests.length === 0 ? (
                <Card><EmptyState title="Hozircha so‘rovlar yo‘q" /></Card>
              ) : (
                <div className="stack">
                  {requests.map((r) => <RequestCard key={r.id} r={r} onAct={(mode) => setActing({ id: r.id, mode })} />)}
                </div>
              )
            ) : transfers.length === 0 ? (
              <Card><EmptyState title="Hozircha o‘tkazishlar yo‘q" /></Card>
            ) : (
              <Card padded={false}>
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Bot</th><th>Kimdan</th><th>Kimga</th><th>Holat</th><th>Sana</th></tr></thead>
                    <tbody>
                      {transfers.map((t) => (
                        <tr key={t.id}>
                          <td className="strong">@{t.bot_user}</td>
                          <td className="mono">{t.user_id}</td>
                          <td className="mono">{t.yangi_egasi_id}</td>
                          <td><Badge>{t.status}</Badge></td>
                          <td className="muted">{t.sana}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            <ActionModal acting={acting} onClose={() => setActing(null)} onDone={() => { setActing(null); state.reload(); }} />
          </div>
        )}
      </AsyncView>
    </>
  );
}

function RequestCard({ r, onAct }) {
  const [label, tone] = STATUS[r.status] || [r.status_nomi || r.status, 'neutral'];
  return (
    <Card>
      <div className="row-between">
        <h3 className="item-title">{r.nomi}</h3>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {r.tavsif && <p className="item-text">{r.tavsif}</p>}
      <div className="muted small">
        Foydalanuvchi: <span className="mono">{r.user_id}</span>{r.login ? ` (${r.login})` : ''} · {r.sana}
        {r.pul_miqdori ? ` · ${formatMoney(r.pul_miqdori)}` : ''}
      </div>
      {r.status === 'pending' && (
        <div className="row gap-sm mt">
          <Button size="sm" icon="check" onClick={() => onAct('approve')}>Qabul qilish</Button>
          <Button size="sm" variant="danger-soft" icon="x" onClick={() => onAct('reject')}>Rad etish</Button>
        </div>
      )}
      {r.status === 'paid' && (
        <div className="mt"><Button size="sm" icon="check" onClick={() => onAct('deliver')}>Yetkazildi deb belgilash</Button></div>
      )}
    </Card>
  );
}

function ActionModal({ acting, onClose, onDone }) {
  const toast = useToast();
  const [javob, setJavob] = useState('');
  const [pul, setPul] = useState('');
  const [busy, setBusy] = useState(false);
  const mode = acting?.mode;

  const titles = { approve: 'So‘rovni qabul qilish', reject: 'So‘rovni rad etish', deliver: 'Yetkazildi deb belgilash' };

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'deliver') {
        await api.post('/admin/sorovlar.php', { amal: 'yetkazildi', id: acting.id, izoh: javob });
      } else {
        await api.post('/admin/sorovlar.php', { amal: 'javob', id: acting.id, status: mode === 'approve' ? 'approved' : 'rejected', javob, pul });
      }
      toast.success('Saqlandi.');
      setJavob('');
      setPul('');
      onDone();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={!!acting}
      onClose={onClose}
      title={titles[mode] || ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Bekor qilish</Button>
          <Button type="submit" form="request-action-form" loading={busy}>Yuborish</Button>
        </>
      }
    >
      <form id="request-action-form" className="stack" onSubmit={submit}>
        {mode === 'approve' && (
          <Field label="Bot narxi (so‘m)">
            <Input value={pul} onChange={(e) => setPul(e.target.value)} inputMode="numeric" required />
          </Field>
        )}
        <Field label={mode === 'reject' ? 'Rad etish sababi (ixtiyoriy)' : 'Foydalanuvchiga xabar'}>
          <Textarea value={javob} onChange={(e) => setJavob(e.target.value)} rows={3} required={mode === 'approve'} />
        </Field>
      </form>
    </Modal>
  );
}
