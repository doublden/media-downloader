import { createHmac, timingSafeEqual } from 'node:crypto';

const cookie = '__Host-cloudload';
const lifetime = 30 * 86400;

function equal(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function page(status = 200) {
  const warning = status === 429 ? 'Попробуй через минуту / Try again in a minute'
    : status === 401 ? 'Проверь код / Check the code' : '';
  return new Response('<!doctype html><html lang="ru"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    '<title>Cloudload</title><style>body{color-scheme:light dark;margin:0;min-height:100svh;display:grid;place-items:center;background:#eff6ff;color:#182843;font:16px system-ui;text-align:center}' +
    'form{width:min(85vw,340px)}input,button{box-sizing:border-box;width:100%;border-radius:18px;padding:15px;margin-top:16px;font:inherit;border:1px solid #9bbde7}' +
    'button{background:#1465dd;color:white;font-weight:600}small{display:block;margin-top:12px}@media(prefers-color-scheme:dark){body{background:#0d1727;color:#eef7ff}}</style>' +
    '<form method="post" action="/login"><h1>Cloudload</h1><label>Код доступа / Access code' +
    '<input name="code" type="password" required maxlength="32" autocomplete="current-password" autocapitalize="none" spellcheck="false"></label>' +
    '<button>Войти / Sign in</button><small>' + warning + '</small></form></html>', {
    status, headers: { 'Content-Type': 'text/html;charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      ...(status === 429 ? { 'Retry-After': '60' } : {}) }
  });
}

// No link, API token, CDN URL or password is embedded in the login page.
export function privateApp({ origin, code, handle, now = Date.now }) {
  if (!/^[a-f0-9]{24}$/.test(code) || new URL(origin).origin !== origin || !origin.startsWith('https://')) {
    throw new Error('Missing or invalid HTTPS configuration');
  }
  const sign = exp => createHmac('sha256', code).update(origin + '|' + exp).digest('hex');
  const valid = req => {
    const token = (req.headers.get('cookie') || '').split(/;\s*/).find(s => s.startsWith(cookie + '='));
    const match = /^(\d{10})\.([a-f0-9]{64})$/.exec(token?.slice(cookie.length + 1) || '');
    return match && Number(match[1]) * 1000 > now() && equal(match[2], sign(match[1]));
  };
  let attempts = 0, windowEnd = 0;
  return async req => {
    const { pathname, origin: actual } = new URL(req.url);
    const from = req.headers.get('origin');
    if (actual !== origin || (from && from !== origin) || (req.method === 'POST' && from !== origin)) {
      return new Response('Forbidden', { status: 403 });
    }
    if (pathname === '/login' && req.method === 'POST') {
      if (now() >= windowEnd) { attempts = 0; windowEnd = now() + 60000; }
      if (attempts >= 10) return page(429);
      if (req.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
        return new Response('Unsupported', { status: 415 });
      }
      const provided = new URLSearchParams(await req.text()).get('code') || '';
      if (!equal(provided.replace(/[-\s]/g, '').toLowerCase(), code)) { attempts++; return page(401); }
      const exp = Math.floor(now()/1000) + lifetime;
      const value = cookie + '=' + exp + '.' + sign(exp) + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + lifetime;
      return new Response('OK', { status: 303, headers: { Location: '/', 'Set-Cookie': value } });
    }
    if (valid(req) || (req.method === 'GET' && /^\/(?:manifest\.webmanifest|icons\/(?:192|512|apple)\.png)$/.test(pathname))) return handle(req);
    if (req.method === 'GET' && ['/', '/index.html'].includes(pathname)) return page();
    return Response.json({error:'signin'}, {status:401});
  };
}
