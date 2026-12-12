import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useUnsavedWarning } from '../lib/hooks';
import { errMsg, formatNumber } from '../lib/format';
import BillingPlans from './BillingPlans';
import { Alert, AsyncView, Tabs, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Switch, Textarea, useToast } from '../components/ui';

const TURLAR = {
  anime: 'Anime Bot', starska: 'Starska Bot', aichat: 'AI Chat Bot', flow: 'AI Bot',
  referal: 'Referal Bot', aloqabot: 'Aloqa Bot', dokon: 'Do‘kon Bot', donatgame: 'O‘yin Donat Do‘kon',
  mafiya: 'Mafiya Bot', menu: 'Menyu Bot', newgram: 'NewGram', vipkanal: 'VIP Kanal Bot',
};
const WEBAPP = [['yopiq', 'Yopiq'], ['pullik', 'Pullik qo‘shimcha'], ['bor', 'Tarifga kiritilgan']];

export function LegacyBotPlans() {
  const state = useAsync(() => api.get('/admin/bot_tariflar.php'), []);
  return (
    <>
      <AsyncView state={state}>
        {({ tariflar = [] }) => {
          if (tariflar.length === 0) return <Card><EmptyState icon="layers" title="Bot tariflari topilmadi" /></Card>;
          const turlar = [...new Set(tariflar.map((t) => t.botTuri))];
          return (
            <div className="stack-lg">
              <div className="chips sticky-chips">
                {turlar.map((tur) => <a key={tur} href={`#tur-${tur}`} className="chip chip-btn">{TURLAR[tur] || tur} · {tariflar.filter((t) => t.botTuri === tur).length}</a>)}
              </div>
              {turlar.map((tur) => (
                <section key={tur} id={`tur-${tur}`} className="stack anchor">
                  <h2 className="section-title">{TURLAR[tur] || tur}</h2>
                  <div className="grid-2">
                    {tariflar.filter((t) => t.botTuri === tur).map((t) => <PlanRow key={t.id} plan={t} onSaved={state.reload} />)}
                  </div>
                </section>
              ))}
            </div>
          );
        }}
      </AsyncView>
    </>
  );
}

function PlanRow({ plan, onSaved }) {
  const toast = useToast();
  const initial = useMemo(() => ({ ...plan, features: JSON.stringify(plan.features || {}, null, 2) }), [plan]);
  const [f, setF] = useState(initial);
  useEffect(() => { setF(initial); }, [initial]);
  const dirty = !sameForm(f, initial);
  useUnsavedWarning(dirty);
  const jsonErr = useMemo(() => { try { JSON.parse(f.features || '{}'); return ''; } catch (e) { return e.message; } }, [f.features]);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    let features;
    try { features = JSON.parse(f.features || '{}'); } catch { toast.error('“Features” maydoni to‘g‘ri JSON emas.'); return; }
    setBusy(true);
    try {
      await api.post('/admin/bot_tariflar.php', {
        id: plan.id, nomi: f.nomi, bosqich: Number(f.bosqich), narx: Number(f.narx), muddatKun: Number(f.muddatKun),
        maxUsers: Number(f.maxUsers), monthlyMessages: Number(f.monthlyMessages), webapp: f.webapp,
        webappNarx: Number(f.webappNarx), tezlik: Number(f.tezlik), features, faol: !!f.faol,
      });
      toast.success(`“${f.nomi}” saqlandi.`);
      onSaved();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title={plan.nomi}
      className={dirty ? 'is-dirty' : ''}
      actions={<>{dirty && <Badge tone="warning">Saqlanmagan</Badge>}<Badge tone={f.faol ? 'success' : 'neutral'}>{f.faol ? 'Faol' : 'Nofaol'}</Badge><span className="muted small">{formatNumber(plan.narx)} so‘m/oy</span></>}
    >
      <form className="stack" onSubmit={save}>
        <div className="form-grid">
          <Field label="Nomi"><Input value={f.nomi} onChange={set('nomi')} /></Field>
          <Field label="Narx (so‘m/oy)"><Input type="number" min="0" value={f.narx} onChange={set('narx')} /></Field>
          <Field label="Foydalanuvchilar limiti"><Input type="number" min="0" value={f.maxUsers} onChange={set('maxUsers')} /></Field>
          <Field label="Xabarlar / oy"><Input type="number" min="0" value={f.monthlyMessages} onChange={set('monthlyMessages')} /></Field>
          <Field label="Web App">
            <Select value={f.webapp} onChange={set('webapp')}>{WEBAPP.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          </Field>
          <Field label="Web App narxi"><Input type="number" min="0" value={f.webappNarx} onChange={set('webappNarx')} disabled={f.webapp !== 'pullik'} /></Field>
          <Field label="Tezlik (1 — eng tez, 5 — sekin)">
            <Select value={f.tezlik} onChange={set('tezlik')}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</Select>
          </Field>
          <Field label="Muddat (kun)"><Input type="number" min="1" value={f.muddatKun} onChange={set('muddatKun')} /></Field>
        </div>
        <Field label="Features (JSON, masalan majburiy obuna)" hint={jsonErr ? <span className="text-danger">JSON xato: {jsonErr}</span> : 'JSON to‘g‘ri'}>
          <Textarea className="mono" rows={3} value={f.features} onChange={set('features')} spellCheck={false} />
        </Field>
        <div className="row-between">
          <Switch checked={!!f.faol} onChange={(v) => setF((x) => ({ ...x, faol: v }))} label="Faol (foydalanuvchilarga ko‘rinadi)" />
          <span className="row gap-sm">
            {dirty && <Button variant="ghost" onClick={() => setF(initial)}>Bekor qilish</Button>}
            <Button type="submit" loading={busy} disabled={!dirty || !!jsonErr}>Saqlash</Button>
          </span>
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

export default function BotPlans() {
  const [tab, setTab] = useState('billing');
  return (
    <div className="stack-lg">
      <PageHeader title="Bot tariflari" subtitle="Har bir bot uchun alohida to‘lanadigan tariflar (Start / Pro / Biznes / Premium)" />
      <Tabs value={tab} onChange={setTab} items={[['billing', 'Tariflar'], ['legacy', 'Eski zinapoya (bot turi bo‘yicha)']]} />
      {tab === 'billing' ? <BillingPlans /> : (
        <>
          <Alert tone="info">Bu eski tizim: har bir bot turi uchun alohida «Tarif 1–5» zinapoyasi. Saytda ko‘rinadigan asosiy tariflar «Tariflar» bo‘limida.</Alert>
          <LegacyBotPlans />
        </>
      )}
    </div>
  );
}
