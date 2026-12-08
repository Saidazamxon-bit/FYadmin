import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync, useInterval } from '../lib/hooks';
import { norm } from '../lib/format';
import { AsyncView, Card, EmptyState, PageHeader, Tabs, UpdatedAt } from '../components/ui';
import Icon from '../components/Icon';

export default function Chat() {
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const [filter, setFilter] = useState('all');
  const [searchId, setSearchId] = useState('');
  const state = useAsync(() => api.get(`/admin/chat_list.php${searchId ? `?search_id=${encodeURIComponent(searchId)}` : ''}`), [searchId]);
  useInterval(state.reload, 10000);

  const chats = state.data?.chats || [];
  const unreadN = chats.filter((c) => Number(c.unread) > 0).length;
  const visible = useMemo(() => {
    const nq = norm(input.trim());
    return chats
      .filter((c) => filter !== 'unread' || Number(c.unread) > 0)
      .filter((c) => !nq || /^\d+$/.test(nq) || norm(`${c.login} ${c.user_id} ${c.lastMessage}`).includes(nq));
  }, [chats, filter, input]);

  function submit(e) {
    e.preventDefault();
    const v = input.trim();
    if (/^\d{3,}$/.test(v)) {
      if (chats.some((c) => String(c.user_id) === v)) navigate(`/chat/${v}`);
      else setSearchId(v);
    }
  }

  return (
    <>
      <PageHeader title="Chat" subtitle="Foydalanuvchilar bilan yozishmalar (har 10 soniyada yangilanadi)" actions={<UpdatedAt ts={state.updatedAt} />} />
      <div className="stack">
        <form className="search search-lg" onSubmit={submit}>
          <Icon name="search" size={16} />
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ism bo‘yicha filtrlash yoki Telegram ID yozib Enter — yangi suhbat" aria-label="Qidirish" />
        </form>
        <Tabs value={filter} onChange={setFilter} items={[['all', 'Hammasi', chats.length, 'muted'], ['unread', 'O‘qilmagan', unreadN || null]]} />

        <AsyncView state={state}>
          {({ searchResult }) => (
            <>
              {searchResult && (
                <Card padded={false}>
                  <Link className="list-row list-link" to={`/chat/${searchResult.user_id}`}>
                    <div className="avatar">{(searchResult.login || '?').slice(0, 1).toUpperCase()}</div>
                    <div className="grow">
                      <div className="strong">{searchResult.login}</div>
                      <div className="muted small">ID: {searchResult.user_id} · yangi suhbat boshlash</div>
                    </div>
                    <Icon name="right" size={16} />
                  </Link>
                </Card>
              )}
              {searchId && !searchResult && <p className="muted small">ID {searchId} bo‘yicha foydalanuvchi topilmadi.</p>}
              <Card padded={false}>
                {visible.length === 0 ? (
                  <EmptyState icon="chat" title={filter === 'unread' ? 'O‘qilmagan xabar yo‘q' : 'Suhbatlar topilmadi'} />
                ) : (
                  <ul className="list">
                    {visible.map((c) => (
                      <li key={c.user_id}>
                        <Link className={`list-row list-link ${Number(c.unread) > 0 ? 'is-unread' : ''}`} to={`/chat/${c.user_id}`}>
                          <div className="avatar">{(c.login || '?').slice(0, 1).toUpperCase()}</div>
                          <div className="grow">
                            <div className="row-between">
                              <span className="strong clamp">{c.login} <span className="muted small mono">#{c.user_id}</span></span>
                              {c.vaqt && <span className="muted small nowrap">{c.vaqt}</span>}
                            </div>
                            <div className="muted small clamp">{c.lastMessage}</div>
                          </div>
                          {Number(c.unread) > 0 && <span className="nav-badge">{c.unread}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          )}
        </AsyncView>
      </div>
    </>
  );
}
