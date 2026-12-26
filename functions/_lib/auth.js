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

const PBKDF2_ITER = 60000;

async function legacyHmacHex(env, salt, password) {
  const k = await crypto.subtle.importKey('raw', enc.encode(env.PASSWORD_PEPPER || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(salt + ':' + password));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function pbkdf2Hex(env, salt, password, iter = PBKDF2_ITER) {
  const km = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const saltBytes = enc.encode(salt + ':' + (env.PASSWORD_PEPPER || ''));
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: iter, hash: 'SHA-256' },
    km,
    256
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(env, salt, password, iter = PBKDF2_ITER) {
  return pbkdf2Hex(env, salt, password, iter);
}

export function makeSalt() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function readStoredHash(env) {
  const { readJsonFile } = await import('./gh.js');
  try {
    return (await readJsonFile(env, 'content/auth.json')).data;
  } catch (err) {
    if (err && err.status === 404) return null;
    throw err;
  }
}

// ترجع {ok, needsRehash}. الهاش القديم (HMAC سريع) بيتحول لـPBKDF2 أول دخول ناجح.
export async function verifyPassword(env, password) {
  if (!password) return { ok: false, needsRehash: false };
  const stored = await readStoredHash(env);
  if (stored && stored.salt && stored.hash) {
    if (stored.iter) {
      const h = await pbkdf2Hex(env, stored.salt, password, Number(stored.iter) || PBKDF2_ITER);
      return { ok: safeEqual(h, stored.hash), needsRehash: false };
    }
    const h = await legacyHmacHex(env, stored.salt, password);
    return { ok: safeEqual(h, stored.hash), needsRehash: true };
  }
  return { ok: await checkPassword(env, password), needsRehash: true };
}

export async function savePasswordHash(env, password) {
  const { createBlob, commitEntries } = await import('./gh.js');
  const salt = makeSalt();
  const iter = PBKDF2_ITER;
  const hash = await pbkdf2Hex(env, salt, password, iter);
  const payload = { v: 2, algo: 'pbkdf2-sha256', iter, salt, hash, updated: new Date().toISOString() };
  const bytes = new TextEncoder().encode(JSON.stringify(payload, null, 1));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const blob = await createBlob(env, btoa(bin));
  return commitEntries(env, [{ path: 'content/auth.json', mode: '100644', type: 'blob', sha: blob.sha }], 'تغيير كلمة السر');
}
