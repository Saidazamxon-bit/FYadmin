import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useTitle } from '../lib/hooks';
import { formatDate, formatMoney, formatNumber, timeAgo } from '../lib/format';
import { PAY_SOURCE, useAction, userName } from '../lib/admin';
import FormModal from '../components/FormModal';
import Icon from '../components/Icon';
import { BotHolat } from './Bots';
import { ActionTile, AuditCard } from './BotDetail';
import { PayStatus } from './Payments';
import {
  Alert, AsyncView, Badge, Card, CopyButton, DataTable, EmptyState, Field, IdTag, Input, KV, PageHeader, RefreshButton, Select, StatCard, StatGrid, Switch, Tabs, Textarea,
} from '../components/ui';

const EP = '/admin/x_users.php';

// Ko'rsatilmaydigan yoki alohida chiqariladigan maydonlar
const SKIP = new Set(['user_id', 'ism', 'login', 'pul', 'tarif', 'tarif_muddat', 'ban', 'blocked', 'has_password', 'email', 'tg_username', 'id']);

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const state = useAsync(() => api.get(`${EP}?id=${encodeURIComponent(id)}`), [id]);
  const [run, busy] = useAction();
  const [tab, setTab] = useState('bots');
  const [modal, setModal] = useState(null);
  const [f, setF] = useState({});
  const [newPass, setNewPass] = useState(null);
  useTitle(state.data ? userName(state.data.user) : `Foydalanuvchi ${id}`);

  const open = (key, init = {}) => { setF({ xabar_yubor: true, ...init }); setModal(key); };
  const close = () => setModal(null);
  const act = async (amal, body = {}) => {
    const res = await run(amal, EP, { user_id: id, amal, ...body });
    if (res) { close(); state.reload(); }
    return res;
  };

  return (
    <div className="stack-lg">
      <AsyncView state={state} rows={8}>
        {(d) => {
          const u = d.user;
          const extra = Object.entries(u).filter(([k, v]) => !SKIP.has(k) && v !== null && v !== '' && typeof v !== 'object');
          const fin = d.finance || {};
          const paidSum = fin.deposited ?? d.payments.filter((p) => Number(p.credited) === 1).reduce((a, p) => a + Number(p.amount || 0), 0);
          const activeBots = d.bots.filter((b) => b.holat === 'active').length;
          return (
            <>
              <PageHeader
                title={<span className="row gap-sm"><Link to="/foydalanuvchilar" className="link-plain muted"><Icon name="left" size={18} /></Link>{userName(u)}{u.blocked ? <Badge tone="danger">Bloklangan</Badge> : null}</span>}
                subtitle={<span className="row gap-sm wrap">Telegram ID: <IdTag id={u.user_id} />{u.login && <span>· login: <b>{u.login}</b></span>}</span>}
                actions={<><Link className="btn btn-secondary btn-md" to={`/chat/${u.user_id}`}><Icon name="chat" size={17} /> <span className="hide-sm">Chat</span></Link><RefreshButton state={state} /></>}
              />

              {newPass && (
                <Alert tone="success" onClose={() => setNewPass(null)}>
                  Yangi parol: <b className="mono">{newPass}</b> <CopyButton value={newPass} /> — foydalanuvchiga yetkazing. Bu oynani yopgach qayta ko‘rsatilmaydi.
                </Alert>
              )}

              <StatGrid>
                <StatCard icon="wallet" label="Balans" value={formatMoney(u.pul)} tone={Number(u.pul) < 0 ? 'danger' : undefined} hint={fin.balance_days != null ? `~${formatNumber(fin.balance_days)} kunga yetadi` : undefined} />
                <StatCard icon="crown" label="Tarif" value={d.plan?.nomi || u.tarif || 'Oddiy'} hint={u.tarif_muddat ? `${formatDate(u.tarif_muddat).slice(0, 10)} gacha` : undefined} />
                <StatCard icon="trend" label="Jami to‘ldirgan" tone="success" value={formatMoney(paidSum)} hint={`${formatNumber(fin.deposit_count ?? 0)} ta to‘lov${fin.last_paid ? ` · oxirgi ${timeAgo(fin.last_paid)}` : ''}`} />
                <StatCard icon="zap" label={fin.spent_exact ? 'Sarflagan' : 'Sarflagan (taxminiy)'} value={formatMoney(fin.spent ?? 0)} hint={fin.spent_exact ? 'balans tarixidan' : 'to‘ldirgan − hozirgi balans'} />
                <StatCard icon="bot" label="Botlar" value={`${activeBots} / ${d.bots.length}`} hint="faol / jami" />
                <StatCard icon="clock" label="Botlar xarajati" value={`${formatMoney(fin.bots_daily ?? 0)} / kun`} hint={`~${formatMoney(fin.bots_monthly ?? 0)} / oy`} />
              </StatGrid>

              <Card title="Amallar">
                <div className="quick-grid">
                  <ActionTile icon="wallet" title="Balansni o‘zgartirish" hint="Qo‘shish / ayirish / o‘rnatish" onClick={() => open('balans', { mode: 'add', summa: '', sabab: '' })} />
                  <ActionTile icon="crown" title="Tarif berish" hint={d.plan?.nomi || 'Oddiy'} onClick={() => open('tarif', { kalit: d.plans.find((p) => p.kalit !== 'oddiy')?.kalit || 'oddiy', kun: 30, qoshish: true })} />
                  <ActionTile icon="send" title="Xabar yuborish" hint="Telegram + chat" onClick={() => open('xabar', { matn: '' })} />
                  <ActionTile icon="edit" title="Ma’lumotlarni tahrirlash" hint="Ism, login, email" onClick={() => open('tahrir', { ism: u.ism || '', login: u.login || '', tg_username: u.tg_username || '', email: u.email || '' })} />
                  <ActionTile icon="shield" title="Parolni tiklash" hint="Yangi parol yaratiladi" onClick={() => open('parol_tikla')} />
                  {u.blocked
                    ? <ActionTile icon="check" title="Blokdan chiqarish" hint="Kirishga ruxsat" onClick={() => open('blokdan_chiqar')} />
                    : <ActionTile icon="ban" title="Bloklash" hint="Platformaga kira olmaydi" danger onClick={() => open('blok', { sabab: '' })} />}
                  <ActionTile icon="trash" title="O‘chirish" hint={d.bots.length ? 'Avval botlarini o‘chiring' : 'Qaytarib bo‘lmaydi'} danger disabled={d.bots.length > 0} onClick={() => open('ochir', { tasdiq: '' })} />
                </div>
              </Card>

              <div className="grid-2">
                <Card title="Profil">
                  <KV items={[
                    ['Ism', u.ism],
                    ['Login', u.login],
                    ['Telegram username', u.tg_username ? <a className="link" href={`https://t.me/${String(u.tg_username).replace(/^@/, '')}`} target="_blank" rel="noreferrer">@{String(u.tg_username).replace(/^@/, '')}</a> : null],
                    ['Email', u.email],
                    ['Tarif muddati', u.tarif_muddat ? formatDate(u.tarif_muddat) : null],
                    ['Taklif qilgan', d.referrals.referrer ? <Link className="link" to={`/foydalanuvchilar/${d.referrals.referrer}`}>{d.referrals.referrer}</Link> : null],
                    ['Taklif qilganlari', formatNumber(d.referrals.count)],
                  ]} />
                  {extra.length > 0 && (
                    <details className="mt"><summary className="muted small" style={{ cursor: 'pointer' }}>Texnik maydonlar ({extra.length})</summary>
                      <KV items={extra.slice(0, 30).map(([k, v]) => [k, /sana|vaqt|_at$|date/i.test(k) ? formatDate(v) : String(v)])} />
                    </details>
                  )}
                </Card>
                <AuditCard items={d.audit} />
              </div>

              <Card padded={false}>
                <div className="card-pad">
                  <Tabs value={tab} onChange={setTab} items={[
                    ['bots', 'Botlar', d.bots.length],
                    ['payments', 'To‘lovlar', d.payments.length],
                    ['referrals', 'Referallar', d.referrals.count],
                    ['promos', 'Promokodlar', d.promos.length],
                    ['ledger', 'Balans tarixi', d.ledger.length],
                  ]} />
                </div>
                {tab === 'bots' && (d.bots.length === 0 ? <EmptyState icon="bot" title="Botlari yo‘q" /> : (
                  <DataTable rows={d.bots} rowKey="id" onRowClick={(b) => navigate(`/botlar/${encodeURIComponent(b.useri)}`)} columns={[
                    { key: 'useri', label: 'Bot', render: (b) => <b>@{b.useri}</b> },
                    { key: 'turi', label: 'Turi', render: (b) => <span className="chip">{b.turi || '—'}</span> },
                    { key: 'kun', label: 'Qolgan', align: 'right', render: (b) => `${b.kun} kun` },
                    { key: 'narxi', label: 'Narx/kun', align: 'right', render: (b) => formatMoney(b.narxi) },
                    { key: 'spent_est', label: 'Sarfi (taxm.)', align: 'right', render: (b) => <span title={`${b.days_running ?? 0} kun`}>{formatMoney(b.spent_est ?? 0)}</span> },
                    { key: 'holat', label: 'Holat', render: (b) => <BotHolat bot={b} /> },
                  ]} />
                ))}
                {tab === 'payments' && (
                  <DataTable rows={d.payments} rowKey={(p) => `${p.source}-${p.id}`} csvName={`tolovlar-${id}`} empty={<EmptyState icon="card" title="To‘lovlar yo‘q" />} columns={[
                    { key: 'created_at', label: 'Sana', render: (p) => <span className="nowrap">{formatDate(p.created_at)}</span> },
                    { key: 'source', label: 'Manba', render: (p) => PAY_SOURCE[p.source] || p.source },
                    { key: 'amount', label: 'Summa', align: 'right', render: (p) => <b className="nowrap">{formatMoney(p.amount)}</b> },
                    { key: 'status', label: 'Holat', render: (p) => <PayStatus p={p} /> },
                    { key: 'note', label: 'Izoh', render: (p) => <span className="muted small">{p.ref} {p.note}</span> },
                  ]} />
                )}
                {tab === 'referrals' && (
                  <DataTable rows={d.referrals.list} rowKey="user_id" onRowClick={(r) => navigate(`/foydalanuvchilar/${r.user_id}`)} empty={<EmptyState icon="users" title="Taklif qilganlari yo‘q" />} columns={[
                    { key: 'user_id', label: 'Telegram ID', render: (r) => <IdTag id={r.user_id} /> },
                    { key: 'ism', label: 'Ism', render: (r) => r.ism || r.login || '—' },
                    { key: 'sana', label: 'Sana', render: (r) => formatDate(r.sana) },
                  ]} />
                )}
                {tab === 'promos' && (
                  <DataTable rows={d.promos} rowKey={(p, i) => `${p.kod}-${p.sana}-${i}`} empty={<EmptyState icon="ticket" title="Promokod ishlatmagan" />} columns={[
                    { key: 'kod', label: 'Kod', render: (p) => <span className="mono">{p.kod || '—'}</span> },
                    { key: 'sana', label: 'Sana', render: (p) => formatDate(p.sana) },
                  ]} />
                )}
                {tab === 'ledger' && (d.ledger.length === 0 ? <EmptyState icon="wallet" title="Balans tarixi topilmadi" body="Hostingda balans audit jadvali bo‘lmasa bu bo‘lim bo‘sh bo‘ladi." /> : (
                  <DataTable rows={d.ledger} rowKey={(r, i) => r.id ?? i} csvName={`balans-${id}`} columns={Object.keys(d.ledger[0]).filter((k) => k !== 'user_id').slice(0, 7).map((k) => ({
                    key: k, label: k, render: (r) => (/sana|vaqt|_at$|date/i.test(k) ? formatDate(r[k]) : String(r[k] ?? '—')),
                  }))} />
                ))}
              </Card>
            </>
          );
        }}
      </AsyncView>

      {/* ------------------------------ modallar ------------------------------ */}
      <FormModal open={modal === 'balans'} onClose={close} busy={!!busy} title="Balansni o‘zgartirish" disabled={f.mode !== 'set' && !(Number(f.summa) > 0)}
        onSubmit={() => act('balans', { mode: f.mode, summa: f.summa, sabab: f.sabab, xabar_yubor: f.xabar_yubor })}>
        <Tabs value={f.mode} onChange={(v) => setF({ ...f, mode: v })} items={[['add', 'Qo‘shish'], ['sub', 'Ayirish'], ['set', 'Aniq qiymat']]} />
        <Field label="Summa (so‘m)" hint={state.data ? `Joriy balans: ${formatMoney(state.data.user.pul)}` : undefined}>
          <Input type="number" min="0" value={f.summa ?? ''} onChange={(e) => setF({ ...f, summa: e.target.value })} autoFocus />
        </Field>
        <div className="chips">{[5000, 10000, 50000, 100000].map((n) => <button type="button" key={n} className="chip chip-btn" onClick={() => setF({ ...f, summa: n })}>{formatNumber(n)}</button>)}</div>
        <Field label="Sabab" hint="Jurnalda va foydalanuvchi xabarida ko‘rinadi"><Input value={f.sabab || ''} onChange={(e) => setF({ ...f, sabab: e.target.value })} placeholder="Masalan: to‘lov qo‘lda tasdiqlandi" /></Field>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Foydalanuvchiga xabar berish" />
      </FormModal>

      <FormModal open={modal === 'tarif'} onClose={close} busy={!!busy} title="Tarif berish" onSubmit={() => act('tarif', { kalit: f.kalit, kun: Number(f.kun), qoshish: f.qoshish, xabar_yubor: f.xabar_yubor })}>
        <Field label="Tarif">
          <Select value={f.kalit} onChange={(e) => setF({ ...f, kalit: e.target.value })}>
            <option value="oddiy">Oddiy (tarifni olib tashlash)</option>
            {(state.data?.plans || []).filter((p) => p.kalit !== 'oddiy').map((p) => <option key={p.kalit} value={p.kalit}>{p.nomi} — {formatMoney(p.narxi)} / {p.muddat_kun} kun</option>)}
          </Select>
        </Field>
        {f.kalit !== 'oddiy' && (
          <>
            <Field label="Necha kunga"><Input type="number" min="1" max="3650" value={f.kun ?? ''} onChange={(e) => setF({ ...f, kun: e.target.value })} /></Field>
            <div className="chips">{[7, 30, 90, 365].map((n) => <button type="button" key={n} className="chip chip-btn" onClick={() => setF({ ...f, kun: n })}>{n} kun</button>)}</div>
            <Switch checked={f.qoshish} onChange={(v) => setF({ ...f, qoshish: v })} label="Amaldagi muddat ustiga qo‘shish (shu tarif bo‘lsa)" />
          </>
        )}
        <Alert tone="info">Tarif bepul beriladi — balansdan pul yechilmaydi.</Alert>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Foydalanuvchiga xabar berish" />
      </FormModal>

      <FormModal open={modal === 'xabar'} onClose={close} busy={!!busy} title="Xabar yuborish" submitText="Yuborish" disabled={!String(f.matn || '').trim()} onSubmit={() => act('xabar', { matn: f.matn })}>
        <Field label="Matn" hint="Telegram orqali yuboriladi va platforma chatiga ham yoziladi"><Textarea rows={6} value={f.matn || ''} onChange={(e) => setF({ ...f, matn: e.target.value })} autoFocus /></Field>
      </FormModal>

      <FormModal open={modal === 'tahrir'} onClose={close} busy={!!busy} title="Ma’lumotlarni tahrirlash" onSubmit={() => act('tahrir', { ism: f.ism, login: f.login, tg_username: f.tg_username, email: f.email })}>
        <Field label="Ism"><Input value={f.ism || ''} onChange={(e) => setF({ ...f, ism: e.target.value })} /></Field>
        <Field label="Login" hint="Saytga kirish uchun; boshqa foydalanuvchida bo‘lmasligi kerak"><Input value={f.login || ''} onChange={(e) => setF({ ...f, login: e.target.value })} /></Field>
        <Field label="Telegram username"><Input value={f.tg_username || ''} onChange={(e) => setF({ ...f, tg_username: e.target.value })} /></Field>
        <Field label="Email"><Input type="email" value={f.email || ''} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      </FormModal>

      <FormModal open={modal === 'parol_tikla'} onClose={close} busy={!!busy} title="Parolni tiklash" submitText="Yangi parol yaratish"
        onSubmit={async () => { const r = await act('parol_tikla', { xabar_yubor: f.xabar_yubor }); if (r?.password) setNewPass(r.password); }}>
        <p className="confirm-text">Eski parol bekor qilinadi va 10 belgili yangi parol yaratiladi. Yangi parol sizga bir marta ko‘rsatiladi.</p>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Yangi parolni foydalanuvchiga Telegramda yuborish" />
      </FormModal>

      <FormModal open={modal === 'blok'} onClose={close} busy={!!busy} danger submitText="Bloklash" title="Foydalanuvchini bloklash" onSubmit={() => act('blok', { sabab: f.sabab, xabar_yubor: f.xabar_yubor })}>
        <Field label="Sabab"><Textarea rows={3} value={f.sabab || ''} onChange={(e) => setF({ ...f, sabab: e.target.value })} autoFocus /></Field>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Foydalanuvchiga xabar berish" />
      </FormModal>

      <FormModal open={modal === 'blokdan_chiqar'} onClose={close} busy={!!busy} submitText="Blokdan chiqarish" title="Blokdan chiqarish" onSubmit={() => act('blokdan_chiqar', { xabar_yubor: f.xabar_yubor })}>
        <p className="confirm-text">Foydalanuvchi yana platformadan foydalana oladi.</p>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Foydalanuvchiga xabar berish" />
      </FormModal>

      <FormModal open={modal === 'ochir'} onClose={close} busy={!!busy} danger submitText="Butunlay o‘chirish" title="Foydalanuvchini o‘chirish" disabled={f.tasdiq !== id}
        onSubmit={async () => { const r = await act('ochir', { tasdiq: f.tasdiq }); if (r) navigate('/foydalanuvchilar'); }}>
        <Alert tone="danger">Hisob bazadan o‘chiriladi. Ma’lumotlar nusxasi admin jurnalida saqlanadi. Odatda bloklash yetarli.</Alert>
        <Field label={<>Tasdiqlash uchun <b>{id}</b> deb yozing</>}><Input value={f.tasdiq || ''} onChange={(e) => setF({ ...f, tasdiq: e.target.value.trim() })} autoFocus /></Field>
      </FormModal>
    </div>
  );
}
