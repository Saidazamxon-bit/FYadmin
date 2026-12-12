import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useUnsavedWarning } from '../lib/hooks';
import { errMsg, formatNumber } from '../lib/format';
import { Alert, AsyncView, Badge, Button, Card, Field, Input, Select, Switch, Textarea, useConfirm, useToast } from '../components/ui';

const EP = '/admin/billing_plans.php';
const LIMIT_KEYS = ['subscribers', 'broadcasts_per_day', 'buttons', 'channels', 'admins'];

export default function BillingPlans() {
  const state = useAsync(() => api.get(EP), []);
  const [creating, setCreating] = useState(false);
  return (
    <AsyncView state={state}>
      {(d) => (
        <div className="stack-lg">
          <Alert tone="info">
            Bu tariflar saytda va mini ilovada ko‘rinadi, har bir bot alohida to‘laydi. <b>0 = cheksiz.</b> Web App barcha tariflarda doim ochiq.
            Hozir faol botlar: <b>{formatNumber(d.total_active)}</b>.
          </Alert>
          <div className="grid-2">
            {d.plans.map((p) => <PlanCard key={p.id} plan={p} d={d} onSaved={state.reload} />)}
          </div>
          {creating
            ? <PlanCard plan={{ id: 0, code: '', name: '', price_month: 0, sort_order: (d.plans.length + 1) * 10, is_active: true, is_popular: false, limits: {}, features: {}, type_limits: {}, bots: 0 }} d={d} isNew onSaved={() => { setCreating(false); state.reload(); }} onCancel={() => setCreating(false)} />
            : <div><Button variant="secondary" icon="plus" onClick={() => setCreating(true)}>Yangi tarif</Button></div>}
          <SettingsCard d={d} onSaved={state.reload} />
        </div>
      )}
    </AsyncView>
  );
}

function PlanCard({ plan, d, isNew, onSaved, onCancel }) {
  const toast = useToast();
  const confirm = useConfirm();
  const initial = useMemo(() => ({
    code: plan.code, name: plan.name, price_month: plan.price_month, sort_order: plan.sort_order, is_active: !!plan.is_active, is_popular: !!plan.is_popular,
    limits: Object.fromEntries(LIMIT_KEYS.map((k) => [k, plan.limits?.[k] ?? 0])),
    features: Object.fromEntries(Object.keys(d.featureLabels).map((k) => [k, !!plan.features?.[k]])),
    type_limits: JSON.stringify(plan.type_limits || {}, null, 2),
  }), [plan, d.featureLabels]);
  const [f, setF] = useState(initial);
  useEffect(() => { setF(initial); }, [initial]);
  const dirty = isNew || JSON.stringify(f) !== JSON.stringify(initial);
  useUnsavedWarning(dirty && !isNew);
  const [busy, setBusy] = useState(false);
  const tlErr = useMemo(() => { try { JSON.parse(f.type_limits || '{}'); return ''; } catch (e) { return e.message; } }, [f.type_limits]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    let type_limits;
    try { type_limits = JSON.parse(f.type_limits || '{}'); } catch { toast.error('Tur limitlari to‘g‘ri JSON emas.'); return; }
    setBusy(true);
    try {
      const body = { amal: isNew ? 'create_plan' : 'save_plan', id: plan.id, code: f.code, name: f.name, price_month: Number(f.price_month), sort_order: Number(f.sort_order), is_active: f.is_active, is_popular: f.is_popular, limits: f.limits, features: f.features, type_limits };
      const r = await api.post(EP, body);
      toast.success(r?.message || 'Saqlandi.');
      onSaved();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  }
  async function remove() {
    if (!(await confirm({ title: `“${plan.name}” tarifini o‘chirish`, message: 'Qaytarib bo‘lmaydi. Agar tarifda faol bot bo‘lsa, o‘chirilmaydi.', confirmText: 'O‘chirish' }))) return;
    try { const r = await api.post(EP, { amal: 'delete_plan', id: plan.id }); toast.success(r?.message || 'O‘chirildi.'); onSaved(); } catch (err) { toast.error(errMsg(err)); }
  }

  return (
    <Card
      title={isNew ? 'Yangi tarif' : plan.name}
      className={dirty && !isNew ? 'is-dirty' : ''}
      actions={isNew ? null : <>{dirty && <Badge tone="warning">Saqlanmagan</Badge>}{plan.is_popular && <Badge tone="info">Mashhur</Badge>}<Badge tone={f.is_active ? 'success' : 'neutral'}>{f.is_active ? 'Faol' : 'Nofaol'}</Badge><span className="muted small">{formatNumber(plan.bots)} ta bot{plan.free_bots ? ` (${plan.free_bots} bepul)` : ''}</span></>}
    >
      <form className="stack" onSubmit={save}>
        <div className="form-grid">
          {isNew && <Field label="Kod (lotin, o‘zgarmaydi)"><Input value={f.code} onChange={set('code')} placeholder="masalan: gold" /></Field>}
          <Field label="Nomi"><Input value={f.name} onChange={set('name')} /></Field>
          <Field label="Narx (so‘m / oy)"><Input type="number" min="0" value={f.price_month} onChange={set('price_month')} /></Field>
          <Field label="Tartib raqami"><Input type="number" min="0" value={f.sort_order} onChange={set('sort_order')} /></Field>
          {LIMIT_KEYS.map((k) => (
            <Field key={k} label={d.limitLabels[k]} hint="0 = cheksiz">
              <Input type="number" min="0" value={f.limits[k]} onChange={(e) => setF((x) => ({ ...x, limits: { ...x.limits, [k]: e.target.value } }))} />
            </Field>
          ))}
        </div>
        <div className="stack">
          <div className="muted small">Imkoniyatlar</div>
          <div className="form-grid">
            {Object.entries(d.featureLabels).map(([k, label]) => (
              <Switch key={k} checked={k === 'webapp' ? true : !!f.features[k]} disabled={k === 'webapp'} onChange={(v) => setF((x) => ({ ...x, features: { ...x.features, [k]: v } }))} label={label} />
            ))}
          </div>
        </div>
        <Field label="Bot turi bo‘yicha kontent limitlari (JSON)" hint={tlErr ? <span className="text-danger">JSON xato: {tlErr}</span> : (d.types.length ? `Birliklar: ${d.types.map((t) => `${t.type}→${t.key}`).join(', ')}` : 'Masalan: {"kino":{"movies":100}}')}>
          <Textarea className="mono" rows={3} value={f.type_limits} onChange={set('type_limits')} spellCheck={false} />
        </Field>
        <div className="row-between wrap">
          <span className="row gap-md wrap">
            <Switch checked={f.is_active} onChange={(v) => setF((x) => ({ ...x, is_active: v }))} label="Faol (sotuvda)" />
            <Switch checked={f.is_popular} onChange={(v) => setF((x) => ({ ...x, is_popular: v }))} label="Mashhur belgisi" />
          </span>
          <span className="row gap-sm">
            {isNew && <Button variant="ghost" onClick={onCancel}>Bekor qilish</Button>}
            {!isNew && <Button variant="ghost" onClick={remove}>O‘chirish</Button>}
            {!isNew && dirty && <Button variant="ghost" onClick={() => setF(initial)}>Qaytarish</Button>}
            <Button type="submit" loading={busy} disabled={!dirty || !!tlErr || !f.name.trim()}>{isNew ? 'Yaratish' : 'Saqlash'}</Button>
          </span>
        </div>
      </form>
    </Card>
  );
}

function SettingsCard({ d, onSaved }) {
  const toast = useToast();
  const initial = useMemo(() => ({ ...d.settings, reminder_days: (d.settings.reminder_days || []).join(', ') }), [d.settings]);
  const [f, setF] = useState(initial);
  useEffect(() => { setF(initial); }, [initial]);
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  useUnsavedWarning(dirty);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const num = (k, label, hint) => <Field label={label} hint={hint}><Input type="number" min="0" value={f[k] ?? 0} onChange={set(k)} /></Field>;

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const settings = { ...f, reminder_days: String(f.reminder_days).split(/[,\s]+/).map(Number).filter((n) => n > 0) };
      const r = await api.post(EP, { amal: 'save_settings', settings });
      toast.success(r?.message || 'Saqlandi.');
      onSaved();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  }

  return (
    <Card title="Umumiy sozlamalar" actions={dirty ? <Badge tone="warning">Saqlanmagan</Badge> : null}>
      <form className="stack" onSubmit={save}>
        <div className="form-grid">
          {num('free_period_days', 'Bepul davr (kun)', 'Birinchi bot uchun')}
          <Field label="Bepul davr tarifi">
            <Select value={f.free_period_plan || ''} onChange={set('free_period_plan')}>
              {d.plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
            </Select>
          </Field>
          {num('month_days', 'Oy (kun)')}
          {num('year_days', 'Yil (kun)')}
          {num('yearly_paid_months', 'Yillik to‘lovda to‘lanadigan oylar', 'Masalan 10 = 2 oy sovg‘a')}
          {num('multi_bot_min', 'Ko‘p bot chegirmasi: eng kam bot soni')}
          {num('multi_bot_discount_pct', 'Ko‘p bot chegirmasi (%)')}
          {num('referral_pct', 'Referal bonusi (%)')}
          {num('unpaid_reminder_every_days', 'To‘lanmagan bot eslatmasi (kunda bir)')}
          <Field label="Tugashdan oldin eslatma (kun)" hint="Vergul bilan: 3, 1"><Input value={f.reminder_days} onChange={set('reminder_days')} /></Field>
        </div>
        <Field label="Bot to‘xtatilganda ko‘rsatiladigan matn"><Textarea rows={2} value={f.paused_text || ''} onChange={set('paused_text')} /></Field>
        <div className="row-between"><span /><Button type="submit" loading={busy} disabled={!dirty}>Saqlash</Button></div>
      </form>
    </Card>
  );
}
