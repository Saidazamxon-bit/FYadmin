import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg } from '../lib/format';
import { Alert, AsyncView, Badge, Button, Card, Field, IconButton, Input, PageHeader, Switch, useConfirm, useToast } from '../components/ui';

const SOURCES = { db: 'Baza', env: 'Server (env)', none: 'Kalit yo‘q' };

export default function AI() {
  const toast = useToast();
  const state = useAsync(() => api.get('/admin/ai.php'), []);
  const [pricing, setPricing] = useState({ base: '', mult: '' });
  const [savingPrice, setSavingPrice] = useState(false);

  useEffect(() => {
    const p = state.data?.pricing;
    if (p) setPricing({ base: String(p.flowBase), mult: String(p.flowMult) });
  }, [state.data?.pricing?.flowBase, state.data?.pricing?.flowMult]); // eslint-disable-line react-hooks/exhaustive-deps

  const setProviders = (providers) => state.setData((d) => ({ ...d, providers }));

  async function move(i, dir) {
    const order = state.data.providers.map((p) => p.provider);
    [order[i], order[i + dir]] = [order[i + dir], order[i]];
    try {
      const r = await api.post('/admin/ai.php', { amal: 'tartib', provider: order[0], order });
      setProviders(r.providers);
    } catch (e) { toast.error(errMsg(e)); }
  }

  async function savePricing() {
    setSavingPrice(true);
    try {
      await api.post('/admin/ai.php', { amal: 'sozlama', flowBase: Number(pricing.base), flowMult: Number(pricing.mult) });
      toast.success('Narxlash saqlandi.');
    } catch (e) { toast.error(errMsg(e)); } finally { setSavingPrice(false); }
  }

  return (
    <>
      <PageHeader title="AI sozlamalari" subtitle="Provayderlar, kalitlar va ustuvorlik tartibi" />
      <AsyncView state={state}>
        {({ providers = [], usageToday }) => (
          <div className="stack-lg ai-wrap">
            <Alert tone="info">Bugun AI so‘rovlari soni: <b>{usageToday ?? 0}</b></Alert>
            {providers.map((p, i) => (
              <Provider
                key={p.provider}
                p={p}
                first={i === 0}
                last={i === providers.length - 1}
                onMove={(d) => move(i, d)}
                onChange={setProviders}
              />
            ))}
            <Card title="Narxlash (Flow)">
              <p className="muted small mb">Flow bot yaratish narxi: asosiy narx × koeffitsiyent.</p>
              <div className="form-grid">
                <Field label="Asosiy narx"><Input type="number" min="0" value={pricing.base} onChange={(e) => setPricing((x) => ({ ...x, base: e.target.value }))} /></Field>
                <Field label="Koeffitsiyent (0.1–20)"><Input type="number" step="0.1" min="0.1" max="20" value={pricing.mult} onChange={(e) => setPricing((x) => ({ ...x, mult: e.target.value }))} /></Field>
              </div>
              <div className="mt"><Button onClick={savePricing} loading={savingPrice}>Saqlash</Button></div>
            </Card>
          </div>
        )}
      </AsyncView>
    </>
  );
}

function Provider({ p, first, last, onMove, onChange }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [model, setModel] = useState(p.model);
  const [enabled, setEnabled] = useState(p.enabled);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState('');
  const [test, setTest] = useState(null);

  async function call(amal, extra = {}, label = amal) {
    setBusy(label);
    try {
      const r = await api.post('/admin/ai.php', { amal, provider: p.provider, ...extra });
      if (amal === 'test') setTest(r);
      else { onChange(r.providers); toast.success('Saqlandi.'); }
      return r;
    } catch (e) {
      toast.error(errMsg(e));
      return null;
    } finally {
      setBusy('');
    }
  }

  async function addKey(e) {
    e.preventDefault();
    if (!key.trim()) return;
    const r = await call('kalit_qosh', { key: key.trim() }, 'add');
    if (r) setKey('');
  }

  async function removeKey(k) {
    if (await confirm({ title: 'Kalitni o‘chirish', message: 'Bu API kalit o‘chirilsinmi?', confirmText: 'O‘chirish' })) {
      call('kalit_ochir', { index: k.index }, `del${k.index}`);
    }
  }

  return (
    <Card
      title={`${p.order}. ${p.label}`}
      actions={
        <>
          <Badge tone={p.source === 'none' ? 'neutral' : 'success'}>{SOURCES[p.source] || p.source}</Badge>
          {p.source === 'env' && <Badge>{p.envKeyCount} ta kalit</Badge>}
          <IconButton icon="up" label="Yuqoriga" disabled={first} onClick={() => onMove(-1)} />
          <IconButton icon="down" label="Pastga" disabled={last} onClick={() => onMove(1)} />
          <Button size="sm" variant="secondary" icon="flask" loading={busy === 'test'} onClick={() => call('test', {}, 'test')}>Sinash</Button>
        </>
      }
    >
      <div className="stack">
        {test && (
          <Alert tone={test.ok ? 'success' : 'danger'} onClose={() => setTest(null)}>
            {test.ok ? `Ishlayapti (${test.ms} ms)` : `Xato: ${test.error || 'noma’lum'}`}
          </Alert>
        )}

        <Switch checked={enabled} onChange={setEnabled} label="Yoqilgan" />

        <Field label={<>Model · hozir: <b>{p.effectiveModel}</b></>}>
          <div className="row gap-sm">
            <Input className="mono" value={model} onChange={(e) => setModel(e.target.value)} placeholder={p.envModel || p.defaultModel} />
            <Button loading={busy === 'saqlash'} onClick={() => call('saqlash', { model, enabled }, 'saqlash')}>Saqlash</Button>
          </div>
        </Field>

        <div>
          <div className="field-label">API kalitlar</div>
          {p.keys.length === 0 && <p className="muted small">Bazada kalit yo‘q.</p>}
          <ul className="list list-flush">
            {p.keys.map((k) => (
              <li key={k.index} className="list-row">
                <span className="grow mono">{k.masked}</span>
                <IconButton icon="trash" label="Kalitni o‘chirish" disabled={busy === `del${k.index}`} onClick={() => removeKey(k)} />
              </li>
            ))}
          </ul>
          <form className="row gap-sm mt" onSubmit={addKey}>
            <Input className="mono" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Yangi API kalit" aria-label="Yangi API kalit" />
            <Button type="submit" variant="secondary" icon="plus" loading={busy === 'add'} disabled={!key.trim()}>Qo‘shish</Button>
          </form>
        </div>
      </div>
    </Card>
  );
}
