import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg, formatDate, formatMoney } from '../lib/format';
import { AsyncView, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Switch, useToast, Alert } from '../components/ui';

export default function Cards() {
  const toast = useToast();
  const cards = useAsync(() => api.get('/admin/cards.php'), []);
  const tx = useAsync(() => api.get('/admin/card_tx.php').catch(() => null), []);
  const [form, setForm] = useState({ type: 'humo', number: '', owner: '' });
  const [sel, setSel] = useState({});
  const [busy, setBusy] = useState('');

  const reloadAll = () => { cards.reload(); tx.reload(); };
  async function run(key, fn, okText) {
    setBusy(key);
    try { await fn(); toast.success(okText); reloadAll(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(''); }
  }

  const add = (e) => {
    e.preventDefault();
    run('add', () => api.post('/admin/cards.php', { amal: 'add', ...form }).then(() => setForm((f) => ({ ...f, number: '', owner: '' }))), 'Karta qo‘shildi.');
  };
  const toggle = (c) => run(`t${c.id}`, () => api.post('/admin/cards.php', { amal: 'toggle', id: c.id }), 'Saqlandi.');
  const match = (t) => run(`m${t.id}`, () => api.post('/admin/card_tx.php', { tx_id: t.id, payment_id: Number(sel[t.id]) }), 'Bog‘landi, balans qo‘shildi.');

  return (
    <>
      <PageHeader title="Karta to‘lovlari" subtitle="Avto-to‘lov kartalari va qo‘lda tekshiruv" />
      <div className="stack-lg">
        {cards.data && (
          <Card>
            <div className="row-between wrap gap-sm">
              <div>
                <div className="strong">Tinglovchi holati</div>
                <div className="muted small">
                  {cards.data.lastMessageTs ? `Oxirgi xabar: ${formatDate(String(cards.data.lastMessageTs))}` : 'Hali xabar kelmagan'}
                </div>
              </div>
              <Badge tone={cards.data.hookConfigured ? 'success' : 'danger'}>
                {cards.data.hookConfigured ? 'Maxfiy kalit sozlangan' : 'Maxfiy kalit sozlanmagan'}
              </Badge>
            </div>
          </Card>
        )}

        <Card title="Karta qo‘shish">
          <form className="form-row" onSubmit={add}>
            <Field label="Turi" className="w-sm">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="humo">Humo (9860…)</option>
                <option value="uzcard">Uzcard (8600…)</option>
              </Select>
            </Field>
            <Field label="Karta raqami" className="grow">
              <Input value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} inputMode="numeric" autoComplete="off" placeholder="9860 0000 0000 0000" />
            </Field>
            <Field label="Karta egasi" className="grow">
              <Input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} placeholder="Foydalanuvchiga ko‘rinadi" />
            </Field>
            <Button type="submit" icon="plus" loading={busy === 'add'} disabled={!form.number.trim()}>Qo‘shish</Button>
          </form>
        </Card>

        <Card title="Kartalar" padded={false}>
          <AsyncView state={cards} rows={2}>
            {({ cards: list = [] }) =>
              list.length === 0 ? (
                <EmptyState icon="card" title="Hali karta yo‘q" body="Karta qo‘shilmaguncha avto-to‘lov o‘chiq turadi." />
              ) : (
                <ul className="list">
                  {list.map((c) => (
                    <li key={c.id} className="list-row">
                      <div className="grow">
                        <div className="strong">•••• {c.last4} <Badge>{c.card_type === 'uzcard' ? 'Uzcard' : 'Humo'}</Badge></div>
                        <div className="muted small">{c.owner || '—'} · {c.paid} ta to‘lov · {formatMoney(c.total)}</div>
                      </div>
                      <Switch checked={!!c.active} onChange={() => toggle(c)} disabled={busy === `t${c.id}`} label={c.active ? 'Yoqilgan' : 'O‘chiq'} />
                    </li>
                  ))}
                </ul>
              )
            }
          </AsyncView>
        </Card>

        <Card title="Qo‘lda tekshiruv" padded={false}>
          <div className="card-pad-x"><Alert tone="info">Hech qaysi to‘lovga bog‘lanmagan kirim o‘tkazmalari shu yerda chiqadi.</Alert></div>
          {tx.loading && !tx.data ? null : !tx.data || tx.data.review?.length === 0 ? (
            <EmptyState icon="check" title="Hammasi joyida" body="Qo‘lda ko‘rib chiqiladigan o‘tkazma yo‘q." />
          ) : (
            <ul className="list">
              {tx.data.review.map((t) => {
                const cands = (tx.data.pending || []).filter((p) => t.amount !== null && Math.abs(Number(p.amount_final) - Number(t.amount)) < 0.5);
                return (
                  <li key={t.id} className="list-row list-row-col">
                    <div className="row-between">
                      <span className="strong">{t.amount !== null ? formatMoney(t.amount) : 'Summa noma’lum'} · •••• {t.last4 || '?'}</span>
                      <Badge tone="warning">{t.status}</Badge>
                    </div>
                    <div className="muted small pre">{t.raw_text}</div>
                    {cands.length > 0 && (
                      <div className="row gap-sm">
                        <Select value={sel[t.id] || ''} onChange={(e) => setSel({ ...sel, [t.id]: e.target.value })} aria-label="To‘lovni tanlang">
                          <option value="">To‘lovni tanlang…</option>
                          {cands.map((p) => <option key={p.id} value={p.id}>#{p.order_id} · foydalanuvchi {p.user_id}</option>)}
                        </Select>
                        <Button size="sm" onClick={() => match(t)} disabled={!sel[t.id]} loading={busy === `m${t.id}`}>Bog‘lash</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
