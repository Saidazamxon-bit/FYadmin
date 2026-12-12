import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useTitle } from '../lib/hooks';
import { formatDate, formatMoney, formatNumber, formatCompact, timeAgo } from '../lib/format';
import { BarChart } from '../components/Chart';
import { auditDetails, auditLabel, useAction } from '../lib/admin';
import FormModal from '../components/FormModal';
import Icon from '../components/Icon';
import { BotHolat } from './Bots';
import {
  Alert, AsyncView, Badge, Button, Card, EmptyState, Field, IdTag, Input, KV, PageHeader, RefreshButton, StatCard, StatGrid, Switch, Textarea,
} from '../components/ui';

const EP = '/admin/x_bots.php';

function Check({ ok, children, hint }) {
  const tone = ok === null ? 'muted' : ok ? 'ok' : 'bad';
  return (
    <li className={`health-row health-${tone === 'ok' ? 'ok' : tone === 'bad' ? 'fail' : 'warn'}`}>
      <Icon name={ok === null ? 'info' : ok ? 'check' : 'alert'} size={15} />
      <span className="grow">{children}</span>
      {hint && <span className="muted small">{hint}</span>}
    </li>
  );
}

const ST = { approved: ['success', 'Tasdiqlangan'], pending: ['warning', 'Kutilmoqda'], rejected: ['danger', 'Rad etilgan'], paid: ['success', 'To‘langan'], expired: ['neutral', 'Muddati o‘tgan'] };
const stBadge = (s) => { const [tone, label] = ST[s] || ['neutral', s || '—']; return <Badge tone={tone}>{label}</Badge>; };

/** Botning haqiqiy ko‘rsatkichlari: obunachilar, kontent, tushum, to‘lovlar */
function BotStats({ st, bot }) {
  const u = st.users || {};
  const r = st.revenue || {};
  const c = st.content;
  const ap = st.autopay;
  const ev = st.events;
  const cur = st.currency || 'so‘m';
  const money = (n) => `${formatNumber(Math.round(Number(n) || 0))} ${cur}`;
  const sr = st.series || [];
  const series = (k) => sr.map((x) => ({ date: x.date, value: x[k] }));
  const hasSeries = (k) => sr.some((x) => Number(x[k]) > 0);

  return (
    <>
      {!st.folder && <Alert tone="warning">Server’da bot papkasi topilmadi — kontent va to‘lov ma’lumotlarini o‘qib bo‘lmadi, faqat baza/analitika ko‘rsatiladi.</Alert>}
      <StatGrid>
        <StatCard icon="users" label="Obunachilar" value={formatNumber(u.total)} hint={u.partial ? 'taxminiy (juda ko‘p)' : `bugun +${formatNumber(u.today)} · 7 kun +${formatNumber(u.week)}`} />
        <StatCard icon="zap" label="Faol (7 kun)" value={formatNumber(u.active_week)} hint={`bugun ${formatNumber(u.active_today)}${u.banned ? ` · bloklangan ${formatNumber(u.banned)}` : ''}`} />
        {c?.kind === 'count' && <StatCard icon="file" label={c.unit} value={formatNumber(c.count)} />}
        {c?.kind === 'kino' && <StatCard icon="file" label="Kinolar" value={formatNumber(c.movies)} hint={`${formatNumber(c.parts)} qism · pullik ${formatNumber(c.paid)}`} />}
        {c?.kind === 'kino' && <StatCard icon="eye" label="Ko‘rishlar" value={formatCompact(c.views)} title={formatNumber(c.views)} hint={`${formatNumber(c.buyers)} ta xarid ochilgan`} />}
        <StatCard icon="wallet" tone="success" label="Jami tushum" value={money(r.total)} title={money(r.total)} hint={`bu oy ${money(r.month)}`} />
        <StatCard icon="check" label="To‘lovlar" value={formatNumber(r.approved)} hint={`kutilmoqda ${formatNumber(r.pending || 0)}${r.avg ? ` · o‘rtacha ${money(r.avg)}` : ''}`} />
      </StatGrid>
      {r.from_events && <p className="muted small">Tushum analitika hodisalaridan olingan (botda buyurtmalar fayli yo‘q).</p>}

      {st.subscription && (
        <Card title="Bot tarifi" actions={<Badge tone={st.subscription.status === 'active' ? 'success' : 'warning'}>{st.subscription.status === 'active' ? 'Faol' : st.subscription.status}</Badge>}>
          <KV items={[
            ['Tarif', <b>{st.subscription.plan}{st.subscription.free ? ' (bepul davr)' : ''}</b>],
            ['Narxi', `${formatMoney(st.subscription.price_month)} / oy`],
            ['Tugaydi', `${formatDate(st.subscription.expires_at)} · ${formatNumber(st.subscription.days_left)} kun qoldi`],
            ...st.subscription.usage.filter((x) => x.used !== null).map((x) => [x.label, `${formatNumber(x.used)} / ${x.limit > 0 ? formatNumber(x.limit) : 'cheksiz'}`]),
          ]} />
        </Card>
      )}

      <div className="grid-2">
        <Card title="Yangi obunachilar (30 kun)"><BarChart series={series('new_users')} height={120} /></Card>
        <Card title="Tushum (30 kun)"><BarChart series={series('revenue')} height={120} format={money} tone="success" /></Card>
      </div>
      {hasSeries('active') && <Card title="Kunlik faol foydalanuvchilar"><BarChart series={series('active')} height={100} /></Card>}

      <div className="grid-2">
        <Card title="Bot ichidagi to‘lovlar" padded={false}>
          {!r.recent?.length ? <EmptyState icon="wallet" title="Hali to‘lov yo‘q" /> : (
            <ul className="list">
              {r.recent.map((o) => (
                <li key={o.id} className="list-row">
                  <div className="grow minw0">
                    <div className="item-title">{o.item || 'To‘lov'} · {money(o.price)}</div>
                    <div className="muted small">{o.user || o.user_id} · {formatDate(o.created)}{o.source ? ` · ${o.source}` : ''}</div>
                  </div>
                  {stBadge(o.status)}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={c?.kind === 'kino' ? 'Eng ko‘p ko‘rilgan kinolar' : 'Kontent'} padded={false}>
          {c?.kind === 'kino' ? (
            !c.top?.length ? <EmptyState icon="file" title="Kino qo‘shilmagan" /> : (
              <ul className="list">
                {c.top.map((m) => (
                  <li key={m.id} className="list-row">
                    <div className="grow minw0"><div className="item-title">{m.title || `#${m.id}`}</div><div className="muted small">{m.price > 0 ? money(m.price) : 'Bepul'} · {formatNumber(m.buyers)} xarid</div></div>
                    <b>{formatNumber(m.views)}</b>
                  </li>
                ))}
              </ul>
            )
          ) : c?.folders?.length ? (
            <ul className="list">{c.folders.map((f) => <li key={f.name} className="list-row"><div className="grow">{f.name}</div><b>{formatNumber(f.count)}</b></li>)}</ul>
          ) : <EmptyState icon="inbox" title="Kontent ma’lumoti yo‘q" body="Bu bot turi uchun kontent hisoblagichi hali ulanmagan." />}
        </Card>
      </div>

      <div className="grid-2">
        {ap && (
          <Card title="Karta avto-to‘lovlari" padded={false}>
            <div style={{ padding: '12px 16px' }}>
              <KV items={[
                ['To‘langan', `${formatNumber(ap.paid_count)} ta · ${money(ap.paid_sum)}`],
                ['Hisobga o‘tgan', money(ap.credited_sum)],
                ['Kutilmoqda', formatNumber(ap.pending)],
                ['Muddati o‘tgan', formatNumber(ap.expired)],
              ]} />
            </div>
            {ap.recent?.length > 0 && (
              <ul className="list">
                {ap.recent.map((p) => (
                  <li key={p.id} className="list-row">
                    <div className="grow minw0"><div className="item-title">{money(p.amount)} · ••{p.last4}</div><div className="muted small">{p.user_id} · {formatDate(p.created)}</div></div>
                    {stBadge(p.status)}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
        <Card title="Faollik va xarajat">
          <KV items={[
            ...(ev ? [
              ['/start (90 kun)', formatNumber(ev.starts)],
              ['Xabarlar (90 kun)', formatNumber(ev.messages)],
              ['Tugma bosishlar (90 kun)', formatNumber(ev.clicks)],
              ['Xatolar (90 kun)', formatNumber(ev.errors)],
            ] : []),
            ...(st.messages ? [['Yuborilgan xabarlar (shu oy)', formatNumber(st.messages.month)], ['O‘tgan oy', formatNumber(st.messages.prev)]] : []),
            ['Platforma narxi', `${formatMoney(st.platform?.daily)} / kun (~${formatMoney(st.platform?.monthly)} / oy)`],
            ['Oldindan to‘langan', `${formatNumber(st.platform?.days_left)} kun · ${formatMoney(st.platform?.prepaid)}`],
          ]} />
        </Card>
      </div>
    </>
  );
}

export default function BotDetail() {
  const { bot: name } = useParams();
  const navigate = useNavigate();
  const state = useAsync(() => api.get(`${EP}?bot=${encodeURIComponent(name)}`), [name]);
  const [run, busy] = useAction();
  const [modal, setModal] = useState(null);
  const [f, setF] = useState({});
  useTitle(`@${name}`);

  const open = (key, init = {}) => { setF({ xabar_yubor: true, ...init }); setModal(key); };
  const close = () => setModal(null);
  const act = async (amal, body = {}, opts) => {
    const res = await run(amal, EP, { bot: name, amal, ...body }, opts);
    if (res) { close(); if (amal !== 'panel') state.reload(); }
    return res;
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title={<span className="row gap-sm"><Link to="/botlar" className="link-plain muted"><Icon name="left" size={18} /></Link> @{name}</span>}
        subtitle="Bot holati, Telegram ulanishi va barcha amallar"
        actions={<RefreshButton state={state} />}
      />
      <AsyncView state={state} rows={6}>
        {(d) => {
          const b = d.bot;
          const wh = d.webhook;
          const problems = [];
          if (!b.has_token) problems.push('Botda token yo‘q — bot ishlamaydi.');
          if (d.tokenValid === false) problems.push('Token yaroqsiz (Telegram rad etdi) — egasi BotFather’dan yangi token olishi kerak.');
          if (b.paused) problems.push(`Bot administrator tomonidan to‘xtatilgan${d.pause?.reason ? `: ${d.pause.reason}` : ''}.`);
          if (b.kun <= 0) problems.push('Muddati tugagan — egasi balansni to‘ldirishi yoki siz muddatni uzaytirishingiz kerak.');
          if (wh && !wh.has_url && !b.paused && b.has_token) problems.push('Webhook o‘rnatilmagan — “Webhookni tiklash” ni bosing.');
          if (wh?.last_error && wh.last_error_at && Date.now() - new Date(wh.last_error_at.replace(' ', 'T')).getTime() < 3600e3) problems.push(`Oxirgi soatda webhook xatosi: ${wh.last_error}`);
          if (!d.hasFolder) problems.push('Server’da bot papkasi topilmadi.');

          return (
            <>
              {problems.length > 0 && (
                <Alert tone="danger"><b>Muammolar:</b><ul className="mt-xs">{problems.map((p) => <li key={p}>{p}</li>)}</ul></Alert>
              )}

              {d.stats && <BotStats st={d.stats} bot={b} />}

              <div className="grid-2">
                <Card title="Ma’lumotlar" actions={<BotHolat bot={b} />}>
                  <KV items={[
                    ['Username', <span className="row gap-xs">@{b.useri}<a className="link" href={`https://t.me/${b.useri}`} target="_blank" rel="noreferrer"><Icon name="external" size={14} /></a></span>],
                    ['Turi', <span className="chip">{b.turi || '—'}</span>],
                    ['Qolgan muddat', <b>{formatNumber(b.kun)} kun</b>],
                    ['Kunlik narx', formatMoney(b.narxi)],
                    ['Obunachilar', formatNumber(d.stats?.users?.total ?? d.users ?? 0)],
                    ['Yaratilgan', formatDate(b.vaqti)],
                    ['Shablon bot', d.isTemplate ? 'Ha' : 'Yo‘q'],
                    ['Bazadagi ID', <IdTag id={b.id} />],
                  ]} />
                </Card>
                <Card title="Egasi" actions={d.owner && <Link className="btn btn-secondary btn-sm" to={`/foydalanuvchilar/${d.owner.user_id}`}>Profil</Link>}>
                  {d.owner ? (
                    <KV items={[
                      ['Ism', d.owner.ism || '—'],
                      ['Login', d.owner.login || '—'],
                      ['Telegram ID', <IdTag id={d.owner.user_id} />],
                      ['Balans', formatMoney(d.owner.pul)],
                      ['Tarif', d.owner.tarif],
                      ['Holat', d.owner.blocked ? <Badge tone="danger">Bloklangan</Badge> : <Badge tone="success">Faol</Badge>],
                    ]} />
                  ) : <Alert tone="warning">Egasi bazada topilmadi (o‘chirilgan bo‘lishi mumkin). “Egasini o‘zgartirish” orqali biriktiring.</Alert>}
                  <div className="row gap-sm wrap mt">
                    {d.owner && <Link className="btn btn-secondary btn-sm" to={`/chat/${d.owner.user_id}`}><Icon name="chat" size={15} /> Chat</Link>}
                    <Button size="sm" variant="secondary" icon="send" onClick={() => open('xabar')}>Egasiga xabar</Button>
                  </div>
                </Card>
              </div>

              <Card title="Telegram ulanishi" actions={<Button size="sm" variant="secondary" icon="refresh" onClick={() => act('webhook_tikla', {}, {})} loading={busy === 'webhook_tikla'} disabled={!b.has_token}>Webhookni tiklash</Button>}>
                <ul className="health-list">
                  <Check ok={b.has_token ? true : false}>Token</Check>
                  <Check ok={d.tokenValid} hint={d.telegram ? `${d.telegram.name} · ID ${d.telegram.id}` : undefined}>Token yaroqliligi (getMe)</Check>
                  <Check ok={wh ? wh.has_url : null} hint={wh?.url}>Webhook o‘rnatilgan</Check>
                  <Check ok={wh ? wh.pending < 100 : null} hint={wh ? `${wh.pending} ta` : undefined}>Navbatdagi yangilanishlar</Check>
                  <Check ok={wh ? !wh.last_error : null} hint={wh?.last_error_at ? timeAgo(wh.last_error_at) : undefined}>{wh?.last_error ? `Oxirgi xato: ${wh.last_error}` : 'Webhook xatolari yo‘q'}</Check>
                  <Check ok={d.hasFolder}>Server papkasi</Check>
                </ul>
              </Card>

              <Card title="Amallar">
                <div className="quick-grid">
                  <ActionTile icon="plus" title="Muddatni uzaytirish" hint="Kun qo‘shish" onClick={() => open('uzaytir', { kun: 30 })} />
                  <ActionTile icon="edit" title="Muddatni o‘rnatish" hint="Aniq kun soni" onClick={() => open('kun_qoy', { kun: b.kun })} />
                  <ActionTile icon="wallet" title="Kunlik narx" hint={formatMoney(b.narxi)} onClick={() => open('narx', { narxi: b.narxi })} />
                  {b.paused
                    ? <ActionTile icon="power" title="Ishga tushirish" hint="Webhook qaytariladi" onClick={() => open('ishga_tushir')} />
                    : <ActionTile icon="ban" title="To‘xtatish" hint="Webhook o‘chiriladi" onClick={() => open('toxtat')} disabled={!b.has_token} />}
                  <ActionTile icon="users" title="Egasini o‘zgartirish" hint="Darhol o‘tkazish" onClick={() => open('egasi', { yangi_egasi: '' })} />
                  <ActionTile icon="external" title="Bot panelini ochish" hint="Admin sifatida" onClick={async () => { const r = await act('panel', {}, { silent: true }); if (r?.url) window.open(r.url, '_blank', 'noopener'); }} />
                  <ActionTile icon="trash" title="Botni o‘chirish" hint="Qaytarib bo‘lmaydi" danger onClick={() => open('ochir', { tasdiq: '' })} />
                </div>
              </Card>

              <div className="grid-2">
                <Card title="Egalik o‘tkazish so‘rovlari" padded={false}>
                  {d.transfers.length === 0 ? <EmptyState icon="users" title="So‘rovlar yo‘q" /> : (
                    <ul className="list">
                      {d.transfers.map((t) => (
                        <li key={t.id} className="list-row">
                          <div className="grow minw0"><div className="item-title">{t.eski_egasi || t.from_user || '—'} → {t.yangi_egasi || t.to_user || '—'}</div><div className="muted small">{formatDate(t.sana || t.created_at)}</div></div>
                          <Badge>{t.holat || t.status || '—'}</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
                <AuditCard items={d.audit} />
              </div>
            </>
          );
        }}
      </AsyncView>

      {/* ------------------------------ modallar ------------------------------ */}
      <FormModal open={modal === 'uzaytir' || modal === 'kun_qoy'} onClose={close} busy={!!busy} title={modal === 'uzaytir' ? 'Muddatni uzaytirish' : 'Muddatni o‘rnatish'}
        onSubmit={() => act(modal, { kun: Number(f.kun), xabar_yubor: f.xabar_yubor })}>
        <Field label={modal === 'uzaytir' ? 'Qo‘shiladigan kun' : 'Yangi qolgan kun'} hint={modal === 'uzaytir' ? 'Manfiy son kiritsangiz — kamaytiriladi' : '0 — bot to‘xtaydi'}>
          <Input type="number" value={f.kun ?? ''} onChange={(e) => setF({ ...f, kun: e.target.value })} autoFocus />
        </Field>
        {modal === 'uzaytir' && <div className="chips">{[7, 30, 90, 365].map((n) => <button type="button" key={n} className="chip chip-btn" onClick={() => setF({ ...f, kun: n })}>+{n}</button>)}</div>}
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Egasiga Telegram orqali xabar berish" />
      </FormModal>

      <FormModal open={modal === 'narx'} onClose={close} busy={!!busy} title="Kunlik narx" onSubmit={() => act('narx', { narxi: Number(f.narxi) })}>
        <Field label="Kunlik narx (so‘m)" hint="Har kuni egasi balansidan yechiladigan summa. 0 — bepul.">
          <Input type="number" min="0" value={f.narxi ?? ''} onChange={(e) => setF({ ...f, narxi: e.target.value })} autoFocus />
        </Field>
      </FormModal>

      <FormModal open={modal === 'toxtat'} onClose={close} busy={!!busy} danger submitText="To‘xtatish" title="Botni to‘xtatish" onSubmit={() => act('toxtat', { sabab: f.sabab, xabar_yubor: f.xabar_yubor })}>
        <Alert tone="warning">Webhook o‘chiriladi — bot xabarlarga javob bermaydi. Joriy manzil saqlanadi va “Ishga tushirish” bilan qaytariladi.</Alert>
        <Field label="Sabab (egasiga ko‘rsatiladi)"><Textarea rows={3} value={f.sabab || ''} onChange={(e) => setF({ ...f, sabab: e.target.value })} /></Field>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Egasiga xabar berish" />
      </FormModal>

      <FormModal open={modal === 'ishga_tushir'} onClose={close} busy={!!busy} submitText="Ishga tushirish" title="Botni ishga tushirish" onSubmit={() => act('ishga_tushir', { url: f.url, drop: f.drop, xabar_yubor: f.xabar_yubor })}>
        <Field label="Webhook manzili (ixtiyoriy)" hint="Bo‘sh qoldirsangiz — saqlangan yoki standart manzil ishlatiladi">
          <Input value={f.url || ''} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://…" />
        </Field>
        <Switch checked={f.drop} onChange={(v) => setF({ ...f, drop: v })} label="To‘xtab turgan vaqtdagi xabarlarni tashlab yuborish" />
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Egasiga xabar berish" />
      </FormModal>

      <FormModal open={modal === 'egasi'} onClose={close} busy={!!busy} submitText="O‘tkazish" title="Egasini o‘zgartirish" disabled={!String(f.yangi_egasi || '').trim()}
        onSubmit={() => act('egasi', { yangi_egasi: String(f.yangi_egasi).trim(), xabar_yubor: f.xabar_yubor })}>
        <Field label="Yangi egasining Telegram ID si" hint="Foydalanuvchi Makefy’da ro‘yxatdan o‘tgan bo‘lishi kerak">
          <Input value={f.yangi_egasi || ''} onChange={(e) => setF({ ...f, yangi_egasi: e.target.value.replace(/\D/g, '') })} inputMode="numeric" autoFocus />
        </Field>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Ikkala tomonga xabar berish" />
      </FormModal>

      <FormModal open={modal === 'xabar'} onClose={close} busy={!!busy} submitText="Yuborish" title="Egasiga xabar" disabled={!String(f.matn || '').trim()} onSubmit={() => act('xabar', { matn: f.matn })}>
        <Field label="Xabar matni" hint="HTML: <b>, <i>, <a href>"><Textarea rows={5} value={f.matn || ''} onChange={(e) => setF({ ...f, matn: e.target.value })} autoFocus /></Field>
      </FormModal>

      <FormModal open={modal === 'ochir'} onClose={close} busy={!!busy} danger submitText="Butunlay o‘chirish" title="Botni o‘chirish" disabled={f.tasdiq !== name}
        onSubmit={async () => { const r = await act('ochir', { tasdiq: f.tasdiq, xabar_yubor: f.xabar_yubor }); if (r) navigate('/botlar'); }}>
        <Alert tone="danger">Bot fayllari, bazadagi yozuvlari va webhooki o‘chiriladi. Bu amalni ortga qaytarib bo‘lmaydi.</Alert>
        <Field label={<>Tasdiqlash uchun <b>{name}</b> deb yozing</>}><Input value={f.tasdiq || ''} onChange={(e) => setF({ ...f, tasdiq: e.target.value.trim().replace(/^@/, '') })} autoFocus /></Field>
        <Switch checked={f.xabar_yubor} onChange={(v) => setF({ ...f, xabar_yubor: v })} label="Egasiga xabar berish" />
      </FormModal>
    </div>
  );
}

export function ActionTile({ icon, title, hint, onClick, danger, disabled }) {
  return (
    <button type="button" className={`quick action-tile ${danger ? 'is-danger' : ''}`} onClick={onClick} disabled={disabled}>
      <span className="quick-icon"><Icon name={icon} size={18} /></span>
      <span className="item-text"><span className="item-title">{title}</span>{hint && <span className="muted small">{hint}</span>}</span>
    </button>
  );
}

export function AuditCard({ items, title = 'Admin amallari tarixi' }) {
  return (
    <Card title={title} padded={false} actions={<Link className="link small" to="/jurnal">Barchasi</Link>}>
      {!items?.length ? <EmptyState icon="clock" title="Hali amal bajarilmagan" /> : (
        <ul className="list">
          {items.map((a) => (
            <li key={a.id} className="list-row">
              <div className="grow minw0">
                <div className="item-title">{auditLabel(a.action)}</div>
                {auditDetails(a.details) && <div className="muted small clamp">{auditDetails(a.details)}</div>}
              </div>
              <span className="muted small nowrap" title={formatDate(a.created_at)}>{timeAgo(a.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
