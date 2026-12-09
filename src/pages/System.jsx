import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { formatDate } from '../lib/format';
import { useAction } from '../lib/admin';
import Icon from '../components/Icon';
import {
  Alert, AsyncView, Button, Card, CopyButton, EmptyState, PageHeader, RefreshButton, SearchInput, Select, StatCard, StatGrid, Tabs, useConfirm,
} from '../components/ui';

const EP = '/admin/x_system.php';
const ST = { ok: ['check', 'Yaxshi'], warn: ['alert', 'E’tibor'], fail: ['x', 'Xato'] };
const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

function Health() {
  const state = useAsync(() => api.get(`${EP}?view=health`), []);
  const [run, busy] = useAction();
  const confirm = useConfirm();
  const [only, setOnly] = useState(false);

  return (
    <AsyncView state={state} rows={8}>
      {(d) => {
        const groups = {};
        d.checks.filter((c) => !only || c.status !== 'ok').forEach((c) => { (groups[c.group] ||= []).push(c); });
        return (
          <div className="stack-lg">
            <div className="row-between wrap gap-sm">
              <span className="muted small">Tekshirildi: {formatDate(d.generatedAt)}</span>
              <div className="row gap-sm">
                <Button variant="secondary" size="sm" onClick={() => setOnly(!only)} icon="filter">{only ? 'Hammasini ko‘rsatish' : 'Faqat muammolar'}</Button>
                <RefreshButton state={state} label="Qayta tekshirish" />
              </div>
            </div>
            <StatGrid>
              <StatCard icon="check" tone="success" label="Yaxshi" value={d.summary.ok} />
              <StatCard icon="alert" tone={d.summary.warn ? 'warn' : undefined} label="E’tibor talab" value={d.summary.warn} />
              <StatCard icon="x" tone={d.summary.fail ? 'danger' : undefined} label="Xato" value={d.summary.fail} />
              <StatCard icon="bot" label="Asosiy bot" value={d.mainBot?.username ? `@${d.mainBot.username}` : '—'} hint={d.mainBot ? `navbat: ${d.mainBot.pending}` : 'BOT_TOKEN yo‘q'} />
            </StatGrid>
            {d.summary.fail === 0 && d.summary.warn === 0 && <Alert tone="success">Hammasi joyida — muammo topilmadi.</Alert>}
            {d.mainBot && (!d.mainBot.has_url || d.mainBot.last_error) && (
              <Alert tone="warning">
                Asosiy bot webhookida muammo bor.{' '}
                <Button size="sm" variant="secondary" icon="refresh" loading={busy === 'wh'} onClick={async () => {
                  if (!(await confirm({ title: 'Webhookni qayta o‘rnatish', message: 'Asosiy Makefy botining webhooki joriy manzil bilan qayta o‘rnatiladi. Davom etilsinmi?', danger: false }))) return;
                  if (await run('wh', EP, { amal: 'main_webhook_tikla' })) state.reload();
                }}>Qayta o‘rnatish</Button>
              </Alert>
            )}
            {Object.entries(groups).map(([g, items]) => (
              <Card key={g} title={g} padded={false}>
                <ul className="health-list">
                  {items.map((c) => (
                    <li key={c.label} className={`health-row health-${c.status}`}>
                      <Icon name={ST[c.status][0]} size={15} />
                      <span className="grow minw0">{c.label}{c.hint && c.status !== 'ok' && <div className="muted small">{c.hint}</div>}</span>
                      <span className="small ta-r">{c.value}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        );
      }}
    </AsyncView>
  );
}

function Logs() {
  const [file, setFile] = useState('');
  const [q, setQ] = useState('');
  const [lines, setLines] = useState(300);
  const dq = useDebounced(q.trim());
  const state = useAsync(() => api.get(`${EP}?view=logs&file=${file}&lines=${lines}&q=${encodeURIComponent(dq)}`), [file, lines, dq]);
  const [run, busy] = useAction();
  const confirm = useConfirm();

  return (
    <AsyncView state={state} rows={8}>
      {(d) => {
        const cur = d.files.find((x) => x.id === d.file);
        return d.files.length === 0 ? (
          <EmptyState icon="file" title="Jurnal fayllari topilmadi" body="Server xatolarni error_log yoki logs/ papkasiga yozmayapti, yoki o‘qish huquqi yo‘q." />
        ) : (
          <Card padded={false}>
            <div className="card-pad toolbar">
              <Select value={d.file || ''} onChange={(e) => setFile(e.target.value)} className="w-select">
                {d.files.map((x) => <option key={x.id} value={x.id}>{x.name} ({kb(x.size)})</option>)}
              </Select>
              <SearchInput value={q} onChange={setQ} placeholder="Qidirish (masalan: Fatal, bot nomi)…" className="grow" />
              <Select value={lines} onChange={(e) => setLines(Number(e.target.value))} className="w-sm">
                {[100, 300, 1000, 2000].map((n) => <option key={n} value={n}>{n} qator</option>)}
              </Select>
              <RefreshButton state={state} />
              <CopyButton value={d.lines.join('\n')} label="Barchasini nusxalash" />
              <Button variant="danger-soft" size="sm" icon="trash" loading={busy === 'clr'} onClick={async () => {
                if (!(await confirm({ title: 'Jurnalni tozalash', message: `${cur?.name} fayli tozalanadi. Davom etilsinmi?`, confirmText: 'Tozalash' }))) return;
                if (await run('clr', EP, { amal: 'log_tozala', file: d.file })) state.reload();
              }}>Tozalash</Button>
            </div>
            {cur && <div className="card-pad-x muted small mb-xs">Oxirgi o‘zgarish: {formatDate(cur.mtime)} · tokenlar va parollar yashirilgan · yangi yozuvlar tepada</div>}
            {d.lines.length === 0 ? <EmptyState icon="check" title={dq ? 'Mos qator topilmadi' : 'Jurnal bo‘sh'} /> : (
              <pre className="logview">{d.lines.map((l, i) => (
                <div key={i} className={/fatal|uncaught|exception/i.test(l) ? 'log-fail' : /warning|deprecated|notice/i.test(l) ? 'log-warn' : ''}>{l}</div>
              ))}</pre>
            )}
          </Card>
        );
      }}
    </AsyncView>
  );
}

export default function System() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') === 'logs' ? 'logs' : 'health');
  return (
    <div className="stack-lg">
      <PageHeader title="Tizim holati" subtitle="Server, baza, Telegram, fon jarayonlari va xato jurnallari — muammoni topish va tuzatish uchun" />
      <Tabs value={tab} onChange={setTab} items={[['health', 'Tekshiruvlar'], ['logs', 'Xato jurnallari']]} />
      {tab === 'health' ? <Health /> : <Logs />}
    </div>
  );
}

