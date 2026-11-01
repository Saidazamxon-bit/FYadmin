import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg, formatNumber } from '../lib/format';
import { AsyncView, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Switch, Textarea, useToast } from '../components/ui';

const TURLAR = {
  anime: 'Anime Bot', starska: 'Starska Bot', aichat: 'AI Chat Bot', flow: 'AI Bot',
  referal: 'Referal Bot', aloqabot: 'Aloqa Bot', dokon: 'Do‘kon Bot', donatgame: 'O‘yin Donat Do‘kon',
  mafiya: 'Mafiya Bot', menu: 'Menyu Bot', newgram: 'NewGram', vipkanal: 'VIP Kanal Bot',
};
const WEBAPP = [['yopiq', 'Yopiq'], ['pullik', 'Pullik qo‘shimcha'], ['bor', 'Tarifga kiritilgan']];

export default function BotPlans() {
  const state = useAsync(() => api.get('/admin/bot_tariflar.php'), []);
  return (
    <>
      <PageHeader title="Bot tariflari" subtitle="Har bir bot turi uchun alohida tariflar" />
      <AsyncView state={state}>
        {({ tariflar = [] }) => {
          if (tariflar.length === 0) return <Card><EmptyState icon="layers" title="Bot tariflari topilmadi" /></Card>;
          const turlar = [...new Set(tariflar.map((t) => t.botTuri))];
          return (
            <div className="stack-lg">
              {turlar.map((tur) => (
                <section key={tur} className="stack">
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
  const [f, setF] = useState({ ...plan, features: JSON.stringify(plan.features || {}, null, 2) });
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
      actions={<><Badge tone={f.faol ? 'success' : 'neutral'}>{f.faol ? 'Faol' : 'Nofaol'}</Badge><span className="muted small">{formatNumber(plan.narx)} so‘m/oy</span></>}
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
          <Field label="Tezlik (1–3)">
            <Select value={f.tezlik} onChange={set('tezlik')}>{[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</Select>
          </Field>
          <Field label="Muddat (kun)"><Input type="number" min="1" value={f.muddatKun} onChange={set('muddatKun')} /></Field>
        </div>
        <Field label="Features (JSON, masalan majburiy obuna)">
          <Textarea className="mono" rows={3} value={f.features} onChange={set('features')} spellCheck={false} />
        </Field>
        <div className="row-between">
          <Switch checked={!!f.faol} onChange={(v) => setF((x) => ({ ...x, faol: v }))} label="Faol (foydalanuvchilarga ko‘rinadi)" />
          <Button type="submit" loading={busy}>Saqlash</Button>
        </div>
      </form>
    </Card>
  );
}
