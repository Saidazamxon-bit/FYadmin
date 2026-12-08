import { useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg, formatNumber, norm } from '../lib/format';
import {
  AsyncView, Badge, Button, Card, CopyButton, DataTable, EmptyState, Field, IconButton, Input, PageHeader, Progress, Tabs,
  useConfirm, useToast,
} from '../components/ui';

const EMPTY = { kod: '', soni: 1, mukofot_oddiy: '0', mukofot_pro: '0', mukofot_premium: '0', mukofot_max: '0', shaxsiy_user_id: '' };
const TIERS = [['mukofot_oddiy', 'Oddiy'], ['mukofot_pro', 'Pro'], ['mukofot_premium', 'Premium'], ['mukofot_max', 'Max']];

function randomCode(len = 8) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => abc[n % abc.length]).join('');
}

export default function Promos() {
  const toast = useToast();
  const confirm = useConfirm();
  const state = useAsync(() => api.get('/admin/promokodlar.php'), []);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('all');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setAll = (v) => setForm((f) => ({ ...f, ...Object.fromEntries(TIERS.map(([k]) => [k, v])) }));

  const promos = state.data?.promos || [];
  const isOff = (p) => Number(p.faol) === 0;
  const isUsedUp = (p) => Number(p.soni) > 0 && Number(p.ishlatilgan) >= Number(p.soni);
  const counts = useMemo(() => ({
    all: promos.length,
    active: promos.filter((p) => !isOff(p) && !isUsedUp(p)).length,
    used: promos.filter(isUsedUp).length,
    off: promos.filter(isOff).length,
  }), [promos]);
  const rows = promos.filter((p) => (filter === 'active' ? !isOff(p) && !isUsedUp(p) : filter === 'used' ? isUsedUp(p) : filter === 'off' ? isOff(p) : true));
  const exists = form.kod.trim() && promos.some((p) => norm(p.kod) === norm(form.kod.trim()));

  async function create(e) {
    e.preventDefault();
    if (exists) { toast.error('Bunday kod allaqachon bor.'); return; }
    setBusy(true);
    try {
      const r = await api.post('/admin/promokodlar.php', { amal: 'yaratish', ...form, kod: form.kod.trim() });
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
    if (await confirm({ title: 'Promokodni o‘chirish', message: `“${p.kod}” o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`, confirmText: 'O‘chirish' })) act('ochirish', p.id, 'O‘chirildi.');
  }

  return (
    <>
      <PageHeader title="Promokodlar" subtitle="Tariflar bo‘yicha mukofotli promokodlar" />
      <div className="stack-lg">
        <Card title="Yangi promokod">
          <form className="stack" onSubmit={create}>
            <div className="form-grid">
              <Field label="Kod" hint={exists ? <span className="text-danger">Bu kod allaqachon mavjud</span> : 'Katta harf va raqamlar tavsiya etiladi'}>
                <div className="row gap-sm">
                  <Input className="mono" value={form.kod} onChange={(e) => setForm((f) => ({ ...f, kod: e.target.value.toUpperCase().replace(/\s+/g, '') }))} placeholder="SUMMER2026" required />
                  <IconButton icon="dice" variant="secondary" label="Tasodifiy kod" onClick={() => setForm((f) => ({ ...f, kod: randomCode() }))} />
                </div>
              </Field>
              <Field label="Necha kishi ishlatadi"><Input type="number" min={1} value={form.soni} onChange={set('soni')} required /></Field>
            </div>
            <div>
              <div className="row-between mb-xs">
                <span className="field-label">Mukofot (tarif bo‘yicha, so‘m)</span>
                <span className="row gap-xs">
                  {['1000', '5000', '10000'].map((v) => <button key={v} type="button" className="chip chip-btn" onClick={() => setAll(v)}>Hammasiga {formatNumber(v)}</button>)}
                </span>
              </div>
              <div className="form-grid form-grid-4">
                {TIERS.map(([k, l]) => <Field key={k} label={l}><Input value={form[k]} onChange={set(k)} inputMode="numeric" /></Field>)}
              </div>
            </div>
            <Field label="Faqat shu Telegram ID uchun (ixtiyoriy)"><Input value={form.shaxsiy_user_id} onChange={set('shaxsiy_user_id')} inputMode="numeric" placeholder="Bo‘sh — hamma uchun" /></Field>
            <div className="row gap-sm">
              <Button type="submit" icon="plus" loading={busy} disabled={!form.kod.trim() || exists}>Yaratish</Button>
              <Button variant="ghost" onClick={() => setForm(EMPTY)}>Tozalash</Button>
            </div>
          </form>
        </Card>

        <Card title="Barcha promokodlar" padded={false}>
          <div className="card-pad-x"><Tabs value={filter} onChange={setFilter} items={[['all', 'Hammasi', counts.all, 'muted'], ['active', 'Faol', counts.active, 'muted'], ['used', 'Tugagan', counts.used, 'muted'], ['off', 'O‘chirilgan', counts.off, 'muted']]} /></div>
          <AsyncView state={state} rows={3}>
            {() => (
              <DataTable
                rows={rows}
                csvName="promokodlar"
                search={(p) => `${p.kod} ${p.shaxsiy_user_id || ''}`}
                searchPlaceholder="Kod bo‘yicha qidirish…"
                empty={<EmptyState icon="ticket" title={promos.length ? 'Bu filtrda promokod yo‘q' : 'Hali promokod yaratilmagan'} />}
                columns={[
                  {
                    key: 'kod', label: 'Kod',
                    render: (p) => (
                      <span className="row gap-xs">
                        <span className="strong mono">{p.kod}</span><CopyButton value={p.kod} label="Kodni nusxalash" />
                        {isOff(p) && <Badge tone="danger">O‘chirilgan</Badge>}
                        {!isOff(p) && isUsedUp(p) && <Badge>Tugagan</Badge>}
                      </span>
                    ),
                  },
                  {
                    key: 'ishlatilgan', label: 'Ishlatilgan', sort: (p) => Number(p.ishlatilgan) / Math.max(1, Number(p.soni)),
                    render: (p) => (
                      <div className="usage">
                        <span className="small nowrap">{formatNumber(p.ishlatilgan)} / {formatNumber(p.soni)}</span>
                        <Progress value={p.ishlatilgan} max={p.soni} />
                      </div>
                    ),
                    csv: (p) => `${p.ishlatilgan}/${p.soni}`,
                  },
                  ...TIERS.map(([k, l]) => ({ key: k, label: l, align: 'right', render: (p) => formatNumber(p[k]) })),
                  { key: 'shaxsiy_user_id', label: 'Shaxsiy', render: (p) => (p.shaxsiy_user_id ? <span className="mono small">{p.shaxsiy_user_id}</span> : <span className="muted">—</span>) },
                  {
                    key: '_a', label: '', sort: false, csv: false, className: 'ta-r',
                    render: (p) => (
                      <span className="row gap-xs justify-end">
                        <IconButton icon="power" label={isOff(p) ? 'Yoqish' : 'O‘chirib qo‘yish'} onClick={() => act('holat_almashtir', p.id, isOff(p) ? 'Promokod yoqildi.' : 'Promokod o‘chirib qo‘yildi.')} />
                        <IconButton icon="trash" label="O‘chirish" onClick={() => remove(p)} />
                      </span>
                    ),
                  },
                ]}
              />
            )}
          </AsyncView>
        </Card>
      </div>
    </>
  );
}
