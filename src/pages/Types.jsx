import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg } from '../lib/format';
import { AsyncView, Button, Card, EmptyState, Input, PageHeader, SearchInput, Select, useConfirm, useToast } from '../components/ui';
import { norm } from '../lib/format';

export default function Types() {
  const toast = useToast();
  const confirm = useConfirm();
  const state = useAsync(() => api.get('/admin/turlar.php'), []);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [bq, setBq] = useState('');

  async function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const r = await api.post('/admin/turlar.php', { amal: 'yaratish', nomi: name.trim() });
      toast.success(r?.message || 'Tur qo‘shildi.');
      setName('');
      state.reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(c) {
    if (!(await confirm({ title: 'Turni o‘chirish', message: `“${c.nomi}” turi o‘chirilsinmi?`, confirmText: 'O‘chirish' }))) return;
    try { await api.post('/admin/turlar.php', { amal: 'ochirish', id: c.id }); toast.success('O‘chirildi.'); state.reload(); } catch (err) { toast.error(errMsg(err)); }
  }

  async function assign(bot, tur) {
    try { await api.post('/admin/turlar.php', { amal: 'biriktir', bot: bot.kod, tur }); toast.success('Saqlandi.'); state.reload(); } catch (err) { toast.error(errMsg(err)); }
  }

  return (
    <>
      <PageHeader title="Bot turlari" subtitle="Turlar foydalanuvchilar uchun toifa (filtr) sifatida ko‘rinadi" />
      <AsyncView state={state}>
        {({ categories = [], bots = [] }) => (
          <div className="stack-lg">
            <Card title="Turlar">
              <form className="row gap-sm" onSubmit={create}>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Yangi tur nomi" aria-label="Yangi tur nomi" />
                <Button type="submit" icon="plus" loading={busy} disabled={!name.trim()}>Qo‘shish</Button>
              </form>
              <div className="chips mt">
                {categories.length === 0 && <span className="muted small">Hali tur qo‘shilmagan.</span>}
                {categories.map((c) => (
                  <span key={c.id} className="chip">
                    {c.nomi}
                    <span className="chip-count">{bots.filter((b) => b.tur === c.nomi).length}</span>
                    <button type="button" className="chip-x" onClick={() => remove(c)} aria-label={`${c.nomi} turini o‘chirish`}>×</button>
                  </span>
                ))}
              </div>
            </Card>

            <Card title="Botlar va ularning turi" padded={false} actions={bots.length > 6 ? <SearchInput value={bq} onChange={setBq} placeholder="Bot qidirish…" /> : null}>
              {bots.filter((b) => !bq.trim() || norm(b.nomi).includes(norm(bq.trim()))).length === 0 ? (
                <EmptyState icon="shapes" title="Botlar topilmadi" />
              ) : (
                <ul className="list">
                  {bots.filter((b) => !bq.trim() || norm(b.nomi).includes(norm(bq.trim()))).map((b) => (
                    <li key={b.kod} className="list-row">
                      <span className="grow strong">{b.nomi}</span>
                      <Select className="w-select" value={b.tur} onChange={(e) => assign(b, e.target.value)} aria-label={`${b.nomi} turi`}>
                        <option value="Umumiy">Umumiy</option>
                        {categories.map((c) => <option key={c.id} value={c.nomi}>{c.nomi}</option>)}
                      </Select>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </AsyncView>
    </>
  );
}
