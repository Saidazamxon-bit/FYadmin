import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg, formatMoney } from '../lib/format';
import { Alert, AsyncView, Button, Card, DataTable, EmptyState, Field, IconButton, Input, PageHeader, useConfirm, useToast } from '../components/ui';
import Icon from '../components/Icon';

const tgLink = (u) => { const s = String(u || '').trim(); return s.startsWith('@') ? `https://t.me/${s.slice(1)}` : /^https?:\/\//.test(s) ? s : null; };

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
              <Field label="Mukofot (so‘m)" hint={form.mukofot ? formatMoney(form.mukofot) : undefined}><Input value={form.mukofot} onChange={(e) => setForm((f) => ({ ...f, mukofot: e.target.value.replace(/[^\d]/g, '') }))} inputMode="numeric" required /></Field>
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
                <DataTable
                  rows={channels}
                  search={(k) => `${k.nomi} ${k.username}`}
                  searchPlaceholder="Kanal nomi yoki username…"
                  csvName="kanallar"
                  columns={[
                    { key: 'nomi', label: 'Kanal', render: (k) => <span className="strong">{k.nomi}</span> },
                    {
                      key: 'username', label: 'Username',
                      render: (k) => (tgLink(k.username)
                        ? <a className="link-plain row gap-xs" href={tgLink(k.username)} target="_blank" rel="noreferrer noopener">{k.username}<Icon name="external" size={13} /></a>
                        : <span className="mono">{k.username}</span>),
                    },
                    { key: 'mukofot', label: 'Mukofot', align: 'right', render: (k) => <span className="nowrap">{formatMoney(k.mukofot)}</span> },
                    { key: 'sana', label: 'Qo‘shilgan', render: (k) => <span className="muted small nowrap">{k.sana || '—'}</span> },
                    { key: '_a', label: '', sort: false, csv: false, className: 'ta-r', render: (k) => <IconButton icon="trash" label="O‘chirish" onClick={() => remove(k)} /> },
                  ]}
                />
              )
            }
          </AsyncView>
        </Card>
      </div>
    </>
  );
}
