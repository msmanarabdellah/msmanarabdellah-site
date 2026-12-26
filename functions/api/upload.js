import { isAuthed, json } from '../_lib/auth.js';
import { createBlobStream } from '../_lib/gh.js';

// Streams the raw base64 body straight to GitHub's blob API without parsing it here.
export async function onRequestPost({ request, env }) {
  if (!(await isAuthed(request, env))) return json({ error: 'auth' }, 401);

  const url = new URL(request.url);
  const path = url.searchParams.get('path') || '';
  if (!/^files\/[A-Za-z0-9._-]+\.pdf$/.test(path)) return json({ error: 'bad_path' }, 400);
  if (!request.body) return json({ error: 'empty_body' }, 400);

  const enc = new TextEncoder();
  const upstream = new ReadableStream({
    async start(controller) {
      controller.enqueue(enc.encode('{"content":"'));
      const reader = request.body.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);
        }
        controller.enqueue(enc.encode('","encoding":"base64"}'));
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  try {
    const blob = await createBlobStream(env, upstream);
    return json({ ok: true, sha: blob.sha, path });
  } catch (err) {
    return json({ error: 'github', message: String(err.message || err) }, 502);
  }
}
