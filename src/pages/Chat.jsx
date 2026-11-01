import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { AsyncView, Card, EmptyState, PageHeader } from '../components/ui';
import Icon from '../components/Icon';

export default function Chat() {
  const [input, setInput] = useState('');
  const [searchId, setSearchId] = useState('');
  const state = useAsync(() => api.get(`/admin/chat_list.php${searchId ? `?search_id=${encodeURIComponent(searchId)}` : ''}`), [searchId]);

  function submit(e) {
    e.preventDefault();
    setSearchId(input.trim());
  }

  return (
    <>
      <PageHeader title="Chat" subtitle="Foydalanuvchilar bilan yozishmalar" />
      <div className="stack">
        <form className="search search-lg" onSubmit={submit}>
          <Icon name="search" size={16} />
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Telegram ID bo‘yicha yangi suhbat ochish" inputMode="numeric" aria-label="Telegram ID" />
        </form>

        <AsyncView state={state}>
          {({ chats = [], searchResult }) => (
            <>
              {searchResult && (
                <Card padded={false}>
                  <Link className="list-row list-link" to={`/chat/${searchResult.user_id}`}>
                    <div className="avatar">{searchResult.login?.slice(0, 1).toUpperCase()}</div>
                    <div className="grow">
                      <div className="strong">{searchResult.login}</div>
                      <div className="muted small">ID: {searchResult.user_id} · yangi suhbat boshlash</div>
                    </div>
                    <Icon name="right" size={16} />
                  </Link>
                </Card>
              )}
              <Card padded={false}>
                {chats.length === 0 ? (
                  <EmptyState icon="chat" title="Hozircha suhbatlar yo‘q" />
                ) : (
                  <ul className="list">
                    {chats.map((c) => (
                      <li key={c.user_id}>
                        <Link className="list-row list-link" to={`/chat/${c.user_id}`}>
                          <div className="avatar">{c.login?.slice(0, 1).toUpperCase()}</div>
                          <div className="grow">
                            <div className="strong">{c.login} <span className="muted small mono">#{c.user_id}</span></div>
                            <div className="muted small clamp">{c.lastMessage}</div>
                          </div>
                          {c.unread > 0 && <span className="nav-badge">{c.unread}</span>}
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
