import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useInterval } from '../lib/hooks';
import { errMsg, formatMoney, norm } from '../lib/format';
import { useBadges } from '../context/BadgesContext';
import Icon from '../components/Icon';
import {
  AsyncView, Badge, Button, Card, DataTable, EmptyState, Field, IdTag, Input, Modal, PageHeader, RefreshButton, SearchInput, Tabs, Textarea,
  UpdatedAt, useToast,
} from '../components/ui';

const STATUS_FILTERS = [
  ['pending', 'Kutilmoqda'],
  ['approved', 'Qabul qilingan'],
  ['paid', 'To‘langan'],
  ['delivered', 'Yetkazilgan'],
  ['rejected', 'Rad etilgan'],
  ['all', 'Hammasi'],
];

const REPLY_TEMPLATES = {
  approve: [
    'So‘rovingiz qabul qilindi. Bot narxini to‘laganingizdan so‘ng ishni boshlaymiz.',
    'Assalomu alaykum! Talablaringizni ko‘rib chiqdik, bot tayyorlashga tayyormiz.',
  ],
  reject: [
    'Afsuski, bu turdagi botni hozircha tayyorlay olmaymiz.',
    'So‘rovda ma’lumot yetarli emas. Iltimos, batafsilroq yozib qayta yuboring.',
  ],
  deliver: [
    'Botingiz tayyor va hisobingizga qo‘shildi. Rahmat!',
  ],
};

const STATUS = {
  pending: ['Kutilmoqda', 'warning'],
  approved: ['Qabul qilindi', 'info'],
  rejected: ['Rad etildi', 'danger'],
  paid: ['To‘langan', 'accent'],
  delivered: ['Yetkazildi', 'success'],
  cancelled: ['Bekor qilindi', 'neutral'],
};

export default function Requests() {
  const state = useAsync(() => api.get('/admin/sorovlar.php'), []);
  const badges = useBadges();
  const [tab, setTab] = useState('requests');
  const [status, setStatus] = useState('pending');
  const [q, setQ] = useState('');
  const [acting, setActing] = useState(null);

  useInterval(state.reload, 60000);

  const requests = state.data?.requests || [];
  const counts = useMemo(() => {
    const c = { all: requests.length };
    for (const r of requests) c[r.status] = (c[r.status] || 0) + 1;
    return c;
  }, [requests]);
  const visible = useMemo(() => {
    const nq = norm(q.trim());
    return requests.filter((r) => (status === 'all' || r.status === status)
      && (!nq || norm(`${r.nomi} ${r.tavsif} ${r.user_id} ${r.login}`).includes(nq)));
  }, [requests, status, q]);

  return (
    <>
      <PageHeader
        title="So‘rovlar"
        subtitle="Maxsus bot so‘rovlari va egalikni o‘tkazish"
        actions={<><UpdatedAt ts={state.updatedAt} /><RefreshButton state={state} /></>}
      />
      <AsyncView state={state}>
        {({ transfers = [] }) => (
          <div className="stack">
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                ['requests', 'Bot so‘rovlari', counts.pending || null],
                ['transfers', 'Egalik o‘tkazish', transfers.length || null, 'muted'],
              ]}
            />
            {tab === 'requests' ? (
              <>
                <div className="toolbar">
                  <Tabs value={status} onChange={setStatus} items={STATUS_FILTERS.map(([k, l]) => [k, l, counts[k] || null, k === 'pending' ? undefined : 'muted'])} />
                  <SearchInput value={q} onChange={setQ} placeholder="Nomi, tavsif yoki foydalanuvchi…" className="grow" />
                </div>
                {visible.length === 0 ? (
                  <Card>
                    <EmptyState
                      icon={status === 'pending' ? 'check' : 'inbox'}
                      title={status === 'pending' && !q ? 'Kutilayotgan so‘rov yo‘q' : 'So‘rov topilmadi'}
                      body={status === 'pending' && !q ? 'Hammasi ko‘rib chiqilgan.' : undefined}
                    />
                  </Card>
                ) : (
                  <div className="stack">
                    {visible.map((r) => <RequestCard key={r.id} r={r} onAct={(mode) => setActing({ id: r.id, mode, r })} />)}
                  </div>
                )}
              </>
            ) : (
              <Card padded={false}>
                <DataTable
                  rows={transfers}
                  csvName="egalik-otkazish"
                  search={(t) => `${t.bot_user} ${t.user_id} ${t.yangi_egasi_id} ${t.status}`}
                  searchPlaceholder="Bot yoki ID bo‘yicha…"
                  empty={<EmptyState title="Hozircha o‘tkazishlar yo‘q" />}
                  columns={[
                    { key: 'bot_user', label: 'Bot', render: (t) => <span className="strong">@{t.bot_user}</span> },
                    { key: 'user_id', label: 'Kimdan', render: (t) => <IdTag id={t.user_id} /> },
                    { key: 'yangi_egasi_id', label: 'Kimga', render: (t) => <IdTag id={t.yangi_egasi_id} /> },
                    { key: 'status', label: 'Holat', render: (t) => <Badge tone={STATUS[t.status]?.[1] || 'neutral'}>{STATUS[t.status]?.[0] || t.status}</Badge> },
                    { key: 'sana', label: 'Sana', render: (t) => <span className="muted nowrap">{t.sana}</span> },
                  ]}
                />
              </Card>
            )}

            <ActionModal acting={acting} onClose={() => setActing(null)} onDone={() => { setActing(null); state.reload(); badges.refresh(); }} />
          </div>
        )}
      </AsyncView>
    </>
  );
}

function RequestCard({ r, onAct }) {
  const [label, tone] = STATUS[r.status] || [r.status_nomi || r.status, 'neutral'];
  return (
    <Card>
      <div className="row-between">
        <h3 className="item-title">{r.nomi}</h3>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {r.tavsif && <p className="item-text">{r.tavsif}</p>}
      <div className="muted small row wrap gap-xs">
        <span>Foydalanuvchi:</span> <IdTag id={r.user_id} />{r.login ? <span>({r.login})</span> : null}
        <span>· {r.sana}</span>
        {r.pul_miqdori ? <span>· <b>{formatMoney(r.pul_miqdori)}</b></span> : null}
      </div>
      {r.admin_javob && <div className="note small"><b>Javob:</b> {r.admin_javob}</div>}
      <div className="row gap-sm mt wrap">
        {r.status === 'pending' && (
          <>
            <Button size="sm" icon="check" onClick={() => onAct('approve')}>Qabul qilish</Button>
            <Button size="sm" variant="danger-soft" icon="x" onClick={() => onAct('reject')}>Rad etish</Button>
          </>
        )}
        {r.status === 'paid' && <Button size="sm" icon="check" onClick={() => onAct('deliver')}>Yetkazildi deb belgilash</Button>}
        <Link className="btn btn-ghost btn-sm" to={`/chat/${r.user_id}`}><Icon name="chat" size={15} />Chat</Link>
      </div>
    </Card>
  );
}

function ActionModal({ acting, onClose, onDone }) {
  const toast = useToast();
  const [javob, setJavob] = useState('');
  const [pul, setPul] = useState('');
  const [busy, setBusy] = useState(false);
  const mode = acting?.mode;

  const titles = { approve: 'So‘rovni qabul qilish', reject: 'So‘rovni rad etish', deliver: 'Yetkazildi deb belgilash' };

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'deliver') {
        await api.post('/admin/sorovlar.php', { amal: 'yetkazildi', id: acting.id, izoh: javob });
      } else {
        await api.post('/admin/sorovlar.php', { amal: 'javob', id: acting.id, status: mode === 'approve' ? 'approved' : 'rejected', javob, pul });
      }
      toast.success('Saqlandi.');
      setJavob('');
      setPul('');
      onDone();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={!!acting}
      onClose={onClose}
      title={titles[mode] || ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Bekor qilish</Button>
          <Button type="submit" form="request-action-form" loading={busy}>Yuborish</Button>
        </>
      }
    >
      <form id="request-action-form" className="stack" onSubmit={submit}>
        {acting?.r && <div className="note small"><b>{acting.r.nomi}</b>{acting.r.tavsif ? ` — ${acting.r.tavsif.slice(0, 160)}${acting.r.tavsif.length > 160 ? '…' : ''}` : ''}</div>}
        {mode === 'approve' && (
          <Field label="Bot narxi (so‘m)">
            <Input value={pul} onChange={(e) => setPul(e.target.value)} inputMode="numeric" required />
          </Field>
        )}
        <Field label={mode === 'reject' ? 'Rad etish sababi (ixtiyoriy)' : 'Foydalanuvchiga xabar'}>
          <Textarea value={javob} onChange={(e) => setJavob(e.target.value)} rows={3} required={mode === 'approve'} />
        </Field>
        {(REPLY_TEMPLATES[mode] || []).length > 0 && (
          <div className="chips">
            {REPLY_TEMPLATES[mode].map((t) => (
              <button key={t} type="button" className="chip chip-btn" onClick={() => setJavob(t)} title={t}>{t.length > 48 ? `${t.slice(0, 48)}…` : t}</button>
            ))}
          </div>
        )}
      </form>
    </Modal>
  );
}
