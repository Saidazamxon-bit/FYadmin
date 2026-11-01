// Backend JSON API bilan ishlash uchun yagona nuqta.
// Sessiya PHP cookie orqali (credentials: 'include'), POST'larga CSRF token qo'shiladi.
const BACKEND_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

/** Backend nisbiy yo'l qaytarsa (masalan /uploads/...), to'liq manzilga aylantiradi. */
export function mediaUrl(path) {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  return `${BACKEND_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

let csrfToken = null;
export function setCsrfToken(token) {
  csrfToken = token;
}

export class ApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/** URL'ni proksi formatiga o'tkazadi: /admin/users.php?q=a  ->  /api/index?__path=admin/users&q=a */
export function proxyUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const publicPath = normalized.replace(/\.php(?=($|\?))/, '');
  const [pathPart, queryPart = ''] = publicPath.split('?');
  const params = new URLSearchParams();
  params.set('__path', pathPart.replace(/^\/+/, ''));
  if (queryPart) new URLSearchParams(queryPart).forEach((v, k) => params.append(k, v));
  return `/api/index?${params.toString()}`;
}

async function request(path, { method = 'GET', body, retryOnCsrf = true, signal } = {}) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = { 'Cache-Control': 'no-store' };

  let finalBody;
  if (body === undefined) {
    finalBody = undefined;
  } else if (isFormData) {
    if (method !== 'GET' && csrfToken && !body.has('_csrf_token')) body.append('_csrf_token', csrfToken);
    finalBody = body;
  } else {
    headers['Content-Type'] = 'application/json;charset=UTF-8';
    finalBody = JSON.stringify(method !== 'GET' && csrfToken ? { ...body, _csrf_token: csrfToken } : body);
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), isFormData ? 60000 : 20000);
  signal?.addEventListener('abort', () => ctrl.abort(), { once: true });

  let res;
  let raw;
  try {
    res = await fetch(proxyUrl(path), {
      method,
      headers,
      credentials: 'include',
      body: finalBody,
      cache: 'no-store',
      signal: ctrl.signal,
    });
    raw = await res.text();
  } catch (err) {
    if (err?.name === 'AbortError') {
      if (signal?.aborted) throw err;
      throw new ApiError('Server javob bermadi (vaqt tugadi).', 'TIMEOUT', 0);
    }
    throw new ApiError('Tarmoq xatosi. Internetni tekshirib, qayta urinib ko‘ring.', 'FETCH_FAILED', 0);
  } finally {
    clearTimeout(timer);
  }

  let json;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new ApiError(`Serverdan noto‘g‘ri javob keldi (HTTP ${res.status}).`, 'BAD_RESPONSE', res.status);
  }

  if (!json.ok) {
    if (retryOnCsrf && method !== 'GET' && json.error_code === 'CSRF_INVALID') {
      const fresh = await request('/auth/me.php', { retryOnCsrf: false });
      if (fresh?.csrfToken) {
        csrfToken = fresh.csrfToken;
        return request(path, { method, body, retryOnCsrf: false, signal });
      }
    }
    if (json.error_code === 'ADMIN_REQUIRED' || (res.status === 401 && !path.includes('/auth/'))) {
      window.dispatchEvent(new CustomEvent('admin:unauthorized'));
    }
    throw new ApiError(json.error || 'Xatolik yuz berdi.', json.error_code || 'ERROR', res.status);
  }
  return json.data;
}

export const api = {
  get: (path, opts) => request(path, opts),
  post: (path, body) => request(path, { method: 'POST', body: body ?? {} }),
};

/** CSV eksport kabi to'g'ridan-to'g'ri yuklab olinadigan havola uchun */
export const downloadUrl = (path) => proxyUrl(path);
