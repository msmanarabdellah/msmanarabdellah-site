import { isAuthed, json, hashPassword, makeSalt, verifyPassword } from '../_lib/auth.js';
import { createBlob, commitEntries } from '../_lib/gh.js';

export async function onRequestPost({ request, env }) {
  if (!(await isAuthed(request, env))) return json({ error: 'auth' }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const current = String(body.current || '');
  const next = String(body.next || '');

  if (next.length < 8) return json({ error: 'weak', message: 'كلمة السر الجديدة لازم ٨ حروف على الأقل' }, 400);

  try {
    if (!(await verifyPassword(env, current))) return json({ error: 'wrong_password' }, 401);

    const salt = makeSalt();
    const hash = await hashPassword(env, salt, next);
    const payload = { v: 1, salt, hash, updated: new Date().toISOString() };
    const bytes = new TextEncoder().encode(JSON.stringify(payload, null, 1));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    const blob = await createBlob(env, btoa(bin));
    const commit = await commitEntries(env, [{ path: 'content/auth.json', mode: '100644', type: 'blob', sha: blob.sha }], 'تغيير كلمة السر');
    return json({ ok: true, commit });
  } catch (err) {
    return json({ error: 'server', message: String(err.message || err) }, 502);
  }
}
