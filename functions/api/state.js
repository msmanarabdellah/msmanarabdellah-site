import { isAuthed, json } from '../_lib/auth.js';
import { readJsonFile } from '../_lib/gh.js';

export async function onRequestGet({ request, env }) {
  if (!(await isAuthed(request, env))) return json({ error: 'auth' }, 401);
  try {
    const { data } = await readJsonFile(env, 'content/site.json');
    return json({ ok: true, site: data });
  } catch (err) {
    return json({ error: 'github', message: String(err.message || err) }, 502);
  }
}
