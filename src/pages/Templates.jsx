import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { errMsg } from '../lib/format';
import { AsyncView, Badge, Button, Card, EmptyState, PageHeader, StatCard, StatGrid, useToast } from '../components/ui';

// Shablon yangilanishini yaratilgan botlarga tarqatish (backend: api/admin/templates_sync.php).
// Serverga yangi shablon fayllari (VisionBuilder/shablon_src/<id>/) yuklangach, avtomatik tarqatish
// cron bo'lmasa sekin ishlaydi — shu sahifadan darhol tarqatiladi. Botlarning ma'lumotlari tegilmaydi.
export default function Templates() {
  const toast = useToast();
  const state = useAsync(() => api.get('/admin/templates_sync.php'), []);
  const [busy, setBusy] = useState('');
  const [last, setLast] = useState(null);

  async function sync(turi = '', force = false) {
    setBusy(turi || '*');
    try {
      const r = await api.post('/admin/templates_sync.php', { turi, force });
      const s = r?.summary || {};
      setLast({ turi, items: (r?.items || []).filter((x) => !x.ok || x.added || x.updated || x.removed) });
      if (s.errors > 0) toast.error(`${s.synced || 0} ta bot yangilandi, ${s.errors} ta xato.`);
      else toast.success(s.synced > 0 ? `${s.synced} ta bot yangilandi.` : 'Hamma botlar allaqachon yangi.');
      state.reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
    }
  }

  return (
    <>
      <PageHeader
        title="Shablonlar"
        subtitle="Serverdagi shablon kodi o‘zgarsa — yangilanishni yaratilgan botlarga tarqatish (botlarning ma’lumotlari saqlanadi)"
        actions={<Button icon="refresh" loading={busy === '*'} disabled={!!busy} onClick={() => sync('')}>Hammasini tarqatish</Button>}
      />
      <AsyncView state={state}>
        {({ templates = [] }) => {
          const list = templates.filter((t) => t.bots > 0);
          const total = list.reduce((a, t) => a + t.bots, 0);
          const old = list.reduce((a, t) => a + (t.outdated?.length || 0), 0);
          return (
            <div className="stack-lg">
              <StatGrid>
                <StatCard label="Shablon botlar" value={total} />
                <StatCard label="Yangi" value={total - old} tone="success" />
                <StatCard label="Eskirgan" value={old} tone={old ? 'warn' : undefined} hint={old ? 'Tarqatish kerak' : 'Hammasi yangi'} />
              </StatGrid>

              <Card title="Shablonlar bo‘yicha" padded={false}>
                {list.length === 0 ? <EmptyState icon="layers" title="Shablon botlar topilmadi" /> : (
                  <ul className="list">
                    {list.map((t) => {
                      const n = t.outdated?.length || 0;
                      return (
                        <li key={t.template} className="list-row">
                          <div className="grow">
                            <div className="strong">{t.name} <span className="muted small">({t.template}{t.version ? ` · v${t.version}` : ''})</span></div>
                            <div className="muted small">
                              {t.bots} ta bot · {t.actual} yangi{n > 0 ? ` · eskirgan: ${t.outdated.slice(0, 6).join(', ')}${n > 6 ? ` va yana ${n - 6}` : ''}` : ''}
                            </div>
                          </div>
                          {n > 0 ? <Badge tone="warning">{n} eskirgan</Badge> : <Badge tone="success">Yangi</Badge>}
                          <Button size="sm" variant={n > 0 ? 'primary' : 'secondary'} icon="refresh" loading={busy === t.template} disabled={!!busy}
                            onClick={() => sync(t.template, n === 0)}>
                            {n > 0 ? 'Tarqatish' : 'Qayta yig‘ish'}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              {last && last.items.length > 0 && (
                <Card title="Oxirgi tarqatish natijasi" padded={false}>
                  <ul className="list">
                    {last.items.map((x) => (
                      <li key={x.bot} className="list-row">
                        <span className="grow strong">@{x.bot}</span>
                        {x.ok
                          ? <span className="muted small">{x.updated} yangilandi · {x.added} qo‘shildi{x.removed ? ` · ${x.removed} o‘chirildi` : ''}</span>
                          : <Badge tone="danger">{x.xabar || x.status}</Badge>}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          );
        }}
      </AsyncView>
    </>
  );
}
