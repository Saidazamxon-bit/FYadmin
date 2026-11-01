import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg } from '../lib/format';
import { AsyncView, Badge, Button, Card, EmptyState, Field, IconButton, Input, PageHeader, useConfirm, useToast } from '../components/ui';

const EMPTY = { kod: '', soni: 1, mukofot_oddiy: '0', mukofot_pro: '0', mukofot_premium: '0', mukofot_max: '0', shaxsiy_user_id: '' };

export default function Promos() {
  const toast = useToast();
  const confirm = useConfirm();
  const state = useAsync(() => api.get('/admin/promokodlar.php'), []);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/admin/promokodlar.php', { amal: 'yaratish', ...form });
      toast.success(r?.message || 'Promokod yaratildi.');
      setForm(EMPTY);
      state.reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  async function act(amal, id, okText) {
    try { await api.post('/admin/promokodlar.php', { amal, id }); toast.success(okText); state.reload(); } catch (err) { toast.error(errMsg(err)); }
  }

  async function remove(p) {
    if (await confirm({ title: 'Promokodni o‘chirish', message: `“${p.kod}” o‘chirilsinmi?`, confirmText: 'O‘chirish' })) act('ochirish', p.id, 'O‘chirildi.');
  }

  return (
    <>
      <PageHeader title="Promokodlar" subtitle="Tariflar bo‘yicha mukofotli promokodlar" />
      <div className="stack-lg">
        <Card title="Yangi promokod">
          <form className="stack" onSubmit={create}>
            <div className="form-grid">
              <Field label="Kod"><Input value={form.kod} onChange={set('kod')} placeholder="SUMMER2026" required /></Field>
              <Field label="Necha kishi ishlatadi"><Input type="number" min={1} value={form.soni} onChange={set('soni')} required /></Field>
            </div>
            <div className="form-grid form-grid-4">
              <Field label="Oddiy (so‘m)"><Input value={form.mukofot_oddiy} onChange={set('mukofot_oddiy')} inputMode="numeric" /></Field>
              <Field label="Pro (so‘m)"><Input value={form.mukofot_pro} onChange={set('mukofot_pro')} inputMode="numeric" /></Field>
              <Field label="Premium (so‘m)"><Input value={form.mukofot_premium} onChange={set('mukofot_premium')} inputMode="numeric" /></Field>
              <Field label="Max (so‘m)"><Input value={form.mukofot_max} onChange={set('mukofot_max')} inputMode="numeric" /></Field>
            </div>
            <Field label="Faqat shu Telegram ID uchun (ixtiyoriy)"><Input value={form.shaxsiy_user_id} onChange={set('shaxsiy_user_id')} inputMode="numeric" /></Field>
            <div><Button type="submit" icon="plus" loading={busy}>Yaratish</Button></div>
          </form>
        </Card>

        <Card title="Barcha promokodlar" padded={false}>
          <AsyncView state={state} rows={3}>
            {({ promos = [] }) =>
              promos.length === 0 ? (
                <EmptyState icon="ticket" title="Hali promokod yaratilmagan" />
              ) : (
                <ul className="list">
                  {promos.map((p) => {
                    const off = Number(p.faol) === 0;
                    return (
                      <li key={p.id} className="list-row">
                        <div className="grow">
                          <div className="strong mono">{p.kod} {off && <Badge tone="danger">O‘chirilgan</Badge>}</div>
                          <div className="muted small">
                            {p.ishlatilgan}/{p.soni} ishlatilgan · Oddiy: {p.mukofot_oddiy} · Pro: {p.mukofot_pro} · Premium: {p.mukofot_premium} · Max: {p.mukofot_max}
                            {p.shaxsiy_user_id ? ` · faqat ID ${p.shaxsiy_user_id}` : ''}
                          </div>
                        </div>
                        <IconButton icon="power" label={off ? 'Yoqish' : 'O‘chirib qo‘yish'} onClick={() => act('holat_almashtir', p.id, 'Holat o‘zgartirildi.')} />
                        <IconButton icon="trash" label="O‘chirish" onClick={() => remove(p)} />
                      </li>
                    );
                  })}
                </ul>
              )
            }
          </AsyncView>
        </Card>
      </div>
    </>
  );
}
