import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { errMsg, formatDate, formatMoney, formatNumber } from '../lib/format';
import Icon from '../components/Icon';
import {
  AsyncView, Badge, Button, Card, DataTable, Drawer, EmptyState, IdTag, KV, PageHeader, SearchInput, Tabs, UpdatedAt,
  useConfirm, useToast,
} from '../components/ui';

const FILTERS = [
  ['all', 'Hammasi'],
  ['active', 'Faol'],
  ['blocked', 'Bloklangan'],
  ['paid', 'Pullik tarif'],
  ['bots', 'Boti bor'],
];

// Drawer'da chiroyli nom bilan ko'rsatiladigan maydonlar; qolganlari xom ko'rinishda chiqadi.
const LABELS = {
  user_id: 'Telegram ID', ism: 'Ism', login: 'Login', username: 'Username', email: 'Email', tel: 'Telefon', phone: 'Telefon',
  pul: 'Balans', balance: 'Balans', tarif: 'Tarif', tarif_muddat: 'Tarif muddati', bots: 'Botlar', blocked: 'Holat',
  referal: 'Referallar', referrals: 'Referallar', sana: 'Ro‘yxatdan o‘tgan', created_at: 'Ro‘yxatdan o‘tgan', last_seen: 'Oxirgi faollik',
};

export default function Users() {
  const toast = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const dq = useDebounced(q.trim());
  const [busyId, setBusyId] = useState(null);
  const state = useAsync(() => api.get(`/admin/users.php?q=${encodeURIComponent(dq)}`), [dq]);

  // URL'dagi ?q= bilan sinxron (Ctrl+K va boshqa sahifalardan kelganda)
  useEffect(() => {
    const fromUrl = params.get('q') || '';
    if (fromUrl !== dq) setQ(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  useEffect(() => {
    const cur = params.get('q') || '';
    if (dq !== cur) setParams(dq ? { q: dq } : {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq]);

  const users = state.data?.users || [];
  const counts = useMemo(() => ({
    all: users.length,
    active: users.filter((u) => !Number(u.blocked)).length,
    blocked: users.filter((u) => Number(u.blocked)).length,
    paid: users.filter((u) => u.tarif && u.tarif !== 'oddiy').length,
    bots: users.filter((u) => Number(u.bots) > 0).length,
  }), [users]);

  const rows = useMemo(() => users.filter((u) => {
    if (filter === 'active') return !Number(u.blocked);
    if (filter === 'blocked') return !!Number(u.blocked);
    if (filter === 'paid') return u.tarif && u.tarif !== 'oddiy';
    if (filter === 'bots') return Number(u.bots) > 0;
    return true;
  }), [users, filter]);

  async function toggle(u) {
    const blocking = !Number(u.blocked);
    const ok = await confirm(blocking
      ? { title: 'Foydalanuvchini bloklash', message: `${u.ism || u.login || u.user_id} bloklansinmi? U platformadan foydalana olmaydi.`, confirmText: 'Bloklash' }
      : { title: 'Blokdan chiqarish', message: `${u.ism || u.login || u.user_id} blokdan chiqarilsinmi?`, confirmText: 'Blokdan chiqarish', danger: false });
    if (!ok) return;
    setBusyId(u.user_id);
    try {
      await api.post('/admin/users.php', { user_id: u.user_id, amal: blocking ? 'block' : 'unblock' });
      toast.success(blocking ? 'Foydalanuvchi bloklandi.' : 'Blok olib tashlandi.');
      const patch = (x) => (x.user_id === u.user_id ? { ...x, blocked: blocking ? 1 : 0 } : x);
      state.setData((d) => ({ ...d, users: d.users.map(patch) }));
      setOpen((o) => (o && o.user_id === u.user_id ? patch(o) : o));
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyId(null);
    }
  }

  const hasMoney = users.some((u) => u.pul !== undefined);

  const columns = [
    {
      key: 'ism', label: 'Foydalanuvchi', sort: (u) => u.ism || u.login,
      render: (u) => (
        <div className="row gap-sm">
          <div className={`avatar avatar-sm ${Number(u.blocked) ? 'avatar-danger' : ''}`}>{(u.ism || u.login || '?').slice(0, 1).toUpperCase()}</div>
          <div className="minw0">
            <div className="strong clamp">{u.ism || u.login || '—'}</div>
            {u.login && u.ism && <div className="muted small clamp">{u.login}</div>}
          </div>
        </div>
      ),
      csv: (u) => u.ism || u.login,
    },
    { key: 'user_id', label: 'ID', render: (u) => <IdTag id={u.user_id} /> },
    { key: 'tarif', label: 'Tarif', render: (u) => <Badge tone={u.tarif && u.tarif !== 'oddiy' ? 'accent' : 'neutral'}>{u.tarif || 'oddiy'}</Badge>, csv: (u) => u.tarif || 'oddiy' },
    { key: 'bots', label: 'Botlar', align: 'right', render: (u) => formatNumber(u.bots ?? 0) },
    hasMoney && { key: 'pul', label: 'Balans', align: 'right', render: (u) => <span className="nowrap">{formatMoney(u.pul)}</span> },
    { key: 'blocked', label: 'Holat', render: (u) => (Number(u.blocked) ? <Badge tone="danger">Bloklangan</Badge> : <Badge tone="success">Faol</Badge>), csv: (u) => (Number(u.blocked) ? 'Bloklangan' : 'Faol') },
    {
      key: '_act', label: '', sort: false, csv: false, className: 'ta-r',
      render: (u) => (
        <div className="row gap-xs justify-end" onClick={(e) => e.stopPropagation()}>
          <Link className="btn btn-ghost btn-icon" to={`/chat/${u.user_id}`} aria-label="Chat" title="Chat"><Icon name="chat" size={16} /></Link>
          <Button size="sm" variant={Number(u.blocked) ? 'secondary' : 'danger-soft'} icon={Number(u.blocked) ? 'check' : 'ban'} loading={busyId === u.user_id} onClick={() => toggle(u)}>
            <span className="hide-sm">{Number(u.blocked) ? 'Blokdan chiqarish' : 'Bloklash'}</span>
          </Button>
        </div>
      ),
    },
  ].filter(Boolean);

  return (
    <>
      <PageHeader title="Foydalanuvchilar" subtitle="Qidirish, filtrlash, bloklash va chatni ochish" actions={<UpdatedAt ts={state.updatedAt} />} />
      <Card padded={false}>
        <div className="card-pad stack-sm">
          <SearchInput value={q} onChange={setQ} placeholder="Login, Telegram ID yoki ism bo‘yicha qidirish" />
          <Tabs value={filter} onChange={setFilter} items={FILTERS.map(([k, l]) => [k, l, counts[k], 'muted'])} />
        </div>
        <AsyncView state={state}>
          {() => (
            <DataTable
              rows={rows}
              columns={columns}
              rowKey="user_id"
              pageSize={25}
              csvName={`foydalanuvchilar-${filter}`}
              onRowClick={setOpen}
              empty={<EmptyState icon="users" title="Hech narsa topilmadi" body={dq ? 'Qidiruv so‘zini o‘zgartirib ko‘ring.' : 'Bu filtrda foydalanuvchi yo‘q.'} />}
            />
          )}
        </AsyncView>
      </Card>
      {state.data && users.length > 0 && <p className="muted small mt">Maslahat: qatorni bossangiz — foydalanuvchi haqidagi to‘liq ma’lumot ochiladi.</p>}

      <Drawer
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? open.ism || open.login || `ID ${open.user_id}` : ''}
        footer={open && (
          <>
            <Link className="btn btn-secondary btn-md" to={`/chat/${open.user_id}`}><Icon name="chat" size={17} />Chat</Link>
            <Button variant={Number(open.blocked) ? 'primary' : 'danger'} icon={Number(open.blocked) ? 'check' : 'ban'} loading={busyId === open.user_id} onClick={() => toggle(open)}>
              {Number(open.blocked) ? 'Blokdan chiqarish' : 'Bloklash'}
            </Button>
          </>
        )}
      >
        {open && (
          <div className="stack">
            <div className="row gap-sm">
              <div className={`avatar avatar-lg ${Number(open.blocked) ? 'avatar-danger' : ''}`}>{(open.ism || open.login || '?').slice(0, 1).toUpperCase()}</div>
              <div>
                <div className="strong">{open.ism || open.login}</div>
                <div className="muted small"><IdTag id={open.user_id} /></div>
              </div>
            </div>
            <KV items={Object.entries(open).map(([k, v]) => {
              let val = v;
              if (k === 'blocked') val = Number(v) ? <Badge tone="danger">Bloklangan</Badge> : <Badge tone="success">Faol</Badge>;
              else if (k === 'pul' || k === 'balance') val = formatMoney(v);
              else if (/sana|_at$|seen|muddat/.test(k) && v) val = formatDate(v);
              else if (typeof v === 'object' && v !== null) val = <code className="pre">{JSON.stringify(v)}</code>;
              return [LABELS[k] || k, val];
            })} />
          </div>
        )}
      </Drawer>
    </>
  );
}
