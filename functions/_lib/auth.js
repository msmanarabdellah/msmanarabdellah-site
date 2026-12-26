const enc = new TextEncoder();

function b64url(bytes) {
  let s = btoa(String.fromCharCode(...bytes));
  return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

export async function sign(secret, payload) {
  const k = await hmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(payload));
  return b64url(new Uint8Array(sig));
}

function safeEqual(a, b) {
  const A = String(a), B = String(b);
  let diff = A.length ^ B.length;
  for (let i = 0; i < Math.max(A.length, B.length); i++) {
    diff |= (A.charCodeAt(i) || 0) ^ (B.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export async function sha256Hex(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function makeSession(secret, hours = 12) {
  const exp = Date.now() + hours * 3600 * 1000;
  const payload = 'v1.' + exp;
  return payload + '.' + (await sign(secret, payload));
}

export async function checkSession(secret, value) {
  if (!value) return false;
  const parts = String(value).split('.');
  if (parts.length !== 3) return false;
  const [v, exp, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expect = await sign(secret, v + '.' + exp);
  return safeEqual(sig, expect);
}

export function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

export async function isAuthed(request, env) {
  return checkSession(env.SESSION_SECRET, getCookie(request, 'admin_session'));
}

export async function checkPassword(env, given) {
  if (!given || !env.ADMIN_PASSWORD) return false;
  const a = await sha256Hex('pw:' + given);
  const b = await sha256Hex('pw:' + env.ADMIN_PASSWORD);
  return safeEqual(a, b);
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}
