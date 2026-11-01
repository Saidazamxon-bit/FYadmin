import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, mediaUrl } from '../lib/api';
import { errMsg } from '../lib/format';
import { Alert, Button, IconButton } from '../components/ui';
import Icon from '../components/Icon';

const POLL_MS = 3000;

export default function ChatThread() {
  const { uid } = useParams();
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const lastId = useRef(0);
  const known = useRef(new Set());
  const bottom = useRef(null);
  const loadedRef = useRef(false);

  const poll = useCallback(async () => {
    try {
      const data = await api.get(`/admin/chat_poll.php?uid=${encodeURIComponent(uid)}&after=${lastId.current}`);
      setUser(data.user);
      setTyping(!!data.typing);
      if (data.messages?.length) {
        setMessages((prev) => {
          const next = [...prev];
          for (const m of data.messages) {
            if (known.current.has(m.id)) continue;
            known.current.add(m.id);
            if (typeof m.id === 'number' && m.id > lastId.current) lastId.current = m.id;
            next.push(m);
          }
          return next;
        });
      }
      loadedRef.current = true;
      setLoaded(true);
      setError('');
    } catch (err) {
      if (!loadedRef.current) setError(errMsg(err));
    }
  }, [uid]);

  useEffect(() => {
    lastId.current = 0;
    known.current = new Set();
    loadedRef.current = false;
    setMessages([]);
    setLoaded(false);
    setError('');
    poll();
    const iv = setInterval(poll, POLL_MS);
    return () => clearInterval(iv);
  }, [uid, poll]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pickFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    e.target.value = '';
  }
  function clearFile() { setFile(null); setPreview(null); }

  async function send(e) {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setSending(true);
    setError('');
    try {
      const form = new FormData();
      form.append('uid', uid);
      form.append('matn', text.trim());
      if (file) form.append('media', file);
      const res = await api.post('/admin/chat_send.php', form);
      const m = res.message;
      if (m && !known.current.has(m.id)) {
        known.current.add(m.id);
        if (m.id > lastId.current) lastId.current = m.id;
        setMessages((prev) => [...prev, m]);
      }
      setText('');
      clearFile();
    } catch (err) {
      setError(errMsg(err, 'Xabar yuborilmadi.'));
    } finally {
      setSending(false);
    }
  }

  if (error && !loaded) {
    return (
      <div className="stack">
        <Alert tone="danger">{error}</Alert>
        <div><Link className="btn btn-secondary" to="/chat">← Orqaga</Link></div>
      </div>
    );
  }

  return (
    <div className="thread">
      <div className="thread-head">
        <Link className="btn btn-ghost btn-icon" to="/chat" aria-label="Orqaga"><Icon name="left" /></Link>
        <div className="avatar">{(user?.login || '?').slice(0, 1).toUpperCase()}</div>
        <div>
          <div className="strong">{user?.login || '…'}</div>
          <div className="muted small">ID: {uid}{typing ? ' · yozmoqda…' : ''}</div>
        </div>
      </div>

      <div className="thread-body">
        {messages.length === 0 && loaded && <div className="muted small center">Hali xabar yo‘q. Birinchi bo‘lib yozing.</div>}
        {messages.map((m) => <Bubble key={m.id} message={m} />)}
        <div ref={bottom} />
      </div>

      {error && <Alert tone="danger" onClose={() => setError('')}>{error}</Alert>}

      {preview && (
        <div className="thread-preview">
          <img src={preview} alt="Tanlangan rasm" />
          <IconButton icon="x" label="Rasmni olib tashlash" onClick={clearFile} />
        </div>
      )}

      <form className="thread-form" onSubmit={send}>
        <label className="btn btn-ghost btn-icon" title="Rasm biriktirish">
          <Icon name="clip" />
          <input type="file" accept="image/*" onChange={pickFile} hidden />
        </label>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Javob yozing…" aria-label="Xabar" />
        <Button type="submit" icon="send" loading={sending} disabled={!text.trim() && !file}>Yuborish</Button>
      </form>
    </div>
  );
}

function Bubble({ message: m }) {
  const mine = m.kim === 'admin';
  const media = m.media?.length ? m.media : (m.rasmlar || []).map((url) => ({ type: 'image', url }));
  return (
    <div className={`bubble-row ${mine ? 'is-mine' : ''}`}>
      <div className="bubble">
        {m.matn && <div className="bubble-text">{m.matn}</div>}
        {media.length > 0 && (
          <div className="bubble-media">
            {media.map((img, i) => (
              <a key={i} href={mediaUrl(img.url)} target="_blank" rel="noreferrer noopener">
                <img loading="lazy" decoding="async" src={mediaUrl(img.url)} alt="" />
              </a>
            ))}
          </div>
        )}
        <div className="bubble-time">{m.vaqt}</div>
      </div>
    </div>
  );
}
