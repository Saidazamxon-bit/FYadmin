# Makefy Admin

Makefy platformasining **alohida admin paneli**. Asosiy frontenddan mustaqil loyiha:
o'z `package.json`, o'z Vercel deployi va o'z domeni bor. Faqat mavjud PHP backend
(`/api/index.php?__path=admin/...`) bilan gaplashadi.

## Ishga tushirish

```bash
npm install
cp .env.example .env     # VITE_API_PROXY_TARGET ni backend manziliga moslang
npm run dev              # http://localhost:5174
npm run build            # dist/
```

## Vercelga deploy (alohida loyiha sifatida)

1. Bu papkani alohida GitHub repo qiling va Vercel'da yangi loyiha yarating (Framework: Vite).
2. **Environment Variables** qo'shing:
   - `BACKEND_ORIGIN` — PHP backend manzili (masalan `https://backend-domeningiz.uz`)
   - `PROXY_SHARED_SECRET` — backend `.env` dagi bilan bir xil
   - `VITE_API_BASE_URL` — `BACKEND_ORIGIN` bilan bir xil (chatdagi rasm havolalari uchun)
3. Domen ulang, masalan `admin.domeningiz.uz`.

## Kirish

Backend admin sessiyasini **faqat Telegram orqali** beradi: botga `/panelweb` yozilganda 2 daqiqalik
bir martalik havola keladi. Yangi panelda u `https://ADMIN-DOMEN/enter?token=...` ko'rinishida ochiladi,
`/enter` sahifasi tokenni `auth/admin_token` ga yuboradi va sessiya cookie'si olinadi.
Login/parol formasi yo'q (backendda login+parol bilan admin bo'lib kirish ataylab o'chirilgan).

### Backendga ulash (bir marta)

1. `backend-patch/api/auth/admin_token.php` ni hosting `api/auth/` papkasiga yuklang.
2. `VisionBuilder/index.php` dagi `/panelweb` blokini `backend-patch/PANELWEB.md` dagidek 1 joyda o'zgartiring.
3. Hosting `.env` ga qo'shing:
   - `ADMIN_PANEL_URL=https://admin.domeningiz.uz` (oxirida `/` siz)
   - `PROXY_SHARED_SECRET=<uzun tasodifiy qator>` — Vercel'dagi bilan bir xil
4. Vercel env: `BACKEND_ORIGIN=https://6a4cc7f182c08.xvest2.ru`, `PROXY_SHARED_SECRET`, `VITE_API_BASE_URL` (BACKEND_ORIGIN bilan bir xil).

## Xavfsizlik

- `api/index.js` proksisi faqat `admin/*` va `auth/*` yo'llariga ruxsat beradi.
- `vercel.json`: `noindex`, `X-Frame-Options: DENY`, `no-referrer`.
- Barcha POST so'rovlarga CSRF token avtomatik qo'shiladi.

## Sahifalar

| Yo'l | Vazifasi | API |
|---|---|---|
| `/` | Boshqaruv paneli, reyting, oxirgi foydalanuvchilar | `admin/dashboard` |
| `/platforma` | Metrikalar, e'lon yuborish, tarif limitlari | `admin/platform`, `announce`, `limits` |
| `/foydalanuvchilar` | Qidirish, bloklash | `admin/users` |
| `/sorovlar` | Maxsus bot so'rovlari, egalik o'tkazish | `admin/sorovlar` |
| `/kartalar` | Humo/Uzcard kartalar, qo'lda tekshiruv | `admin/cards`, `card_tx` |
| `/promokodlar` | Promokodlar CRUD | `admin/promokodlar` |
| `/kanallar` | Pul ishlash kanallari | `admin/kanallar` |
| `/tariflar` | Umumiy tariflar (Pro/Premium/Max) | `admin/tariflar` |
| `/bot-tariflar` | Bot turi bo'yicha tariflar | `admin/bot_tariflar` |
| `/turlar` | Bot turlari/toifalari | `admin/turlar` |
| `/chat`, `/chat/:uid` | Foydalanuvchi chatlari (3 soniyada yangilanadi) | `admin/chat_*` |
| `/ai` | AI provayderlar, kalitlar, narxlash | `admin/ai` |
| `/rozilik` | Rozilik qaydlari, CSV eksport | `admin/consents` |

## Tuzilma

```
api/index.js          Vercel proksi funksiyasi
src/lib/api.js        fetch wrapper (cookie + CSRF), proxyUrl
src/context/          AuthContext (faqat admin), ThemeContext
src/components/       Layout, Guards, ui.jsx (Button, Card, Modal, Toast, Confirm...)
src/pages/            har bir bo'lim uchun bitta fayl
src/styles.css        yagona stil fayli (qorong'i/yorug' mavzu)
```
