// Admin panel uchun Vercel proksisi.
// Brauzer faqat shu same-origin funksiyani chaqiradi; u so'rovni PHP backendning
// yagona kirish nuqtasi (/api/index.php?__path=...) ga uzatadi va cookie'larni o'tkazadi.
// Asosiy saytdagi proksidan farqi: faqat `admin/*` va `auth/*` yo'llariga ruxsat beriladi.
export const config = { api: { bodyParser: false }, maxDuration: 30 };

// Asosiy sayt (api/index.js) bilan bir xil zaxira manzil: env bo'lmasa ham ishlaydi.
const BACKEND_ORIGIN = (process.env.BACKEND_ORIGIN || 'https://6a4cc7f182c08.xvest2.ru').replace(/\/+$/, '');
const ALLOWED_PREFIXES = ['admin/', 'auth/'];

async function readRawBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === 'string') return Buffer.from(req.body);
    return Buffer.from(JSON.stringify(req.body));
  }
  if (!req || typeof req[Symbol.asyncIterator] !== 'function') return Buffer.alloc(0);
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

function noCache(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Vary', 'Cookie');
}

function sendJson(res, status, payload) {
  noCache(res);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  try {
    if (!BACKEND_ORIGIN) {
      return sendJson(res, 500, {
        ok: false,
        error: 'BACKEND_ORIGIN sozlanmagan (Vercel → Settings → Environment Variables).',
        error_code: 'BACKEND_NOT_CONFIGURED',
      });
    }

    const requestUrl = new URL(req.url || '/', 'http://localhost');
    const qv = req.query?.__path ?? requestUrl.searchParams.get('__path');
    const routeValue = Array.isArray(qv) ? qv.join('/') : qv;
    if (!routeValue) {
      return sendJson(res, 400, { ok: false, error: 'API yo‘li ko‘rsatilmagan.', error_code: 'API_PATH_REQUIRED' });
    }

    const route = String(routeValue).replace(/^\/+/, '').replace(/\.php(?=($|\/))/, '');
    if (route.includes('..') || !ALLOWED_PREFIXES.some((p) => route.startsWith(p))) {
      return sendJson(res, 403, { ok: false, error: 'Bu yo‘lga ruxsat yo‘q.', error_code: 'PATH_NOT_ALLOWED' });
    }

    requestUrl.searchParams.delete('__path');
    const params = new URLSearchParams(requestUrl.search);
    params.set('__path', route);
    const targetUrl = `${BACKEND_ORIGIN}/api/index.php?${params.toString()}`;

    const method = req.method || 'GET';
    const inHeaders = req.headers || {};
    const headers = { Accept: 'application/json', 'Cache-Control': 'no-store' };
    if (inHeaders['content-type']) headers['Content-Type'] = inHeaders['content-type'];
    if (inHeaders.cookie) headers.Cookie = inHeaders.cookie;

    const secret = process.env.PROXY_SHARED_SECRET;
    if (secret) {
      const fwd = String(inHeaders['x-forwarded-for'] || inHeaders['x-real-ip'] || '').split(',')[0].trim();
      if (fwd) headers['X-Makefy-Client-IP'] = fwd;
      headers['X-Makefy-Proxy-Secret'] = secret;
      if (inHeaders['user-agent']) headers['X-Makefy-Client-UA'] = String(inHeaders['user-agent']).slice(0, 255);
    }

    let body;
    if (method !== 'GET' && method !== 'HEAD') {
      const raw = await readRawBody(req);
      if (raw.length) body = raw;
    }

    const upstream = await fetch(targetUrl, { method, headers, body, redirect: 'manual' });
    const setCookies =
      typeof upstream.headers.getSetCookie === 'function'
        ? upstream.headers.getSetCookie()
        : upstream.headers.get('set-cookie')
          ? [upstream.headers.get('set-cookie')]
          : [];
    if (setCookies.length) res.setHeader('Set-Cookie', setCookies);

    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (!buffer.length) {
      if (upstream.status >= 200 && upstream.status < 300) return sendJson(res, 200, { ok: true, data: null });
      return sendJson(res, upstream.status >= 400 ? upstream.status : 502, {
        ok: false,
        error: 'Backend bo‘sh javob qaytardi.',
        error_code: 'BACKEND_EMPTY_RESPONSE',
      });
    }

    noCache(res);
    const disposition = upstream.headers.get('content-disposition');
    if (disposition) res.setHeader('Content-Disposition', disposition);
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
    return res.end(buffer);
  } catch (error) {
    console.error('Admin API proxy error:', error);
    return sendJson(res, 502, {
      ok: false,
      error: 'Server vaqtincha javob bermayapti. Birozdan so‘ng qayta urinib ko‘ring.',
      error_code: 'PROXY_INTERNAL',
    });
  }
}
