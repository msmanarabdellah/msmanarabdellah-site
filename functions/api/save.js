import { isAuthed, json } from '../_lib/auth.js';
import { readJsonFile, createBlob, commitEntries, getFile } from '../_lib/gh.js';

const SITE_JSON = 'content/site.json';

function b64json(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data, null, 1));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function baseName(p) {
  return String(p || '').split('/').pop();
}

function safeName(s) {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .toLowerCase()
    .slice(0, 60);
}

async function loadSite(env) {
  const { data } = await readJsonFile(env, SITE_JSON);
  data.items = Array.isArray(data.items) ? data.items : [];
  data.grades = Array.isArray(data.grades) ? data.grades : [];
  return data;
}

function insertInSection(items, item) {
  let last = -1;
  items.forEach((it, i) => {
    if (it.grade === item.grade && it.section === item.section) last = i;
  });
  if (last === -1) items.push(item);
  else items.splice(last + 1, 0, item);
  return items;
}

export async function onRequestPost({ request, env }) {
  if (!(await isAuthed(request, env))) return json({ error: 'auth' }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const action = body.action;

  try {
    const site = await loadSite(env);
    const entries = [];
    let message = '';
    let result = {};

    if (action === 'upload') {
      const path = String(body.path || '');
      const sha = String(body.sha || '');
      if (!/^files\/[A-Za-z0-9._-]+\.pdf$/.test(path) || !sha) return json({ error: 'bad_upload' }, 400);

      const id = 'i' + Date.now().toString(36);
      const item = {
        id,
        grade: String(body.grade || '4'),
        section: String(body.section || '').trim() || 'ملفات',
        title: String(body.title || '').trim() || baseName(path).replace(/\.pdf$/i, ''),
        meta: String(body.meta || '').trim(),
        note: String(body.note || '').trim(),
        file: path,
        thumb: '',
        alt: String(body.alt || '').trim() || String(body.title || '').trim(),
        hidden: false,
        trashed: false,
      };

      if (body.thumb && /^data:image\/jpeg;base64,/.test(body.thumb)) {
        const thumbPath = 'thumbs/' + safeName(id + '-' + baseName(path).replace(/\.pdf$/i, '')) + '.jpg';
        const thumbBlob = await createBlob(env, body.thumb.split(',')[1]);
        item.thumb = thumbPath;
        entries.push({ path: thumbPath, mode: '100644', type: 'blob', sha: thumbBlob.sha });
      }

      insertInSection(site.items, item);
      entries.push({ path, mode: '100644', type: 'blob', sha });
      message = 'إضافة ملف: ' + item.title;
      result = { id };
    } else if (action === 'update') {
      const item = site.items.find((it) => it.id === body.id);
      if (!item) return json({ error: 'not_found' }, 404);
      for (const key of ['title', 'section', 'meta', 'note', 'alt']) {
        if (typeof body[key] === 'string') item[key] = body[key].trim();
      }
      if (typeof body.grade === 'string' && body.grade) item.grade = body.grade;
      message = 'تعديل كارت: ' + item.title;
      result = { id: item.id };
    } else if (action === 'trash') {
      const item = site.items.find((it) => it.id === body.id);
      if (!item) return json({ error: 'not_found' }, 404);
      const old = await getFile(env, item.file);
      const trashPath = 'trash/' + item.id + '-' + baseName(item.file);
      entries.push({ path: trashPath, mode: '100644', type: 'blob', sha: old.sha });
      entries.push({ path: item.file, mode: '100644', type: 'blob', sha: null });
      item.trashed = true;
      item.trashPath = trashPath;
      message = 'حذف مؤقت: ' + item.title;
      result = { id: item.id };
    } else if (action === 'restore') {
      const item = site.items.find((it) => it.id === body.id);
      if (!item || !item.trashPath) return json({ error: 'not_found' }, 404);
      const old = await getFile(env, item.trashPath);
      entries.push({ path: item.file, mode: '100644', type: 'blob', sha: old.sha });
      entries.push({ path: item.trashPath, mode: '100644', type: 'blob', sha: null });
      item.trashed = false;
      delete item.trashPath;
      message = 'استرجاع: ' + item.title;
      result = { id: item.id };
    } else if (action === 'purge') {
      const idx = site.items.findIndex((it) => it.id === body.id);
      if (idx < 0) return json({ error: 'not_found' }, 404);
      const item = site.items[idx];
      const p = item.trashPath || item.file;
      if (p) entries.push({ path: p, mode: '100644', type: 'blob', sha: null });
      if (item.thumb) entries.push({ path: item.thumb, mode: '100644', type: 'blob', sha: null });
      site.items.splice(idx, 1);
      message = 'حذف نهائي: ' + item.title;
      result = { id: item.id };
    } else if (action === 'move') {
      const idx = site.items.findIndex((it) => it.id === body.id);
      if (idx < 0) return json({ error: 'not_found' }, 404);
      const item = site.items[idx];
      const siblings = site.items
        .map((it, i) => ({ it, i }))
        .filter(({ it }) => it.grade === item.grade && it.section === item.section && !it.trashed);
      const pos = siblings.findIndex(({ i }) => i === idx);
      const swapWith = body.dir === 'up' ? siblings[pos - 1] : siblings[pos + 1];
      if (!swapWith) return json({ error: 'edge' }, 400);
      site.items[idx] = swapWith.it;
      site.items[swapWith.i] = item;
      message = 'ترتيب: ' + item.title;
      result = { id: item.id };
    } else {
      return json({ error: 'unknown_action' }, 400);
    }

    entries.push({ path: SITE_JSON, mode: '100644', type: 'blob', sha: (await createBlob(env, b64json(site))).sha });
    const commit = await commitEntries(env, entries, message);
    return json({ ok: true, commit, ...result });
  } catch (err) {
    return json({ error: 'github', message: String(err.message || err) }, 502);
  }
}
