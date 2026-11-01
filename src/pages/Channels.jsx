import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg, formatMoney } from '../lib/format';
import { Alert, AsyncView, Button, Card, EmptyState, Field, IconButton, Input, PageHeader, useConfirm, useToast } from '../components/ui';

export default function Channels() {
  const toast = useToast();
  const confirm = useConfirm();
  const state = useAsync(() => api.get('/admin/kanallar.php'), []);
  const [form, setForm] = useState({ nomi: '', username: '', mukofot: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/admin/kanallar.php', { amal: 'yaratish', ...form });
      toast.success(r?.message || 'Kanal qo‘shildi.');
      setForm({ nomi: '', username: '', mukofot: '' });
      state.reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(k) {
    if (!(await confirm({ title: 'Kanalni o‘chirish', message: `“${k.nomi}” kanali o‘chirilsinmi?`, confirmText: 'O‘chirish' }))) return;
    try { await api.post('/admin/kanallar.php', { amal: 'ochirish', id: k.id }); toast.success('O‘chirildi.'); state.reload(); } catch (err) { toast.error(errMsg(err)); }
  }

  return (
    <>
      <PageHeader title="Pul ishlash kanallari" subtitle="Kanalga a’zo bo‘lgan foydalanuvchilar mukofot oladi" />
      <div className="stack-lg">
        <Card title="Yangi kanal">
          <form className="stack" onSubmit={create}>
            <div className="form-grid form-grid-3">
              <Field label="Kanal nomi"><Input value={form.nomi} onChange={set('nomi')} required /></Field>
              <Field label="@username yoki -100…"><Input value={form.username} onChange={set('username')} placeholder="@kanal" required /></Field>
              <Field label="Mukofot (so‘m)"><Input value={form.mukofot} onChange={set('mukofot')} inputMode="numeric" required /></Field>
            </div>
            <Alert tone="info">Platforma boti kanalda administrator bo‘lishi kerak, aks holda a’zolik tekshirilmaydi.</Alert>
            <div><Button type="submit" icon="plus" loading={busy}>Qo‘shish</Button></div>
          </form>
        </Card>

        <Card title="Kanallar" padded={false}>
          <AsyncView state={state} rows={2}>
            {({ channels = [] }) =>
              channels.length === 0 ? (
                <EmptyState icon="megaphone" title="Hali kanal qo‘shilmagan" />
              ) : (
                <ul className="list">
                  {channels.map((k) => (
                    <li key={k.id} className="list-row">
                      <div className="grow">
                        <div className="strong">{k.nomi}</div>
                        <div className="muted small">{k.username} · {formatMoney(k.mukofot)}</div>
                      </div>
                      <IconButton icon="trash" label="O‘chirish" onClick={() => remove(k)} />
                    </li>
                  ))}
                </ul>
              )
            }
          </AsyncView>
        </Card>
      </div>
    </>
  );
}
