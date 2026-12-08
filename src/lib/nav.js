// Menyu tuzilmasi: sidebar, buyruqlar oynasi (Ctrl+K) va sarlavhalar uchun yagona manba.
export const NAV = [
  {
    title: 'Asosiy',
    items: [
      { to: '/', end: true, icon: 'dashboard', label: 'Boshqaruv paneli', keys: 'dashboard bosh asosiy statistika' },
      { to: '/platforma', icon: 'globe', label: 'Platforma', keys: 'elon e’lon limit metrika' },
      { to: '/statistika', icon: 'trend', label: 'Statistika', keys: 'grafik daromad osish analitika' },
      { to: '/foydalanuvchilar', icon: 'users', label: 'Foydalanuvchilar', keys: 'user blok bloklash balans tarif parol' },
      { to: '/botlar', icon: 'bot', label: 'Botlar', keys: 'bot muddat uzaytirish toxtatish webhook egasi' },
    ],
  },
  {
    title: 'Moliya va so‘rovlar',
    items: [
      { to: '/tolovlar', icon: 'wallet', label: 'To‘lovlar', keys: 'humo stars chek daromad tasdiqlash' },
      { to: '/sorovlar', icon: 'inbox', label: 'So‘rovlar', badge: 'pending', keys: 'iltimos maxsus bot egalik' },
      { to: '/kartalar', icon: 'card', label: 'Karta to‘lovlari', keys: 'humo uzcard tolov' },
      { to: '/promokodlar', icon: 'ticket', label: 'Promokodlar', keys: 'promo kod' },
      { to: '/kanallar', icon: 'megaphone', label: 'Pul ishlash kanallari', keys: 'kanal mukofot' },
    ],
  },
  {
    title: 'Tariflar va turlar',
    items: [
      { to: '/tariflar', icon: 'crown', label: 'Umumiy tariflar', keys: 'pro premium max' },
      { to: '/bot-tariflar', icon: 'layers', label: 'Bot tariflari', keys: 'tarif bot' },
      { to: '/turlar', icon: 'shapes', label: 'Bot turlari', keys: 'kategoriya toifa' },
      { to: '/shablonlar', icon: 'refresh', label: 'Shablonlar (yangilash)', keys: 'template sync tarqatish' },
    ],
  },
  {
    title: 'Tizim',
    items: [
      { to: '/tizim', icon: 'shield', label: 'Tizim holati', keys: 'xato log jurnal server baza health webhook' },
      { to: '/jurnal', icon: 'clock', label: 'Admin jurnali', keys: 'audit tarix amallar' },
      { to: '/chat', icon: 'chat', label: 'Chat', badge: 'unread', keys: 'xabar yozishma support' },
      { to: '/ai', icon: 'sparkles', label: 'AI sozlamalari', keys: 'provayder kalit model' },
      { to: '/rozilik', icon: 'file', label: 'Rozilik qaydlari', keys: 'consent shartlar' },
      { to: '/sozlamalar', icon: 'settings', label: 'Panel sozlamalari', keys: 'mavzu tez javob yorliq' },
    ],
  },
];

export const NAV_FLAT = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.title })));

export function titleFor(pathname) {
  if (pathname.startsWith('/chat/')) return 'Chat';
  if (pathname.startsWith('/foydalanuvchilar/')) return 'Foydalanuvchi';
  if (pathname.startsWith('/botlar/')) return 'Bot';
  const hit = NAV_FLAT.find((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(`${i.to}/`)));
  return hit?.label || 'Makefy Admin';
}
