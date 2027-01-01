/* Portfolio dashboard: edits data/*.json and assets through the GitHub API.
   No backend: the token lives in this browser only and is sent only to api.github.com. */

const OWNER = 'Zeyad-101';
const REPO = 'Zeyad-101.github.io';
const BRANCH = 'main';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const TOKEN_KEY = 'zw-dashboard-token';
const CV_PATH = 'assets/Zeyad_Waled_CV.pdf';

/* -------------------------------------------------------------------------
   What can be edited, and how
   ------------------------------------------------------------------------- */
const F = {
  text: (key, label, o = {}) => ({ key, label, type: 'text', ...o }),
  area: (key, label, o = {}) => ({ key, label, type: 'textarea', wide: true, ...o }),
  lines: (key, label, o = {}) => ({ key, label, type: 'lines', wide: true, ...o }),
  pairs: (key, label, cols, o = {}) => ({ key, label, type: 'pairs', cols, wide: true, ...o }),
  bool: (key, label, o = {}) => ({ key, label, type: 'bool', ...o }),
  image: (key, label, o = {}) => ({ key, label, type: 'image', wide: true, ...o }),
};

const SECTIONS = {
  projects: {
    label: 'Projects', file: 'data/projects.json',
    groups: [
      {
        key: 'featured', label: 'Featured (big cards)', noun: 'project',
        title: p => p.title, sub: p => p.tag,
        blank: () => ({ slug: '', tag: '', title: 'New project', description: '', highlights: [], stack: [], links: [{ label: 'Source', url: 'https://github.com/Zeyad-101/' }] }),
        fields: [
          F.text('title', 'Title'),
          F.text('tag', 'Tag', { hint: 'e.g. Web app, Embedded · AI.' }),
          F.area('description', 'Description', { hint: 'One or two sentences.' }),
          F.lines('highlights', 'Highlights', { hint: 'One per line. Optional. Two or three is plenty.' }),
          F.lines('stack', 'Stack', { hint: 'One technology per line.', rows: 4 }),
          F.pairs('links', 'Links', [['label', 'Label', 'Live demo'], ['url', 'URL', 'https://…']]),
          F.image('image', 'Screenshot', { hint: 'Shown whole, never cropped. JobOps, Midan and Khatak show their own drawing instead (EXHIBITS in script.js). 16:10 fills the card. Without an image, the terminal lines below are shown instead.' }),
          F.text('imageAlt', 'Image description', { optional: true, hint: 'For screen readers.' }),
          F.text('slug', 'Short name', { hint: 'Used to name uploaded screenshots, e.g. keypeer.' }),
          F.lines('terminal', 'Terminal lines', { optional: true, code: true, hint: 'Shown when there is no screenshot. Leading spaces are kept.' }),
        ],
      },
      {
        key: 'more', label: 'More projects (compact list)', noun: 'project',
        title: p => p.title, sub: p => p.tag,
        blank: () => ({ title: 'New project', tag: '', line: '', url: 'https://github.com/Zeyad-101/', label: 'Source' }),
        fields: [
          F.text('title', 'Title'),
          F.text('tag', 'Tag'),
          F.area('line', 'One-line description', { rows: 2 }),
          F.text('url', 'Link'),
          F.text('label', 'Link type', { hint: 'Source shows “View source” and Live shows “Try demo”. The whole row is the link.' }),
          F.image('image', 'Thumbnail', { optional: true, hint: 'Visitors can enlarge this preview on any device.' }),
        ],
      },
    ],
  },
  experience: {
    label: 'Experience', file: 'data/experience.json',
    groups: [{
      key: null, label: 'Roles (newest first)', noun: 'role',
      title: j => j.role, sub: j => j.dateRange,
      blank: () => ({ role: 'New role', org: '', dateRange: '', metrics: [], bullets: [] }),
      fields: [
        F.text('role', 'Role'),
        F.text('dateRange', 'Dates', { hint: 'e.g. Aug 2026 – Sep 2026' }),
        F.text('org', 'Organisation · place', { wide: true }),
        F.pairs('metrics', 'Big numbers', [['number', 'Number', '150+'], ['label', 'Label', 'interviews processed']], { hint: 'Optional. Up to three, shown in amber. Keep each number short.' }),
        F.lines('bullets', 'Bullets', { hint: 'One per line.' }),
      ],
    }],
  },
  education: {
    label: 'Education', file: 'data/education.json',
    groups: [{
      key: null, label: 'Degrees', noun: 'degree',
      title: e => e.degree, sub: e => e.dateRange,
      blank: () => ({ degree: 'New degree', school: '', dateRange: '', details: [] }),
      fields: [
        F.text('degree', 'Degree'),
        F.text('dateRange', 'Dates', { hint: 'e.g. Expected Jun 2029' }),
        F.text('school', 'School', { wide: true }),
        F.lines('details', 'Details', { hint: 'One per line, e.g. GPA, coursework.' }),
      ],
    }],
  },
  achievements: {
    label: 'Awards & volunteering', file: 'data/achievements.json',
    groups: [{
      key: null, label: 'Entries', noun: 'entry',
      title: a => a.title, sub: a => (a.highlighted ? '★ gold' : a.meta || ''),
      blank: () => ({ title: 'New award', meta: '', description: '', highlighted: false }),
      fields: [
        F.text('title', 'Title'),
        F.text('meta', 'Organisation · date', { optional: true, hint: 'e.g. IEEE Egypt · Mar 2027' }),
        F.area('description', 'Description', { optional: true }),
        F.bool('volunteer', 'Show under Volunteering'),
        F.bool('highlighted', 'Gold highlight'),
      ],
    }],
  },
  skills: {
    label: 'Skills', file: 'data/skills.json',
    groups: [{
      key: null, label: 'Categories', noun: 'category',
      title: s => s.category, sub: s => `${(s.items || []).length} items`,
      blank: () => ({ category: 'New category', primary: false, items: [] }),
      fields: [
        F.text('category', 'Category'),
        F.bool('primary', 'Highlight this category'),
        F.lines('items', 'Items', { hint: 'One per line.', rows: 6 }),
      ],
    }],
  },
};

/* -------------------------------------------------------------------------
   Small helpers
   ------------------------------------------------------------------------- */
const $ = id => document.getElementById(id);
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n && k !== 'list') n[k] = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat().filter(k => k != null && k !== false));
  return n;
}
const toB64 = str => { const b = new TextEncoder().encode(str); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const fromB64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const blobToB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
const slugify = s => String(s || 'image').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image';
const serialize = data => JSON.stringify(data, null, 2) + '\n';

let toastTimer;
function toast(msg, kind = '') {
  const t = $('toast');
  t.textContent = msg; t.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), kind === 'bad' ? 7000 : 3500);
}

/* -------------------------------------------------------------------------
   GitHub API
   ------------------------------------------------------------------------- */
let token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';

async function gh(path, opts = {}) {
  const res = await fetch(path.startsWith('http') ? path : API + path, {
    cache: 'no-store',
    ...opts,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.message || res.statusText);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

async function getSha(path) {
  try { return (await gh(`/contents/${path}?ref=${BRANCH}`)).sha; }
  catch (e) { if (e.status === 404) return undefined; throw e; }
}

async function putFile(path, b64, message, sha) {
  const r = await gh(`/contents/${path}`, {
    method: 'PUT',
    body: JSON.stringify({ message, content: b64, branch: BRANCH, ...(sha ? { sha } : {}) }),
  });
  return r.content.sha;
}

function explain(e) {
  if (e.status === 401) return 'GitHub rejected the token. Check it was copied in full and has not expired.';
  if (e.status === 403) return 'The token is not allowed to do that. Give it Contents: Read and write on Zeyad-101.github.io.';
  if (e.status === 404) return 'The token cannot see Zeyad-101.github.io. Set Repository access to that repo.';
  if (e.status === 409) return 'This file changed on GitHub since you opened the dashboard. Reload the page, then make your edit again.';
  if (e.status === 422) return 'GitHub refused the file: ' + e.message;
  return 'GitHub request failed: ' + e.message;
}

/* -------------------------------------------------------------------------
   Sign in
   ------------------------------------------------------------------------- */
async function connect(t, remember) {
  token = t;
  const repo = await gh('');
  if (!repo.permissions?.push) {
    const e = new Error('read-only'); e.status = 403; throw e;
  }
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, t);
}

function showLogin(message) {
  $('app').hidden = true;
  $('login').hidden = false;
  const err = $('login-error');
  err.hidden = !message; err.textContent = message || '';
  $('token').focus();
}

$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = e.submitter; btn.disabled = true; btn.textContent = 'Connecting…';
  try {
    await connect($('token').value.trim(), $('remember').checked);
    $('token').value = '';
    start();
  } catch (err) {
    token = '';
    showLogin(explain(err));
  } finally {
    btn.disabled = false; btn.textContent = 'Connect';
  }
});

$('logout').addEventListener('click', () => {
  if (dirtyFiles().length && !confirm('You have unsaved changes. Sign out anyway?')) return;
  localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY);
  token = ''; files = {};
  showLogin();
});

/* -------------------------------------------------------------------------
   State
   ------------------------------------------------------------------------- */
let files = {};          // name -> { data, sha, original }
let current = 'projects';
const openItems = new WeakSet();

const dirtyFiles = () => Object.keys(files).filter(n => serialize(files[n].data) !== files[n].original);

function refreshDirty() {
  const dirty = dirtyFiles();
  $('savebar').hidden = dirty.length === 0;
  $('dirty-label').textContent = dirty.length
    ? `Unsaved: ${dirty.map(n => SECTIONS[n].label).join(', ')}`
    : '';
  document.querySelectorAll('.side-nav button').forEach(b => {
    b.querySelector('.dot').hidden = !dirty.includes(b.dataset.section);
  });
}

async function loadAll() {
  const names = Object.keys(SECTIONS);
  const results = await Promise.all(names.map(n => gh(`/contents/${SECTIONS[n].file}?ref=${BRANCH}`)));
  files = {};
  results.forEach((r, i) => {
    const text = fromB64(r.content);
    const data = JSON.parse(text);
    files[names[i]] = { data, sha: r.sha, original: serialize(data) };
  });
}

async function start() {
  $('login').hidden = true;
  $('app').hidden = false;
  renderNav();
  try {
    await loadAll();
    render();
    refreshDeploy();
  } catch (e) {
    if (e.status === 401 || e.status === 404) return showLogin(explain(e));
    $('main').replaceChildren(el('p', { class: 'error' }, explain(e)));
  }
}

/* -------------------------------------------------------------------------
   Rendering
   ------------------------------------------------------------------------- */
function renderNav() {
  const nav = $('side-nav');
  const entries = [...Object.entries(SECTIONS).map(([k, s]) => [k, s.label]), ['files', 'CV & files']];
  nav.replaceChildren(...entries.map(([key, label]) =>
    el('button', {
      type: 'button', 'data-section': key, 'aria-current': String(key === current),
      onclick: () => { current = key; renderNav(); render(); refreshDirty(); window.scrollTo(0, 0); },
    }, label, el('span', { class: 'dot', hidden: true }))));
}

function render() {
  const main = $('main');
  if (current === 'files') return main.replaceChildren(renderFilesPage());
  const section = SECTIONS[current];
  const file = files[current];
  if (!file) return;

  main.replaceChildren(
    el('div', { class: 'page-head' },
      el('div', {}, el('h1', {}, section.label), el('span', { class: 'file' }, section.file))),
    ...section.groups.map(g => renderGroup(g, file)),
    renderRaw(file),
  );
  refreshDirty();
}

function listFor(group, file) {
  if (!group.key) return file.data;
  if (!Array.isArray(file.data[group.key])) file.data[group.key] = [];
  return file.data[group.key];
}

function renderGroup(group, file) {
  const list = listFor(group, file);
  const items = el('div', { class: 'items' });
  const draw = () => items.replaceChildren(...list.map((obj, i) => renderItem(group, list, obj, i, draw)));
  draw();
  return el('section', { class: 'group' },
    el('div', { class: 'group-head' },
      el('h2', {}, `${group.label} · ${list.length}`),
      el('button', {
        type: 'button', class: 'small-btn',
        onclick: () => { const o = group.blank(); list.unshift(o); openItems.add(o); render(); },
      }, `+ Add ${group.noun}`)),
    items);
}

function renderItem(group, list, obj, i, redraw) {
  const titleEl = el('span', { class: 'item-title' });
  const subEl = el('span', { class: 'item-sub' });
  const refreshTitle = () => {
    const t = (group.title(obj) || '').trim();
    titleEl.textContent = t || `Untitled ${group.noun}`;
    titleEl.classList.toggle('empty', !t);
    subEl.textContent = group.sub?.(obj) || '';
  };
  refreshTitle();

  const move = (d) => e => {
    e.preventDefault();
    const j = i + d; if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    redraw(); refreshDirty();
  };
  const remove = e => {
    e.preventDefault();
    const name = (group.title(obj) || `this ${group.noun}`).trim();
    if (!confirm(`Remove "${name}"? You can still Discard before saving.`)) return;
    list.splice(i, 1);
    render();
  };

  const onChange = () => { refreshTitle(); refreshDirty(); };
  const details = el('details', { class: 'item', open: openItems.has(obj), ontoggle: e => (e.target.open ? openItems.add(obj) : openItems.delete(obj)) },
    el('summary', {},
      titleEl, subEl,
      el('span', { class: 'item-tools' },
        el('button', { type: 'button', class: 'icon-btn', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0, onclick: move(-1) }, '↑'),
        el('button', { type: 'button', class: 'icon-btn', title: 'Move down', 'aria-label': 'Move down', disabled: i === list.length - 1, onclick: move(1) }, '↓'),
        el('button', { type: 'button', class: 'icon-btn danger', title: 'Remove', 'aria-label': 'Remove', onclick: remove }, '✕'))),
    el('div', { class: 'item-body' }, group.fields.map(f => renderField(f, obj, onChange))));
  return details;
}

let uid = 0;
function renderField(f, obj, onChange) {
  const id = `f${++uid}`;
  const wrap = el('div', { class: `field${f.wide ? ' wide' : ''}` });
  const label = el('label', { class: 'field-label', for: id }, f.label);
  const hint = f.hint ? el('p', { class: 'hint' }, f.hint) : '';
  const set = v => {
    if (f.optional && (v === '' || (Array.isArray(v) && !v.length))) delete obj[f.key];
    else obj[f.key] = v;
    onChange();
  };

  if (f.type === 'text') {
    wrap.append(label, el('input', { id, type: 'text', value: obj[f.key] ?? '', oninput: e => set(e.target.value) }), hint);
  } else if (f.type === 'textarea') {
    wrap.append(label, el('textarea', { id, rows: f.rows || 3, value: obj[f.key] ?? '', oninput: e => set(e.target.value) }), hint);
  } else if (f.type === 'lines') {
    wrap.append(label, el('textarea', {
      id, rows: f.rows || 4, class: f.code ? 'code' : '', value: (obj[f.key] || []).join('\n'),
      oninput: e => set(e.target.value.split('\n').map(l => (f.code ? l.replace(/\s+$/, '') : l.trim())).filter(l => l.trim() !== '')),
    }), hint);
  } else if (f.type === 'bool') {
    wrap.append(el('label', { class: 'toggle' },
      el('input', { type: 'checkbox', checked: !!obj[f.key], onchange: e => set(e.target.checked) }), f.label));
  } else if (f.type === 'pairs') {
    if (!Array.isArray(obj[f.key])) obj[f.key] = [];
    const arr = obj[f.key];
    const rows = el('div', { class: 'pairs' });
    const draw = () => rows.replaceChildren(...arr.map((row, i) => el('div', { class: 'pair' },
      ...f.cols.map(([k, name, ph]) => el('input', { type: 'text', value: row[k] ?? '', placeholder: ph, 'aria-label': name, oninput: e => { row[k] = e.target.value; onChange(); } })),
      el('button', { type: 'button', class: 'icon-btn danger', 'aria-label': 'Remove row', onclick: () => { arr.splice(i, 1); draw(); onChange(); } }, '✕'))));
    draw();
    wrap.append(el('span', { class: 'field-label' }, f.label), rows,
      el('button', { type: 'button', class: 'small-btn', onclick: () => { arr.push(Object.fromEntries(f.cols.map(([k]) => [k, '']))); draw(); onChange(); rows.lastChild?.querySelector('input')?.focus(); } }, '+ Add row'),
      hint);
  } else if (f.type === 'image') {
    wrap.append(label, renderImageField(f, obj, id, set), hint);
  }
  return wrap;
}

function renderImageField(f, obj, id, set) {
  const thumb = el('div', { class: 'thumb' });
  const path = el('input', { id, type: 'text', value: obj[f.key] ?? '', placeholder: 'assets/projects/…', oninput: e => { set(e.target.value.trim()); paint(); } });
  const picker = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => upload(e.target.files[0]) });
  const upBtn = el('button', { type: 'button', class: 'small-btn', onclick: () => picker.click() }, 'Upload image');
  function paint() {
    const p = obj[f.key];
    thumb.style.backgroundImage = p ? `url("../${p.replace(/"/g, '')}")` : '';
    thumb.textContent = p ? '' : 'no image';
  }
  async function upload(file) {
    if (!file) return;
    upBtn.disabled = true; upBtn.textContent = 'Uploading…';
    try {
      const blob = await shrinkImage(file);
      const name = `assets/projects/${slugify(obj.slug || obj.title)}-${Date.now().toString(36)}.jpg`;
      await putFile(name, await blobToB64(blob), `Upload ${name} via dashboard`);
      path.value = name; set(name);
      thumb.style.backgroundImage = `url("${URL.createObjectURL(blob)}")`; thumb.textContent = '';
      toast('Image uploaded. Save & publish to show it on the site.', 'good');
    } catch (e) {
      toast(e.status ? explain(e) : 'Could not read that image file.', 'bad');
    } finally {
      upBtn.disabled = false; upBtn.textContent = 'Upload image'; picker.value = '';
    }
  }
  paint();
  return el('div', { class: 'image-field' }, thumb,
    el('div', {}, path, el('div', { class: 'image-actions' }, upBtn,
      el('button', { type: 'button', class: 'small-btn', onclick: () => { path.value = ''; set(''); delete obj.imageAlt; paint(); } }, 'Remove image')), picker));
}

// Screenshots are resized to 1400px wide JPEGs so the site stays fast.
async function shrinkImage(file) {
  const bmp = await createImageBitmap(file);
  const w = Math.min(1400, bmp.width), h = Math.round(bmp.height * (w / bmp.width));
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0C101C'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', 0.85));
}

function renderRaw(file) {
  const ta = el('textarea', { class: 'code', spellcheck: false, value: serialize(file.data), 'aria-label': 'Raw JSON' });
  const err = el('span', { class: 'error' });
  return el('details', { class: 'raw', ontoggle: e => { if (e.target.open) ta.value = serialize(file.data); } },
    el('summary', {}, 'Advanced: edit raw JSON'),
    ta,
    el('div', { class: 'row' },
      el('button', {
        type: 'button', class: 'small-btn', onclick: () => {
          try { file.data = JSON.parse(ta.value); err.textContent = ''; render(); toast('JSON applied. Save & publish when ready.'); }
          catch (e) { err.textContent = 'Not valid JSON: ' + e.message; }
        },
      }, 'Apply JSON'), err));
}

function renderFilesPage() {
  const picker = el('input', { type: 'file', accept: 'application/pdf', hidden: true });
  const btn = el('button', { type: 'button', class: 'btn btn-primary', onclick: () => picker.click() }, 'Upload new CV (PDF)');
  picker.addEventListener('change', async () => {
    const file = picker.files[0]; if (!file) return;
    if (file.type !== 'application/pdf') return toast('The CV must be a PDF.', 'bad');
    btn.disabled = true; btn.textContent = 'Uploading…';
    try {
      await putFile(CV_PATH, await blobToB64(file), 'Update CV via dashboard', await getSha(CV_PATH));
      toast('CV replaced. It will be live in about a minute.', 'good');
      watchDeploy();
    } catch (e) { toast(explain(e), 'bad'); }
    finally { btn.disabled = false; btn.textContent = 'Upload new CV (PDF)'; picker.value = ''; }
  });
  return el('div', {},
    el('div', { class: 'page-head' }, el('h1', {}, 'CV & files')),
    el('div', { class: 'card file-card' },
      el('h2', {}, 'CV'),
      el('p', { class: 'muted' }, 'Replaces ', el('span', { class: 'mono' }, CV_PATH), ', which the "Download CV" button serves. This publishes straight away.'),
      el('div', { class: 'image-actions' }, btn, el('a', { class: 'small-btn', href: `../${CV_PATH}`, target: '_blank', rel: 'noopener' }, 'Open current CV')),
      picker),
    el('div', { class: 'card file-card' },
      el('h2', {}, 'Project images'),
      el('p', { class: 'muted' }, 'Upload screenshots from each project in Projects → Featured. They are resized to 1400px JPEGs and saved in assets/projects/.')));
}

/* -------------------------------------------------------------------------
   Save, discard, preview
   ------------------------------------------------------------------------- */
$('save').addEventListener('click', async () => {
  const dirty = dirtyFiles(); if (!dirty.length) return;
  const btn = $('save'); btn.disabled = true; btn.textContent = 'Publishing…';
  try {
    for (const name of dirty) {
      const f = files[name];
      const text = serialize(f.data);
      f.sha = await putFile(SECTIONS[name].file, toB64(text), `Update ${SECTIONS[name].label.toLowerCase()} via dashboard`, f.sha);
      f.original = text;
    }
    refreshDirty();
    toast('Published. The live site updates in about a minute.', 'good');
    watchDeploy();
  } catch (e) {
    toast(explain(e), 'bad');
  } finally {
    btn.disabled = false; btn.textContent = 'Save & publish';
  }
});

$('discard').addEventListener('click', () => {
  if (!confirm('Throw away all unsaved changes?')) return;
  for (const f of Object.values(files)) f.data = JSON.parse(f.original);
  render();
});

$('preview').addEventListener('click', () => {
  const draft = Object.fromEntries(Object.entries(files).map(([n, f]) => [n, f.data]));
  localStorage.setItem('zw-preview', JSON.stringify(draft));
  window.open('../?preview', '_blank', 'noopener');
});

window.addEventListener('beforeunload', e => { if (dirtyFiles().length) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('app').hidden) { e.preventDefault(); $('save').click(); }
});

/* -------------------------------------------------------------------------
   Deploy status (GitHub Actions)
   ------------------------------------------------------------------------- */
let deployTimer;
async function refreshDeploy() {
  const box = $('deploy'), label = box.querySelector('span');
  try {
    const { workflow_runs: [run] = [] } = await gh(`/actions/runs?per_page=1&branch=${BRANCH}`);
    if (!run) { label.textContent = 'No deploys yet'; return false; }
    const busy = run.status !== 'completed';
    const ok = run.conclusion === 'success';
    box.className = `deploy ${busy ? 'busy' : ok ? 'ok' : 'fail'}`;
    label.textContent = busy ? 'Deploying…' : ok ? 'Live and up to date' : 'Last deploy failed';
    return busy;
  } catch {
    box.className = 'deploy';
    label.textContent = 'Deploy status (needs Actions: read)';
    return false;
  }
}
function watchDeploy() {
  clearTimeout(deployTimer);
  let tries = 0;
  const tick = async () => {
    const busy = await refreshDeploy();
    if ((busy || tries < 3) && ++tries < 40) deployTimer = setTimeout(tick, 6000);
  };
  deployTimer = setTimeout(tick, 4000);
}

/* -------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------- */
if (token) start(); else showLogin();
