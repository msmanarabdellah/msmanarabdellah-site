'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const state = { site: null, grade: null, editing: null, busy: false };

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
}

function showLogin() {
  $('#login').hidden = false;
  $('#panel').hidden = true;
  $('#logout').hidden = true;
  $('#pw').focus();
}

function showPanel() {
  $('#login').hidden = true;
  $('#panel').hidden = false;
  $('#logout').hidden = false;
}

async function api(path, opts = {}) {
  const { noSessionRedirect, ...init } = opts;
  const res = await fetch(path, { credentials: 'same-origin', ...init });
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (res.status === 401) {
    if (noSessionRedirect) throw new Error(data.error || 'unauthorized');
    showLogin();
    throw new Error('انتهت الجلسة، ادخلي تاني');
  }
  if (!res.ok) throw new Error(data.message || data.error || ('خطأ ' + res.status));
  return data;
}

function setStatus(el, text, isErr) {
  const node = typeof el === 'string' ? $(el) : el;
  if (!node) return;
  node.textContent = text || '';
  node.style.color = isErr ? '#a3352b' : '';
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function gradeOf(id) {
  return (state.site.grades || []).find((g) => g.id === id);
}

function itemsOf(gradeId, includeTrashed = false) {
  return state.site.items.filter((it) => it.grade === gradeId && (includeTrashed || !it.trashed));
}

function renderTabs() {
  const tabs = $('#tabs');
  tabs.innerHTML = '';
  for (const g of state.site.grades) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = g.title;
    btn.className = g.id === state.grade ? 'active' : '';
    btn.onclick = () => {
      state.grade = g.id;
      hideForms();
      render();
    };
    tabs.appendChild(btn);
  }
}

function renderSections() {
  const names = new Set(['ساينس', 'دراسات اجتماعية', 'تكنولوجيا المعلومات والاتصالات (ICT)', 'التربية الدينية', 'لغة عربية', 'رياضيات']);
  for (const it of state.site.items) names.add(it.section);
  const dl = $('#section-list');
  dl.innerHTML = [...names].filter(Boolean).map((n) => '<option value="' + esc(n) + '"></option>').join('');
}

function itemCard(it, opts = {}) {
  const el = document.createElement('div');
  el.className = 'item';
  const thumb = it.thumb
    ? '<img src="' + esc(it.thumb.charAt(0) === '/' ? it.thumb : '/' + it.thumb) + '" alt="" loading="lazy">'
    : '<div class="ph"></div>';
  el.innerHTML =
    thumb +
    '<div class="item-body">' +
      '<h4>' + esc(it.title) + '</h4>' +
      '<p>' + esc(it.meta || '') + '</p>' +
      (it.note ? '<p>' + esc(it.note) + '</p>' : '') +
      '<div class="item-actions"></div>' +
    '</div>';

  const actions = el.querySelector('.item-actions');
  const add = (label, cls, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.onclick = fn;
    actions.appendChild(b);
  };

  if (opts.trash) {
    add('استرجاع', 'ghost', () => act('restore', it, 'اتسترجع'));
    add('حذف نهائي', 'danger', () => {
      if (confirm('حذف نهائي لـ«' + it.title + '»؟ مش هينفع نرجّعه.')) act('purge', it, 'اتحذف نهائي');
    });
  } else {
    add('تعديل', 'ghost', () => openEdit(it));
    add('أعلى', 'ghost', () => act('move', it, 'اتحرك', { dir: 'up' }));
    add('أسفل', 'ghost', () => act('move', it, 'اتحرك', { dir: 'down' }));
    add('حذف', 'danger', () => {
      if (confirm('حذف «' + it.title + '»؟ هيروح للمحذوفات وينفع ترجعيه.')) act('trash', it, 'اتحذف');
    });
  }
  return el;
}

function renderList() {
  const box = $('#list');
  box.innerHTML = '';
  const items = itemsOf(state.grade);
  $('#count-label').textContent = items.length === 1 ? 'ملف واحد' : items.length + ' ملف';

  if (!items.length) {
    box.innerHTML = '<p class="muted">مفيش ملفات في الصف ده لسه. دوسي «+ ملف جديد».</p>';
  }

  const seen = [];
  for (const it of items) {
    if (!seen.includes(it.section)) {
      seen.push(it.section);
      const h = document.createElement('div');
      h.className = 'subject';
      h.textContent = it.section;
      box.appendChild(h);
    }
    box.appendChild(itemCard(it));
  }

  const trashed = state.site.items.filter((it) => it.trashed);
  const tbox = $('#trash-list');
  tbox.innerHTML = '';
  if (!trashed.length) tbox.innerHTML = '<p class="muted">مفيش حاجة محذوفة.</p>';
  for (const it of trashed) tbox.appendChild(itemCard(it, { trash: true }));
}

function render() {
  if (!state.site) return;
  if (!state.grade) state.grade = state.site.grades[0] && state.site.grades[0].id;
  renderTabs();
  renderSections();
  renderList();
}

function hideForms() {
  $('#upload-form').hidden = true;
  $('#edit-form').hidden = true;
  state.editing = null;
}

function openEdit(it) {
  state.editing = it;
  $('#upload-form').hidden = true;
  $('#edit-form').hidden = false;
  $('#e-title').value = it.title || '';
  $('#e-section').value = it.section || '';
  $('#e-meta').value = it.meta || '';
  $('#e-note').value = it.note || '';
  $('#e-alt').value = it.alt || '';
  setStatus('#e-status', '');
  $('#edit-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function act(action, it, doneMsg, extra = {}) {
  if (state.busy) return;
  state.busy = true;
  setStatus('#status', 'لحظة…');
  try {
    await api('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id: it.id, ...extra }),
    });
    await load();
    setStatus('#status', doneMsg + ' · الموقع هيتحدّث خلال دقيقة');
  } catch (err) {
    setStatus('#status', String(err.message || err), true);
  } finally {
    state.busy = false;
  }
}

async function load() {
  const data = await api('/api/state');
  state.site = data.site;
  if (!state.grade || !gradeOf(state.grade)) {
    state.grade = state.site.grades[0] && state.site.grades[0].id;
  }
  render();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || '');
      resolve(s.slice(s.indexOf(',') + 1));
    };
    reader.onerror = () => reject(new Error('مش قادر يقرا الملف'));
    reader.readAsDataURL(file);
  });
}

async function pdfInfo(file) {
  const out = { pages: 0, thumb: '' };
  if (!window.pdfjsLib) return out;
  try {
    const buf = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: buf }).promise;
    out.pages = doc.numPages || 0;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 430 / base.width });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    out.thumb = canvas.toDataURL('image/jpeg', 0.72);
    doc.destroy();
  } catch (err) {
    out.thumb = '';
  }
  return out;
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

async function onUpload(ev) {
  ev.preventDefault();
  if (state.busy) return;
  const file = $('#u-file').files[0];
  if (!file) return;

  const title = $('#u-title').value.trim();
  const section = $('#u-section').value.trim();
  const note = $('#u-note').value.trim();
  if (!title || !section) {
    setStatus('#u-status', 'اكتبي الاسم والقسم', true);
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    setStatus('#u-status', 'الملف أكبر من ٢٥ ميجا — الموقع مش بيقبل أكبر من كده.', true);
    return;
  }

  state.busy = true;
  $('#u-submit').disabled = true;
  try {
    setStatus('#u-status', 'بقرا الملف…');
    const info = await pdfInfo(file);
    const mb = (file.size / (1024 * 1024)).toFixed(1).replace(/\.0$/, '');
    const autoMeta = (info.pages ? info.pages + ' صفحة · ' : '') + mb + ' ميجا · PDF';
    const meta = $('#u-meta').value.trim() || autoMeta;

    setStatus('#u-status', 'بجهّز الرفع…');
    const base64 = await fileToBase64(file);
    const slug = slugify(title) || 'file';
    const path = 'files/' + slug + '-' + Date.now().toString(36) + '.pdf';

    setStatus('#u-status', 'بترفع الملف… (' + mb + ' ميجا)');
    const up = await api('/api/upload?path=' + encodeURIComponent(path), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: base64,
    });

    setStatus('#u-status', 'بحفظ الكارت…');
    await api('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upload',
        path: up.path,
        sha: up.sha,
        grade: state.grade,
        section,
        title,
        meta,
        note,
        alt: title,
        thumb: info.thumb,
      }),
    });

    $('#upload-form').reset();
    hideForms();
    await load();
    setStatus('#status', 'الملف اترفع · الموقع هيتحدّث خلال دقيقة');
  } catch (err) {
    setStatus('#u-status', String(err.message || err), true);
  } finally {
    state.busy = false;
    $('#u-submit').disabled = false;
  }
}

async function onEdit(ev) {
  ev.preventDefault();
  if (!state.editing || state.busy) return;
  state.busy = true;
  try {
    setStatus('#e-status', 'بحفظ…');
    await api('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update',
        id: state.editing.id,
        title: $('#e-title').value,
        section: $('#e-section').value,
        meta: $('#e-meta').value,
        note: $('#e-note').value,
        alt: $('#e-alt').value,
      }),
    });
    hideForms();
    await load();
    setStatus('#status', 'اتحفظ · الموقع هيتحدّث خلال دقيقة');
  } catch (err) {
    setStatus('#e-status', String(err.message || err), true);
  } finally {
    state.busy = false;
  }
}

async function onLogin(ev) {
  ev.preventDefault();
  const pw = $('#pw').value;
  setStatus('#login-err', '');
  try {
    await api('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
      noSessionRedirect: true,
    });
    $('#pw').value = '';
    showPanel();
    await load();
  } catch (err) {
    const msg = String(err.message || err);
    setStatus('#login-err', msg === 'wrong_password' ? 'كلمة السر غلط' : msg, true);
  }
}

async function onChangePassword(ev) {
  ev.preventDefault();
  const current = $('#pw-current').value;
  const next = $('#pw-next').value;
  const next2 = $('#pw-next2').value;
  if (next !== next2) {
    setStatus('#pw-status', 'التأكيد مش مطابق', true);
    return;
  }
  if (next.length < 8) {
    setStatus('#pw-status', 'كلمة السر الجديدة لازم ٨ حروف على الأقل', true);
    return;
  }
  try {
    setStatus('#pw-status', 'بحفظ…');
    await api('/api/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current, next }),
      noSessionRedirect: true,
    });
    $('#pw-form').reset();
    setStatus('#pw-status', 'اتغيرت. استخدمي الجديدة من المرة الجاية.');
  } catch (err) {
    const msg = String(err.message || err);
    setStatus('#pw-status', msg === 'wrong_password' ? 'كلمة السر الحالية غلط' : msg, true);
  }
}

$('#login-form').addEventListener('submit', onLogin);
$('#pw-form').addEventListener('submit', onChangePassword);
$('#upload-form').addEventListener('submit', onUpload);
$('#edit-form').addEventListener('submit', onEdit);
$('#new-btn').addEventListener('click', () => {
  $('#edit-form').hidden = true;
  $('#upload-form').hidden = false;
  $('#u-title').value = '';
  $('#u-note').value = '';
  $('#u-meta').value = '';
  $('#u-file').value = '';
  setStatus('#u-status', '');
  $('#upload-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('#u-cancel').addEventListener('click', () => hideForms());
$('#e-cancel').addEventListener('click', () => hideForms());
$('#logout').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
  state.site = null;
  showLogin();
});

(async function init() {
  try {
    await load();
    showPanel();
  } catch (err) {
    showLogin();
  }
})();
