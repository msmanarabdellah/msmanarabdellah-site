import fs from 'node:fs';
import path from 'node:path';

const ANALYTICS = `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "2de7a3f801dc48bc9672aae36d4e4345"}'></script><!-- End Cloudflare Web Analytics -->`;

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));

const esc = (s = '') => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const FAVICON = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230e6b5a'/%3E%3Ctext x='32' y='45' font-family='Georgia,serif' font-size='36' fill='%23faf7f0' text-anchor='middle'%3E%D9%85%3C/text%3E%3C/svg%3E">`;

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap" rel="stylesheet">`;

const CHIPS = `<div class="chips">
      <a class="chip" href="https://chat.whatsapp.com/E85zgsRr08N4x1TD8GqR7E" target="_blank" rel="noopener" title="ملخصات مس منار عبد اللاه"><span class="dot" aria-hidden="true"></span>جروب واتساب · ملخصات مس منار عبد اللاه</a>
      <a class="chip fb" href="https://www.facebook.com/mrsmanarabdellah" target="_blank" rel="noopener"><svg width="17" height="17" viewBox="0 0 24 24" fill="#1877f2" aria-hidden="true"><path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.89h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z"/></svg>صفحة الفيسبوك</a>
    </div>`;

const WA_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15c-1.53 0-3.03-.41-4.34-1.19l-.31-.18-3.11.82.83-3.04-.2-.32a8.2 8.2 0 0 1-1.26-4.33c0-4.54 3.7-8.23 8.24-8.23s8.23 3.69 8.23 8.23-3.69 8.24-8.08 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.39.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.06s.88 2.39 1 2.56c.12.17 1.73 2.65 4.19 3.71.59.25 1.04.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.14-1.18-.06-.11-.22-.17-.47-.29z"/></svg>`;

const uploadBlock = `<section>
    <div class="upload" id="upload">
      <h2>ارفع امتحانك</h2>
      <p class="hint" style="margin-bottom:0">صوّر ورقة الامتحان وابعتها لي على واتساب، وأنا أراجعها وأرد عليك.</p>
      <ol class="steps">
        <li>صوّر ورقة الامتحان بموبايلك، خليها واضحة وفي النور.</li>
        <li>دوس على الزرار اللي تحت.</li>
        <li>ابعت الصورة على واتساب، واكتب اسمك وفصلك في الرسالة.</li>
      </ol>
      <a class="btn wa" id="wa-upload" href="https://wa.me/201228436969">
        ${WA_ICON}
        ارفع امتحانك على واتساب
      </a>
      <p class="fine">لو الزرار مش فاتح، ابعت الصورة على نفس الرقم <b>0122 843 6969</b>.</p>
    </div>
  </section>`;

const FOOTER = `<footer>
  <div class="wrap">
    <span class="name">منار عبد اللاه</span>
    ملخصات ومراجعات · <a href="https://chat.whatsapp.com/E85zgsRr08N4x1TD8GqR7E" target="_blank" rel="noopener">جروب واتساب</a>
  </div>
</footer>

<script>
  (function () {
    var msg = "السلام عليكم مس منار،\\nمعايا امتحان.\\nاسمي: \\nفصلي: ";
    document.getElementById("wa-upload").href =
      "https://wa.me/201228436969?text=" + encodeURIComponent(msg);
  })();
</script>`;

const countLabel = (n) => n === 1 ? 'ملف واحد' : n === 2 ? 'ملفان' : n <= 10 ? `${n} ملفات` : `${n} ملفًا`;

function itemHtml(it) {
  const note = it.note ? `\n              <p class="note">${esc(it.note)}</p>` : '';
  const thumb = it.thumb
    ? `<img class="thumb" src="${esc(it.thumb)}" alt="${esc(it.alt || it.title)}" width="86" height="110" loading="lazy">`
    : `<span class="thumb thumb-empty" aria-hidden="true"></span>`;
  return `        <li class="item">
          <div class="item-top">
            ${thumb}
            <div class="item-text">
              <h4>${esc(it.title)}</h4>
              <p class="meta">${esc(it.meta)}</p>${note}
            </div>
          </div>
          <a class="btn" href="${esc(it.file)}" target="_blank" rel="noopener">افتح الملف</a>
          <a class="btn alt" href="${esc(it.file)}" download>تحميل PDF</a>
        </li>`;
}

function gradePage(g, items) {
  const sections = [];
  for (const it of items) {
    let sec = sections.find((s) => s.name === it.section);
    if (!sec) { sec = { name: it.section, items: [] }; sections.push(sec); }
    sec.items.push(it);
  }
  const body = sections.map((s) => `    <div class="subject">
      <div class="subject-head"><h3>${esc(s.name)}</h3><span class="count">${countLabel(s.items.length)}</span></div>
      <ul class="items">
${s.items.map(itemHtml).join('\n')}
      </ul>
    </div>`).join('\n\n');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(g.title)} — ملخصات منار عبد اللاه</title>
<meta name="description" content="${esc(g.desc)}">
<meta name="theme-color" content="#0e6b5a">
<meta property="og:title" content="${esc(g.title)} — ملخصات منار عبد اللاه">
<meta property="og:description" content="${esc(g.og)}">
${FAVICON}
${FONTS}
<link rel="stylesheet" href="style.css">
</head>
<body>

<header class="hero small">
  <div class="watermark" aria-hidden="true">منار عبد اللاه</div>
  <div class="wrap">
    <a class="back" href="/">→ كل الصفوف</a>
    <h1>${esc(g.title)}</h1>
    <p class="kicker" style="margin-top:8px">${esc(g.term)}</p>
    ${CHIPS}
  </div>
</header>

<main class="wrap">

  <section>
    <p class="hint" style="margin:18px 0 22px">الـPDF بيفتح على طول. عايز تحتفظ بالملف على جهازك؟ نزّله: على أندرويد من زرار التنزيل في المتصفح، وعلى الآيفون من زرار المشاركة ← «حفظ في الملفات».</p>

${body}

  </section>

  ${uploadBlock}

</main>

${FOOTER}

${ANALYTICS}
</body>
</html>
`;
}

function indexPage(grades) {
  const cards = grades.map((g) => {
    const items = data.items.filter((it) => it.grade === g.id && !it.hidden && !it.trashed);
    const strips = items.filter((it) => it.thumb).slice(0, 3)
      .map((it) => `<img src="${esc(it.thumb)}" alt="" width="56" height="72" loading="lazy">`).join('\n            ');
    const subs = g.subjectSummary || g.sections.map((s) => s.name).join(' و');
    const count = items.length === 1 ? 'ملف واحد' : `${items.length} ملفًا`;
    return `      <li>
        <a class="grade-card" href="grade-${esc(g.id)}.html">
          <div class="grade-card-head">
            <h2>${esc(g.title)}</h2>
            <span class="term">${esc(g.term)}</span>
          </div>
          <p class="grade-count">${count} · ${esc(subs)}</p>
          <div class="grade-strip" aria-hidden="true">
            ${strips}
          </div>
          <span class="go">ادخل شوف اللي موجود ←</span>
        </a>
      </li>`;
  }).join('\n');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ملخصات منار عبد اللاه</title>
<meta name="description" content="ملخصات ومراجعات منار عبد اللاه للصفوف الابتدائية، مرتبة بالصف والمادة، ورفع الامتحانات على واتساب.">
<meta name="theme-color" content="#0e6b5a">
<meta property="og:title" content="ملخصات منار عبد اللاه">
<meta property="og:description" content="اختار صفك، شوف اللي موجود، وارفع امتحانك على واتساب.">
<meta property="og:type" content="website">
${FAVICON}
${FONTS}
<link rel="stylesheet" href="style.css">
</head>
<body>

<header class="hero">
  <div class="watermark" aria-hidden="true">منار عبد اللاه</div>
  <div class="wrap">
    <p class="kicker">ملخصات ومراجعات</p>
    <h1>منار عبد اللاه</h1>
    <p class="latin">Ms. Manar Abdellah</p>
    <p class="lede">كل ملخصات الترم في مكان واحد. اختار صفك، شوف اللي موجود، وارفع امتحانك في ثانية.</p>
    ${CHIPS}
  </div>
</header>

<main class="wrap">

  <section id="grades">
    <h2>اختار صفك</h2>
    <p class="hint">كل صف فيه ملفاته مرتبة بالمادة.</p>

    <ul class="grades">
${cards}
    </ul>
  </section>

  ${uploadBlock}

</main>

${FOOTER}

${ANALYTICS}
</body>
</html>
`;
}

// ---- build ----
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const copyDir = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, to, { recursive: true });
};
fs.copyFileSync(path.join(ROOT, 'site/style.css'), path.join(DIST, 'style.css'));
copyDir(path.join(ROOT, 'files'), path.join(DIST, 'files'));
copyDir(path.join(ROOT, 'thumbs'), path.join(DIST, 'thumbs'));
copyDir(path.join(ROOT, 'admin'), path.join(DIST, 'admin'));

fs.writeFileSync(path.join(DIST, 'index.html'), indexPage(data.grades));
for (const g of data.grades) {
  const items = data.items.filter((it) => it.grade === g.id && !it.hidden && !it.trashed);
  fs.writeFileSync(path.join(DIST, `grade-${g.id}.html`), gradePage(g, items));
}

fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nDisallow: /admin\n`);
fs.writeFileSync(path.join(DIST, '_headers'), `/admin/*\n  X-Robots-Tag: noindex\n  Cache-Control: no-store\n\n/files/*\n  Cache-Control: public, max-age=3600\n\n/thumbs/*\n  Cache-Control: public, max-age=86400\n`);

console.log('built', data.items.length, 'items,', data.grades.length, 'grades');
