import { useState } from 'react';
import { api } from '../lib/api';
import { useAsync, useDebounced } from '../lib/hooks';
import { errMsg } from '../lib/format';
import { AsyncView, Badge, Button, Card, EmptyState, PageHeader, SearchInput, useConfirm, useToast } from '../components/ui';
import { Link } from 'react-router-dom';

export default function Users() {
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim());
  const [busyId, setBusyId] = useState(null);
  const state = useAsync(() => api.get(`/admin/users.php?q=${encodeURIComponent(dq)}`), [dq]);

  async function toggle(u) {
    const blocking = !u.blocked;
    if (blocking) {
      const ok = await confirm({ title: 'Foydalanuvchini bloklash', message: `${u.ism || u.login || u.user_id} bloklansinmi?`, confirmText: 'Bloklash' });
      if (!ok) return;
    }
    setBusyId(u.user_id);
    try {
      await api.post('/admin/users.php', { user_id: u.user_id, amal: blocking ? 'block' : 'unblock' });
      toast.success(blocking ? 'Foydalanuvchi bloklandi.' : 'Blok olib tashlandi.');
      state.setData((d) => ({ ...d, users: d.users.map((x) => (x.user_id === u.user_id ? { ...x, blocked: blocking ? 1 : 0 } : x)) }));
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader title="Foydalanuvchilar" subtitle="Qidirish, bloklash va chatni ochish" />
      <Card padded={false}>
        <div className="card-pad"><SearchInput value={q} onChange={setQ} placeholder="Login, ID yoki ism bo‘yicha qidirish" /></div>
        <AsyncView state={state}>
          {({ users = [] }) =>
            users.length === 0 ? (
              <EmptyState icon="users" title="Hech narsa topilmadi" body="Qidiruv so‘zini o‘zgartirib ko‘ring." />
            ) : (
              <ul className="list">
                {users.map((u) => (
                  <li key={u.user_id} className="list-row">
                    <div className="avatar">{(u.ism || u.login || '?').slice(0, 1).toUpperCase()}</div>
                    <div className="grow">
                      <div className="strong">
                        {u.ism || u.login} {u.blocked ? <Badge tone="danger">Bloklangan</Badge> : null}
                      </div>
                      <div className="muted small">ID: <span className="mono">{u.user_id}</span> · {u.tarif || 'oddiy'} · {u.bots ?? 0} ta bot</div>
                    </div>
                    <Link className="btn btn-ghost btn-sm" to={`/chat/${u.user_id}`}>Chat</Link>
                    <Button size="sm" variant={u.blocked ? 'secondary' : 'danger-soft'} icon={u.blocked ? 'check' : 'ban'} loading={busyId === u.user_id} onClick={() => toggle(u)}>
                      {u.blocked ? 'Blokdan chiqarish' : 'Bloklash'}
                    </Button>
                  </li>
                ))}
              </ul>
            )
          }
        </AsyncView>
      </Card>
    </>
  );
}
