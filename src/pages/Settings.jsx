import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useStored } from '../lib/hooks';
import { DEFAULT_REPLIES, QR_KEY } from '../lib/quickReplies';
import { Alert, Badge, Button, Card, IconButton, Input, Kbd, PageHeader, Switch, useConfirm, useToast } from '../components/ui';

// Faqat shu brauzerdagi panel sozlamalari (serverga yuborilmaydi)
export default function Settings() {
  const toast = useToast();
  const confirm = useConfirm();
  const { theme, toggle } = useTheme();
  const { logout } = useAuth();
  const [replies, setReplies] = useStored(QR_KEY, DEFAULT_REPLIES);
  const [collapsed, setCollapsed] = useStored('mfa_sidebar_collapsed', false);
  const [draft, setDraft] = useState('');
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');

  function add(e) {
    e.preventDefault();
    const v = draft.trim();
    if (!v) return;
    if (replies.includes(v)) { toast.info('Bu javob allaqachon bor.'); return; }
    setReplies([...replies, v]);
    setDraft('');
  }
  const move = (i, d) => {
    const next = [...replies];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setReplies(next);
  };

  async function askNotify() {
    if (typeof Notification === 'undefined') return;
    const p = await Notification.requestPermission();
    setPerm(p);
    if (p === 'granted') toast.success('Bildirishnomalar yoqildi.');
  }

  async function reset() {
    if (!(await confirm({ title: 'Panel sozlamalarini tiklash', message: 'Tezkor javoblar va menyu holati boshlang‘ich holatga qaytadi.', confirmText: 'Tiklash' }))) return;
    setReplies(DEFAULT_REPLIES);
    setCollapsed(false);
    toast.success('Tiklandi.');
  }

  return (
    <>
      <PageHeader title="Panel sozlamalari" subtitle="Shu brauzer uchun shaxsiy sozlamalar" />
      <div className="stack-lg settings-wrap">
        <Card title="Ko‘rinish">
          <div className="stack">
            <Switch checked={theme === 'dark'} onChange={toggle} label="Qorong‘i mavzu" />
            <Switch checked={collapsed} onChange={setCollapsed} label="Yon menyuni ixcham ko‘rinishda saqlash" />
          </div>
        </Card>

        <Card title="Bildirishnomalar" actions={<Badge tone={perm === 'granted' ? 'success' : perm === 'denied' ? 'danger' : 'neutral'}>{perm === 'granted' ? 'Yoqilgan' : perm === 'denied' ? 'Bloklangan' : perm === 'unsupported' ? 'Qo‘llab-quvvatlanmaydi' : 'O‘chiq'}</Badge>}>
          <div className="stack">
            <p className="muted">Panel boshqa tabda ochiq turganda chatga yangi xabar kelsa, brauzer bildirishnomasi chiqadi. Tab sarlavhasida ham o‘qilmaganlar soni ko‘rinadi.</p>
            {perm === 'denied' && <Alert tone="danger">Brauzer sozlamalarida shu sayt uchun bildirishnomalarga ruxsat bering.</Alert>}
            {perm === 'default' && <div><Button icon="check" onClick={askNotify}>Bildirishnomalarni yoqish</Button></div>}
          </div>
        </Card>

        <Card title="Chat: tezkor javoblar" actions={<span className="muted small">{replies.length} ta</span>}>
          <div className="stack">
            <ul className="list list-flush">
              {replies.map((r, i) => (
                <li key={r} className="list-row">
                  <span className="grow">{r}</span>
                  <IconButton icon="up" label="Yuqoriga" disabled={i === 0} onClick={() => move(i, -1)} />
                  <IconButton icon="down" label="Pastga" disabled={i === replies.length - 1} onClick={() => move(i, 1)} />
                  <IconButton icon="trash" label="O‘chirish" onClick={() => setReplies(replies.filter((x) => x !== r))} />
                </li>
              ))}
            </ul>
            <form className="row gap-sm" onSubmit={add}>
              <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Yangi tezkor javob matni" maxLength={500} aria-label="Yangi tezkor javob" />
              <Button type="submit" variant="secondary" icon="plus" disabled={!draft.trim()}>Qo‘shish</Button>
            </form>
          </div>
        </Card>

        <Card title="Klaviatura yorliqlari">
          <ul className="list list-flush">
            {[
              [['Ctrl', 'K'], 'Buyruqlar oynasi'], [['/'], 'Qidiruv'], [['['], 'Menyuni yig‘ish'], [['T'], 'Mavzu'], [['?'], 'Yorliqlar ro‘yxati'],
            ].map(([k, l]) => (
              <li key={l} className="list-row"><span className="grow">{l}</span><span className="row gap-xs">{k.map((x) => <Kbd key={x}>{x}</Kbd>)}</span></li>
            ))}
          </ul>
        </Card>

        <Card title="Sessiya">
          <div className="row gap-sm wrap">
            <Button variant="secondary" icon="refresh" onClick={reset}>Sozlamalarni tiklash</Button>
            <Button variant="danger-soft" icon="logout" onClick={logout}>Chiqish</Button>
          </div>
          <p className="muted small mt">Qayta kirish: Telegramda botga <b>/panelweb</b> yozing.</p>
        </Card>
      </div>
    </>
  );
}
