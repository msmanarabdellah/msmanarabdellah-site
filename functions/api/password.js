import { isAuthed, json, savePasswordHash, verifyPassword } from '../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!(await isAuthed(request, env))) return json({ error: 'auth' }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const current = String(body.current || '');
  const next = String(body.next || '');

  if (next.length < 8) return json({ error: 'weak', message: 'كلمة السر الجديدة لازم ٨ حروف على الأقل' }, 400);

  try {
    const res = await verifyPassword(env, current);
    if (!res.ok) return json({ error: 'wrong_password' }, 401);
    const commit = await savePasswordHash(env, next);
    return json({ ok: true, commit });
  } catch (err) {
    return json({ error: 'server', message: String(err.message || err) }, 502);
  }
}
