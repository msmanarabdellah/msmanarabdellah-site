const API = 'https://api.github.com';

function headers(env, extra = {}) {
  return {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'manar-site-admin',
    'X-GitHub-Api-Version': '2022-11-28',
    ...extra,
  };
}

function repoPath(env, p) {
  return `${API}/repos/${env.GH_OWNER}/${env.GH_REPO}${p}`;
}

async function gh(env, p, init = {}) {
  const res = await fetch(repoPath(env, p), { ...init, headers: headers(env, init.headers) });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!res.ok) {
    const err = new Error(`GitHub ${init.method || 'GET'} ${p} failed ${res.status}: ${typeof body === 'string' ? body : JSON.stringify(body)}`);
    err.status = res.status;
    throw err;
  }
  return body;
}

export function getFile(env, path) {
  return gh(env, `/contents/${path}?ref=${encodeURIComponent(env.GH_BRANCH || 'main')}`);
}

export async function readJsonFile(env, path) {
  const file = await getFile(env, path);
  const text = new TextDecoder().decode(Uint8Array.from(atob((file.content || '').replace(/\n/g, '')), (c) => c.charCodeAt(0)));
  return { sha: file.sha, data: JSON.parse(text) };
}

export async function createBlob(env, base64) {
  const body = JSON.stringify({ content: base64, encoding: 'base64' });
  return gh(env, '/git/blobs', { method: 'POST', body });
}

export async function createBlobStream(env, stream) {
  const res = await fetch(repoPath(env, '/git/blobs'), {
    method: 'POST',
    headers: headers(env, { 'Content-Type': 'application/json' }),
    body: stream,
    duplex: 'half',
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`blob stream failed ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

export async function commitEntries(env, entries, message) {
  const branch = env.GH_BRANCH || 'main';
  const ref = await gh(env, `/git/ref/heads/${branch}`);
  const headSha = ref.object.sha;
  const headCommit = await gh(env, `/git/commits/${headSha}`);
  const tree = await gh(env, '/git/trees', {
    method: 'POST',
    body: JSON.stringify({ base_tree: headCommit.tree.sha, tree: entries }),
  });
  const commit = await gh(env, '/git/commits', {
    method: 'POST',
    body: JSON.stringify({ message, tree: tree.sha, parents: [headSha] }),
  });
  await gh(env, `/git/refs/heads/${branch}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });
  return commit.sha;
}

export async function putJsonFile(env, path, data, message, extraEntries = []) {
  const blob = await createBlob(env, btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 1)))));
  const entries = [{ path, mode: '100644', type: 'blob', sha: blob.sha }, ...extraEntries];
  return commitEntries(env, entries, message);
}
