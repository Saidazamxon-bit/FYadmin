import { useState } from 'react';
import { api, downloadUrl } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg, formatDate } from '../lib/format';
import { AsyncView, Button, Card, EmptyState, IdTag, Modal, PageHeader, Progress, SearchInput, StatCard, StatGrid, useToast } from '../components/ui';
import Icon from '../components/Icon';

const CHANNEL = { web: 'Sayt', webapp: 'Telegram Mini App', telegram_bot: 'Telegram bot' };

export default function Consents() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [terms, setTerms] = useState(null);
  const state = useAsync(() => api.get(`/admin/consents.php?offset=${offset}&q=${encodeURIComponent(query)}`), [offset, query]);

  function search(e) { e.preventDefault(); setOffset(0); setQuery(q.trim()); }
  async function showText(version) {
    try { const d = await api.get(`/admin/consents.php?version=${encodeURIComponent(version)}`); setTerms(d.terms); } catch (e) { toast.error(errMsg(e)); }
  }

  const csv = downloadUrl(`/admin/consents?export=csv&q=${encodeURIComponent(query)}`);

  return (
    <>
      <PageHeader
        title="Rozilik qaydlari"
        subtitle="Foydalanish shartlariga rozilik tarixi"
        actions={<a className="btn btn-secondary btn-md" href={csv}><Icon name="download" size={17} />CSV yuklab olish</a>}
      />
      <AsyncView state={state}>
        {(data) => (
          <div className="stack-lg">
            <StatGrid>
              <StatCard label="Foydalanuvchilar" value={data.stats.users} />
              <StatCard label="Rozilik berganlar" value={data.stats.accepted_current} tone="success"
                hint={data.stats.users ? <Progress value={data.stats.accepted_current} max={data.stats.users} tone="success" /> : undefined} />
              <StatCard label="Kutilmoqda" value={data.stats.pending} tone="warn" />
            </StatGrid>

            <Card>
              <div className="row-between wrap gap-sm">
                <div className="small">
                  Joriy shartlar versiyasi: <b>{data.current.version}</b> · hash: <code>{data.current.hash.slice(0, 16)}…</code>
                </div>
                <Button variant="secondary" size="sm" icon="eye" onClick={() => showText(data.current.version)}>Matnni ko‘rish</Button>
              </div>
            </Card>

            <Card padded={false}>
              <form className="card-pad" onSubmit={search}>
                <SearchInput value={q} onChange={setQ} placeholder="ID, ism, email yoki username (Enter — qidirish)" />
              </form>
              {data.items.length === 0 ? (
                <EmptyState icon="file" title="Hozircha qaydlar yo‘q" />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr><th>Vaqt</th><th>Foydalanuvchi</th><th>Aloqa</th><th>Kanal</th><th>IP</th><th>Qurilma</th><th>Versiya</th></tr>
                    </thead>
                    <tbody>
                      {data.items.map((r) => (
                        <tr key={r.id}>
                          <td className="nowrap">{formatDate(r.accepted_at)}</td>
                          <td><div className="strong">{r.ism || '—'}</div><div className="muted small"><IdTag id={r.user_id} /></div></td>
                          <td>{r.contact || '—'}</td>
                          <td>{CHANNEL[r.channel] || r.channel}</td>
                          <td className="mono">{r.ip || '—'}</td>
                          <td className="clamp-cell" title={`${r.user_agent || ''}${r.extra ? ` | ${r.extra}` : ''}`}>{r.user_agent || '—'}</td>
                          <td><div>{r.version}</div><div className="muted small mono">{String(r.text_hash).slice(0, 10)}…</div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="card-pad row-between">
                <span className="muted small">Jami: {data.total}</span>
                <div className="row gap-sm">
                  <Button size="sm" variant="secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - data.limit))}>Oldingi</Button>
                  <Button size="sm" variant="secondary" disabled={offset + data.limit >= data.total} onClick={() => setOffset(offset + data.limit)}>Keyingi</Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </AsyncView>

      <Modal open={!!terms} onClose={() => setTerms(null)} title="Shartlar matni" width={720} footer={<Button variant="secondary" onClick={() => setTerms(null)}>Yopish</Button>}>
        <pre className="terms">{terms?.body}</pre>
        <p className="muted small mono">sha256: {terms?.text_hash}</p>
      </Modal>
    </>
  );
}
