import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useUnsavedWarning } from '../lib/hooks';
import { errMsg, formatMoney } from '../lib/format';
import { AsyncView, Badge, Button, Card, Field, Input, PageHeader, Switch, useToast } from '../components/ui';

export default function Plans() {
  const state = useAsync(() => api.get('/admin/tariflar.php'), []);
  return (
    <>
      <PageHeader title="Umumiy tariflar" subtitle="Pro, Premium va Max tariflarini boshqarish" />
      <AsyncView state={state}>
        {({ plans = [] }) => (
          <div className="grid-2">
            {plans.map((p) => <PlanForm key={p.id} plan={p} onSaved={state.reload} />)}
          </div>
        )}
      </AsyncView>
    </>
  );
}

const FLAGS = [
  ['otkazish', 'Bot egaligini o‘tkazishga ruxsat'],
  ['token_yangila', 'Bot tokenini yangilashga ruxsat'],
  ['chat_rasm', 'Chatda rasm yuborishga ruxsat'],
  ['webapp_bepul', 'Web App tarifga kiritilgan'],
  ['tezlik_bonus', '1-darajali ustuvorlik (tezlik)'],
];

function PlanForm({ plan, onSaved }) {
  const toast = useToast();
  const initial = useMemo(() => ({
    narxi: plan.narxi,
    muddat_kun: plan.muddat_kun,
    chegirma: plan.chegirma,
    kunlik_bonus_foiz: plan.kunlik_bonus_foiz,
    referal_bonus_foiz: plan.referal_bonus_foiz,
    bot_bonus_kun: plan.bot_bonus_kun,
    otkazish: Number(plan.otkazish) === 1,
    token_yangila: Number(plan.token_yangila ?? 1) === 1,
    chat_rasm: Number(plan.chat_rasm ?? 1) === 1,
    webapp_bepul: Number(plan.webapp_bepul ?? 0) === 1,
    tezlik_bonus: Number(plan.tezlik_bonus ?? 0) >= 1,
  }), [plan]);
  const [form, setForm] = useState(initial);
  useEffect(() => { setForm(initial); }, [initial]);
  const dirty = !sameForm(form, initial);
  useUnsavedWarning(dirty);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/admin/tariflar.php', { id: plan.id, ...form });
      toast.success(r?.message || `${plan.nomi} tarifi saqlandi.`);
      onSaved();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title={`${plan.nomi} tarifi`} className={dirty ? 'is-dirty' : ''} actions={<>{dirty && <Badge tone="warning">Saqlanmagan</Badge>}<span className="muted small">{formatMoney(form.narxi)} / {form.muddat_kun} kun</span></>}>
      <form className="stack" onSubmit={submit}>
        <div className="form-grid">
          <Field label="Narxi (so‘m)"><Input value={form.narxi} onChange={set('narxi')} inputMode="numeric" /></Field>
          <Field label="Muddat (kun)"><Input type="number" min={1} value={form.muddat_kun} onChange={set('muddat_kun')} /></Field>
          <Field label="Bot yaratishda chegirma (%)"><Input type="number" min={0} max={100} value={form.chegirma} onChange={set('chegirma')} /></Field>
          <Field label="Kunlik bonus (+%)"><Input type="number" min={0} value={form.kunlik_bonus_foiz} onChange={set('kunlik_bonus_foiz')} /></Field>
          <Field label="Referal bonus (+%)"><Input type="number" min={0} value={form.referal_bonus_foiz} onChange={set('referal_bonus_foiz')} /></Field>
          <Field label="Bot yaratishda bonus kunlar"><Input type="number" min={0} value={form.bot_bonus_kun} onChange={set('bot_bonus_kun')} /></Field>
        </div>
        <div className="stack-sm">
          {FLAGS.map(([k, label]) => (
            <Switch key={k} checked={form[k]} onChange={(v) => setForm((f) => ({ ...f, [k]: v }))} label={label} />
          ))}
        </div>
        <div className="row gap-sm">
          <Button type="submit" loading={busy} disabled={!dirty}>Saqlash</Button>
          {dirty && <Button variant="ghost" onClick={() => setForm(initial)}>Bekor qilish</Button>}
        </div>
      </form>
    </Card>
  );
}

/** Formani server qiymati bilan solishtirish ("5000" va 5000 bir xil deb hisoblanadi) */
function sameForm(a, b) {
  const n = (v) => (typeof v === 'boolean' || v === null || v === undefined ? v : typeof v === 'object' ? JSON.stringify(v) : String(v).trim());
  return Object.keys(b).every((k) => n(a[k]) === n(b[k]));
}
