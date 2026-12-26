import { verifyPassword, savePasswordHash, makeSession, json } from '../_lib/auth.js';

const attempts = new Map();

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}

export async function onRequestPost({ request, env }) {
  const ip = clientIp(request);
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && rec.until > now && rec.count >= 8) {
    return json({ error: 'too_many', retryAfter: Math.ceil((rec.until - now) / 1000) }, 429);
  }

  let password = '';
  try {
    const body = await request.json();
    password = String(body.password || '');
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  let res = { ok: false, needsRehash: false };
  try {
    res = await verifyPassword(env, password);
  } catch (err) {
    return json({ error: 'storage', message: String(err.message || err) }, 503);
  }
  if (!res.ok) {
    const cur = rec && rec.until > now ? rec : { count: 0, until: now + 15 * 60 * 1000 };
    cur.count += 1;
    attempts.set(ip, cur);
    await new Promise((r) => setTimeout(r, 400));
    return json({ error: 'wrong_password' }, 401);
  }

  attempts.delete(ip);
  if (res.needsRehash) {
    try { await savePasswordHash(env, password); } catch (e) { /* ميسالش الدخول لو الترقية فشلت */ }
  }
  const session = await makeSession(env.SESSION_SECRET, 12);
  return json({ ok: true }, 200, {
    'Set-Cookie': `admin_session=${encodeURIComponent(session)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200`,
  });
}
