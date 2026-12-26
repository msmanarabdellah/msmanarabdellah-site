import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));
const base = 'https://msmanarabdellah.surge.sh/';
const wanted = new Set();
for (const it of data.items) {
  if (it.file) wanted.add(it.file);
  if (it.thumb) wanted.add(it.thumb);
}
let ok = 0, fail = [];
for (const rel of wanted) {
  const dest = path.join(ROOT, rel);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) { ok++; continue; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(base + encodeURI(rel));
  if (!res.ok) { fail.push(rel + ' ' + res.status); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  ok++;
}
console.log('ok', ok, 'fail', fail.length, fail.join(', '));
