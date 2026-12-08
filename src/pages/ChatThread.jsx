import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, mediaUrl } from '../lib/api';
import { errMsg } from '../lib/format';
import { useInterval, useStored } from '../lib/hooks';
import { DEFAULT_REPLIES, QR_KEY } from '../lib/quickReplies';
import { useBadges } from '../context/BadgesContext';
import { Alert, Button, CopyButton, IconButton, IdTag } from '../components/ui';
import Icon from '../components/Icon';

const POLL_MS = 3000;

export default function ChatThread() {
  const { uid } = useParams();
  const badges = useBadges();
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [newBelow, setNewBelow] = useState(0);
  const [replies] = useStored(QR_KEY, DEFAULT_REPLIES);

  const lastId = useRef(0);
  const known = useRef(new Set());
  const bodyRef = useRef(null);
  const taRef = useRef(null);
  const loadedRef = useRef(false);
  const stick = useRef(true);
  const prevCount = useRef(0);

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
      if (!loadedRef.current) badges.refresh();
      loadedRef.current = true;
      setLoaded(true);
      setError('');
    } catch (err) {
      if (!loadedRef.current) setError(errMsg(err));
    }
  }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    lastId.current = 0;
    known.current = new Set();
    loadedRef.current = false;
    stick.current = true;
    prevCount.current = 0;
    setMessages([]);
    setLoaded(false);
    setError('');
    setNewBelow(0);
    poll();
  }, [uid, poll]);
  useInterval(poll, POLL_MS);

  // Pastga avtomatik aylantirish faqat foydalanuvchi pastda turgan bo'lsa
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const added = messages.length - prevCount.current;
    prevCount.current = messages.length;
    if (stick.current) el.scrollTop = el.scrollHeight;
    else if (added > 0) setNewBelow((n) => n + added);
  }, [messages, typing]);

  const onScroll = () => {
    const el = bodyRef.current;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    stick.current = atBottom;
    if (atBottom) setNewBelow(0);
  };
  const toBottom = () => {
    const el = bodyRef.current;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    stick.current = true;
    setNewBelow(0);
  };

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // Matn maydoni balandligi matnga moslashadi
  useLayoutEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }, [text]);

  function attach(f) {
    if (!f) return;
    if (!f.type.startsWith('image/')) { setError('Faqat rasm yuborish mumkin.'); return; }
    if (f.size > 10 * 1024 * 1024) { setError('Rasm hajmi 10 MB dan oshmasin.'); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }
  function pickFile(e) { attach(e.target.files?.[0]); e.target.value = ''; }
  function clearFile() { setFile(null); setPreview(null); }
  function onPaste(e) {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); attach(item.getAsFile()); }
  }
  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    attach(e.dataTransfer.files?.[0]);
  }

  async function send(e) {
    e?.preventDefault();
    if ((!text.trim() && !file) || sending) return;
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
        stick.current = true;
        setMessages((prev) => [...prev, m]);
      }
      setText('');
      clearFile();
      taRef.current?.focus();
    } catch (err) {
      setError(errMsg(err, 'Xabar yuborilmadi.'));
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  }

  if (error && !loaded) {
    return (
      <div className="stack">
        <Alert tone="danger">{error}</Alert>
        <div><Link className="btn btn-secondary btn-md" to="/chat">← Orqaga</Link></div>
      </div>
    );
  }

  return (
    <div className={`thread ${dragOver ? 'is-drag' : ''}`} onDragOver={(e) => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={onDrop}>
      <div className="thread-head">
        <Link className="btn btn-ghost btn-icon" to="/chat" aria-label="Orqaga"><Icon name="left" /></Link>
        <div className="avatar">{(user?.login || '?').slice(0, 1).toUpperCase()}</div>
        <div className="grow minw0">
          <div className="strong clamp">{user?.login || '…'}</div>
          <div className="muted small row gap-xs"><IdTag id={uid} />{typing && <span className="typing">yozmoqda<span className="dots" /></span>}</div>
        </div>
        <Link className="btn btn-ghost btn-sm" to={`/foydalanuvchilar?q=${encodeURIComponent(uid)}`}><Icon name="users" size={15} /><span className="hide-sm">Profil</span></Link>
      </div>

      <div className="thread-body" ref={bodyRef} onScroll={onScroll}>
        {!loaded && <div className="muted small center">Yuklanmoqda…</div>}
        {messages.length === 0 && loaded && <div className="muted small center">Hali xabar yo‘q. Birinchi bo‘lib yozing.</div>}
        {messages.map((m) => <Bubble key={m.id} message={m} />)}
      </div>
      {newBelow > 0 && (
        <button type="button" className="new-below" onClick={toBottom}><Icon name="down" size={14} /> {newBelow} ta yangi xabar</button>
      )}

      {error && <Alert tone="danger" onClose={() => setError('')}>{error}</Alert>}

      {preview && (
        <div className="thread-preview">
          <img src={preview} alt="Tanlangan rasm" />
          <span className="muted small grow clamp">{file?.name}</span>
          <IconButton icon="x" label="Rasmni olib tashlash" onClick={clearFile} />
        </div>
      )}

      {showQr && (
        <div className="qr-list">
          {replies.map((r) => (
            <button key={r} type="button" className="chip chip-btn" onClick={() => { setText((t) => (t ? `${t}\n${r}` : r)); setShowQr(false); taRef.current?.focus(); }}>{r}</button>
          ))}
          <Link to="/sozlamalar" className="chip chip-btn chip-ghost">Tahrirlash…</Link>
        </div>
      )}

      <form className="thread-form" onSubmit={send}>
        <label className="btn btn-ghost btn-icon" title="Rasm biriktirish (yoki Ctrl+V / sudrab tashlang)">
          <Icon name="clip" />
          <input type="file" accept="image/*" onChange={pickFile} hidden />
        </label>
        <IconButton icon="zap" label="Tezkor javoblar" className={showQr ? 'is-on' : ''} onClick={() => setShowQr((v) => !v)} />
        <textarea
          ref={taRef}
          className="input thread-input"
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder="Javob yozing…"
          title="Enter — yuborish, Shift+Enter — yangi qator, Ctrl+V — rasm qo‘yish"
          aria-label="Xabar"
        />
        <Button type="submit" icon="send" loading={sending} disabled={!text.trim() && !file}><span className="hide-sm">Yuborish</span></Button>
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
        {m.matn && <div className="bubble-text">{linkify(m.matn)}</div>}
        {media.length > 0 && (
          <div className="bubble-media">
            {media.map((img, i) => (
              <a key={i} href={mediaUrl(img.url)} target="_blank" rel="noreferrer noopener">
                <img loading="lazy" decoding="async" src={mediaUrl(img.url)} alt="" />
              </a>
            ))}
          </div>
        )}
        <div className="bubble-time">
          {m.matn && <CopyButton value={m.matn} label="Matnni nusxalash" size={11} className="bubble-copy" />}
          {m.vaqt}
        </div>
      </div>
    </div>
  );
}

/** Matndagi havolalarni bosiladigan qiladi (xavfsiz: faqat http/https) */
function linkify(s) {
  const parts = String(s).split(/(https?:\/\/[^\s<]+)/g);
  return parts.map((p, i) => (/^https?:\/\//.test(p)
    ? <a key={i} href={p} target="_blank" rel="noreferrer noopener" className="bubble-link">{p}</a>
    : p));
}
