import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useUnsavedWarning } from '../lib/hooks';
import { errMsg, formatMoney } from '../lib/format';
import {
  AsyncView, Badge, Button, Card, Field, Input, Modal, PageHeader, Switch, useConfirm, useToast,
} from '../components/ui';

/**
 * Umumiy (platforma) tariflar: Oddiy, Pro, Premium, Max va admin qo'shganlari.
 * Bu yerdagi maydonlar mini ilova va saytdagi «Platforma tarifi» kartasi bilan bir xil:
 * Botlar soni, Xabarlar / oy, Bot tariflariga chegirma, Referal bonusi, Yangi botga bonus kun,
 * AI so'rovlar, Bot tokenini almashtirish, Balansni (bot egaligini) o'tkazish.
 * Limitlarda 0 = cheksiz.
 */
export default function Plans() {
  const state = useAsync(() => api.get('/admin/plans.php'), []);
  const [adding, setAdding] = useState(false);
  return (
    <>
      <PageHeader
        title="Umumiy tariflar"
        subtitle="Oddiy, Pro, Premium va Max — narx, imkoniyat va limitlar mini ilova hamda saytdagi tariflar bilan bir xil"
        actions={<Button icon="plus" onClick={() => setAdding(true)}>Yangi tarif</Button>}
      />
      <AsyncView state={state}>
        {({ plans = [], botTariffs = [], limitsTable = true }) => (
          <div className="stack-lg">
            {!limitsTable && (
              <Card><span className="muted">plan_limits jadvali topilmadi — limitlar saqlanmaydi. Migratsiyani qo‘llang.</span></Card>
            )}
            <div className="grid-2">
              {plans.map((p) => <PlanForm key={p.id} plan={p} botTariffs={botTariffs} onSaved={state.reload} />)}
            </div>
          </div>
        )}
      </AsyncView>
      <NewPlan open={adding} onClose={() => setAdding(false)} onCreated={() => { setAdding(false); state.reload(); }} />
    </>
  );
}

const FLAGS = [
  ['token_yangila', 'Bot tokenini almashtirishga ruxsat'],
  ['otkazish', 'Bot egaligini boshqa foydalanuvchiga o‘tkazishga ruxsat'],
  ['chat_rasm', 'Chatda rasm yuborishga ruxsat'],
];

const LIMITS = [
  ['max_bots', 'Botlar soni', '0 = cheksiz'],
  ['monthly_messages', 'Xabarlar / oy', '0 = cheksiz'],
  ['max_bot_users', 'Bot foydalanuvchilari (har bot)', '0 = cheksiz'],
  ['max_members', 'Jamoa a’zolari', '0 = cheksiz'],
  ['max_api_keys', 'API kalitlar', '0 = cheksiz'],
];

function toForm(plan) {
  const all = plan.chegirma_tariflar === '*';
  return {
    nomi: plan.nomi,
    narxi: String(plan.narxi),
    muddat_kun: plan.muddat_kun,
    chegirma: plan.chegirma,
    chegirma_all: all,
    chegirma_list: all ? [] : [...(plan.chegirma_tariflar || [])],
    referal_bonus_foiz: plan.referal_bonus_foiz,
    bot_bonus_kun: plan.bot_bonus_kun,
    ai_limit: plan.ai_limit,
    otkazish: !!plan.otkazish,
    chat_rasm: !!plan.chat_rasm,
    token_yangila: !!plan.token_yangila,
    max_bots: plan.limits?.max_bots ?? 0,
    monthly_messages: plan.limits?.monthly_messages ?? 0,
    max_bot_users: plan.limits?.max_bot_users ?? 0,
    max_members: plan.limits?.max_members ?? 0,
    max_api_keys: plan.limits?.max_api_keys ?? 0,
    allowed_templates: plan.limits?.allowed_templates || '*',
  };
}

function PlanForm({ plan, botTariffs, onSaved }) {
  const toast = useToast();
  const confirm = useConfirm();
  const initial = useMemo(() => toForm(plan), [plan]);
  const [form, setForm] = useState(initial);
  useEffect(() => { setForm(initial); }, [initial]);
  const dirty = !sameForm(form, initial);
  useUnsavedWarning(dirty);
  const [busy, setBusy] = useState(false);
  const free = plan.kalit === 'oddiy';
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleTariff = (kalit, on) => setForm((f) => ({
    ...f,
    chegirma_list: on ? [...new Set([...f.chegirma_list, kalit])] : f.chegirma_list.filter((x) => x !== kalit),
  }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/admin/plans.php', {
        action: 'save_plan',
        id: plan.id,
        nomi: form.nomi,
        narxi: form.narxi,
        muddat_kun: form.muddat_kun,
        chegirma: form.chegirma,
        chegirma_tariflar: form.chegirma_all ? '*' : form.chegirma_list.join(','),
        referal_bonus_foiz: form.referal_bonus_foiz,
        bot_bonus_kun: form.bot_bonus_kun,
        ai_limit: form.ai_limit,
        otkazish: form.otkazish,
        chat_rasm: form.chat_rasm,
        token_yangila: form.token_yangila,
        limits: {
          max_bots: form.max_bots,
          monthly_messages: form.monthly_messages,
          max_bot_users: form.max_bot_users,
          max_members: form.max_members,
          max_api_keys: form.max_api_keys,
          allowed_templates: form.allowed_templates,
        },
      });
      toast.success(r?.message || `${form.nomi} tarifi saqlandi.`);
      onSaved();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirm({ title: 'Tarifni o‘chirish', message: `“${plan.nomi}” tarifi o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`, confirmText: 'O‘chirish' }))) return;
    try {
      const r = await api.post('/admin/plans.php', { action: 'delete_plan', id: plan.id });
      toast.success(r?.message || 'Tarif o‘chirildi.');
      onSaved();
    } catch (err) {
      toast.error(errMsg(err));
    }
  }

  return (
    <Card
      title={`${plan.nomi} tarifi`}
      className={dirty ? 'is-dirty' : ''}
      actions={(
        <>
          {dirty && <Badge tone="warning">Saqlanmagan</Badge>}
          <Badge tone="neutral">{plan.users} ta faol</Badge>
          <span className="muted small">{free ? 'Bepul' : `${formatMoney(form.narxi)} / ${form.muddat_kun} kun`}</span>
        </>
      )}
    >
      <form className="stack" onSubmit={submit}>
        <div className="form-grid">
          <Field label="Nomi"><Input value={form.nomi} onChange={set('nomi')} maxLength={40} /></Field>
          <Field label="Narxi (so‘m)"><Input value={form.narxi} onChange={set('narxi')} inputMode="numeric" disabled={free} /></Field>
          <Field label="Muddat (kun)"><Input type="number" min={1} value={form.muddat_kun} onChange={set('muddat_kun')} disabled={free} /></Field>
        </div>

        <h4 className="section-title">Limitlar</h4>
        <div className="form-grid">
          {LIMITS.map(([k, label, hint]) => (
            <Field key={k} label={label} hint={hint}><Input type="number" min={0} value={form[k]} onChange={set(k)} /></Field>
          ))}
          <Field label="Ruxsat etilgan shablonlar" hint="* = hammasi, yoki vergul bilan: anime,starska">
            <Input value={form.allowed_templates} onChange={set('allowed_templates')} />
          </Field>
        </div>

        {!free && (
          <>
            <h4 className="section-title">Imtiyozlar</h4>
            <div className="form-grid">
              <Field label="Bot tariflariga chegirma (%)"><Input type="number" min={0} max={90} value={form.chegirma} onChange={set('chegirma')} /></Field>
              <Field label="Referal bonus (+%)"><Input type="number" min={0} value={form.referal_bonus_foiz} onChange={set('referal_bonus_foiz')} /></Field>
              <Field label="Yangi botga bonus kunlar"><Input type="number" min={0} max={365} value={form.bot_bonus_kun} onChange={set('bot_bonus_kun')} /></Field>
              <Field label="AI so‘rovlar (oyiga)" hint="0 = standart limit"><Input type="number" min={0} value={form.ai_limit} onChange={set('ai_limit')} /></Field>
            </div>
            <div className="stack-sm">
              <Switch
                checked={form.chegirma_all}
                onChange={(v) => setForm((f) => ({ ...f, chegirma_all: v }))}
                label="Chegirma barcha bot tariflariga amal qiladi"
              />
              {!form.chegirma_all && (
                <div className="stack-sm" style={{ paddingLeft: 8 }}>
                  {botTariffs.map((t) => (
                    <Switch
                      key={t.kalit}
                      checked={form.chegirma_list.includes(t.kalit)}
                      onChange={(v) => toggleTariff(t.kalit, v)}
                      label={t.nomi}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <div className="stack-sm">
          {FLAGS.map(([k, label]) => (
            <Switch key={k} checked={form[k]} onChange={(v) => setForm((f) => ({ ...f, [k]: v }))} label={label} />
          ))}
        </div>

        <div className="row gap-sm">
          <Button type="submit" loading={busy} disabled={!dirty}>Saqlash</Button>
          {dirty && <Button variant="ghost" onClick={() => setForm(initial)}>Bekor qilish</Button>}
          {!plan.protected && <Button variant="ghost" icon="trash" onClick={remove}>O‘chirish</Button>}
        </div>
      </form>
    </Card>
  );
}

function NewPlan({ open, onClose, onCreated }) {
  const toast = useToast();
  const [kalit, setKalit] = useState('');
  const [nomi, setNomi] = useState('');
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const r = await api.post('/admin/plans.php', { action: 'create_plan', kalit, nomi });
      toast.success(r?.message || 'Tarif qo‘shildi.');
      setKalit(''); setNomi('');
      onCreated();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title="Yangi tarif"
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Bekor qilish</Button>
          <Button onClick={create} loading={busy} disabled={!kalit || !nomi}>Qo‘shish</Button>
        </>
      )}
    >
      <div className="stack">
        <Field label="Nomi" hint="Foydalanuvchi ko‘radigan nom, masalan: Biznes">
          <Input value={nomi} onChange={(e) => setNomi(e.target.value)} maxLength={40} />
        </Field>
        <Field label="Kalit" hint="Lotin harf bilan boshlanadi: a-z, 0-9, _ (2–20 belgi). Keyin o‘zgartirib bo‘lmaydi.">
          <Input value={kalit} onChange={(e) => setKalit(e.target.value.toLowerCase())} maxLength={20} />
        </Field>
        <span className="muted small">Yangi tarif 0 so‘m va imtiyozsiz qo‘shiladi, limitlari «Pro» dan nusxalanadi. Keyin kartada sozlaysiz.</span>
      </div>
    </Modal>
  );
}

/** Formani server qiymati bilan solishtirish ("5000" va 5000 bir xil deb hisoblanadi) */
function sameForm(a, b) {
  const n = (v) => (typeof v === 'boolean' || v === null || v === undefined ? v : typeof v === 'object' ? JSON.stringify(v) : String(v).trim());
  return Object.keys(b).every((k) => n(a[k]) === n(b[k]));
}
