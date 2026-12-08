import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useTitle } from '../lib/hooks';
import { formatDate, formatMoney, formatNumber, timeAgo } from '../lib/format';
import { auditDetails, auditLabel, useAction } from '../lib/admin';
import FormModal from '../components/FormModal';
import Icon from '../components/Icon';
import { BotHolat } from './Bots';
import {
  Alert, AsyncView, Badge, Button, Card, EmptyState, Field, IdTag, Input, KV, PageHeader, RefreshButton, Switch, Textarea,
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

              <div className="grid-2">
                <Card title="Ma’lumotlar" actions={<BotHolat bot={b} />}>
                  <KV items={[
                    ['Username', <span className="row gap-xs">@{b.useri}<a className="link" href={`https://t.me/${b.useri}`} target="_blank" rel="noreferrer"><Icon name="external" size={14} /></a></span>],
                    ['Turi', <span className="chip">{b.turi || '—'}</span>],
                    ['Qolgan muddat', <b>{formatNumber(b.kun)} kun</b>],
                    ['Kunlik narx', formatMoney(b.narxi)],
                    ['Obunachilar', formatNumber(d.users)],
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
