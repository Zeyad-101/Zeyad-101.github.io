const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* -------------------------------------------------------------------------
   Pixel companion: one avatar that moves to the ledge you are reading.
   Each .perch in index.html names its pose; the poses are CSS (style.css).
   ------------------------------------------------------------------------- */
const PLAY_MS = 4500; // he moves for this long after landing, then holds the pose

// Outline of the left arm (viewer's right) in the 430×479 sprite's pixels.
const ARM = [
  [248, 156], [268, 158], [281, 184], [286, 228], [288, 266], [286, 292],
  [287, 336], [268, 340], [254, 332], [252, 296], [252, 262], [249, 222], [245, 186],
];

function rigSprite() {
  const rig = document.getElementById('rig');
  if (!rig) return;
  const img = new Image();
  img.onload = () => {
    const body = rig.querySelector('.rig-body').getContext('2d');
    const arm = rig.querySelector('.rig-arm-canvas').getContext('2d');
    const path = new Path2D();
    ARM.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();

    body.drawImage(img, 0, 0);
    body.globalCompositeOperation = 'destination-out';
    body.fill(path);
    // Keep a round shoulder on the body so the arm stays joined when it lifts.
    const shoulder = new Path2D();
    shoulder.arc(262, 174, 20, 0, Math.PI * 2);
    body.globalCompositeOperation = 'source-over';
    body.save();
    body.clip(path); body.clip(shoulder);
    body.drawImage(img, 0, 0);
    body.restore();
    // Outline the edge of the jacket where the arm was.
    body.globalCompositeOperation = 'source-atop';
    body.strokeStyle = '#11131C';
    body.lineWidth = 5;
    body.stroke(new Path2D('M247 194 L249 222 L252 262 L252 296'));

    arm.save();
    arm.clip(path);
    arm.drawImage(img, 0, 0);
    arm.restore();
    rig.classList.add('ready');
  };
  img.src = 'assets/avatar.png';
}

const wait = ms => new Promise(r => setTimeout(r, ms));

// Types a ledge's terminal lines. They are decoration (aria-hidden in the page).
let typingToken = 0;
async function typeTerm(term) {
  const cmd = term?.querySelector('.cmd'), out = term?.querySelector('.out');
  if (!cmd || reduceMotion) return;
  const token = ++typingToken;
  await document.fonts.ready; // so the sign is measured in the right font
  if (token !== typingToken) return;
  const text = [term.dataset.cmd ??= cmd.textContent, term.dataset.out ??= out.textContent];
  term.style.width = Math.ceil(term.getBoundingClientRect().width) + 'px'; // hold its size while typing
  cmd.textContent = '_'; out.textContent = '';
  for (let i = 1; i <= text[0].length && token === typingToken; i++) {
    cmd.textContent = text[0].slice(0, i) + '_';
    await wait(30);
  }
  // Also runs when another ledge took over, so no line is left half typed.
  cmd.textContent = text[0]; out.textContent = text[1];
  term.style.width = '';
}

function initCompanion() {
  const me = document.getElementById('me');
  const perches = [...document.querySelectorAll('.perch')];
  if (!me) return;
  rigSprite();

  let current = null, poseTimer, restTimer;
  function landOn(perch) {
    if (perch === current) return;
    const first = current === null;
    current = perch;
    me.classList.remove('playing', 'landing');
    if (me.parentElement !== perch) perch.append(me);
    clearTimeout(poseTimer); clearTimeout(restTimer);
    if (reduceMotion) {
      me.dataset.pose = perch.dataset.pose;
    } else {
      // Drop in with arms down, then swing into the pose once he has landed.
      me.dataset.pose = 'idle';
      void me.offsetWidth; // restart the animations
      if (!first) me.classList.add('landing');
      poseTimer = setTimeout(() => {
        me.dataset.pose = perch.dataset.pose;
        me.classList.add('playing');
      }, first ? 250 : 480);
      restTimer = setTimeout(() => me.classList.remove('playing', 'landing'), PLAY_MS);
    }
    typeTerm(perch.parentElement.querySelector('.term')); // only the hero has one
  }

  const xp = document.getElementById('xp-fill');
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sections = [...document.querySelectorAll('main > [id]')];
  const last = (els, passed) => els.reduce((found, el) => (el.offsetParent !== null && passed(el.getBoundingClientRect()) ? el : found), els[0]);

  let ticking = false;
  function update() {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    xp.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    landOn(last(perches, r => r.bottom < innerHeight * .85));
    const active = '#' + last(sections, r => r.top < innerHeight * .5).id;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === active));
  }
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}

/* -------------------------------------------------------------------------
   Content
   ------------------------------------------------------------------------- */
const listItems = items => (items || []).map(i => `<li>${esc(i)}</li>`).join('');

// Projects that show their own proof instead of a screenshot, by slug.
const dots = (n, line) => `<i class="${line}"></i>`.repeat(n);
const EXHIBITS = {
  jobops: `<ul class="prs">${[
    [502, 'WUZZUF scraper', '+1,867 −465'],
    [501, 'Khamsat scraper', '+625'],
    [512, 'Docs: list of extractors', '+2'],
    [507, 'Docs: thanks section', '+8'],
  ].map(([n, title, size]) => `<li><a href="https://github.com/DaKheera47/job-ops/pull/${n}" target="_blank" rel="noopener noreferrer"><b>Merged</b><span>${title}</span><small>#${n} · ${size}</small></a></li>`).join('')}</ul>`,
  midan: `<div class="chat">
    <p lang="ar" dir="rtl">بدور على شقة غرفتين في التجمع، آخري ١٠ مليون ومعايا مليون مقدم.</p>
    <p class="reply" lang="ar" dir="rtl">أقصى قسط كام بالجنيه وشهري ولا كل ٣ شهور؟</p>
    <p lang="ar" dir="rtl">٢٨٠ ألف كل ٣ شهور بالكتير.</p>
    <div class="verdict"><span class="yes">Apartment A: EGP 4,375 under the limit</span><span class="no">Apartment B: EGP 35,000 over</span></div>
  </div>`,
  khatak: `<div class="route" role="img" aria-label="Example route: Ain Helwan to Kit Kat. Line 1 to Nasser, 18 stops, then Line 3, 3 stops. 15 pounds, 21 stops, 1 change.">
    <div class="stops">${dots(18, 'l1')}<i class="swap"></i>${dots(3, 'l3')}</div>
    <div class="names"><span>Ain Helwan</span><span>Nasser</span><span>Kit Kat</span></div>
    <p>15 EGP, 21 stops, 1 change</p>
  </div>`,
};

function projectMedia(p) {
  if (EXHIBITS[p.slug]) return `<div class="exhibit">${EXHIBITS[p.slug]}</div>`;
  if (p.image) return `<div class="exhibit media"><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}" loading="lazy"></div>`;
  if (p.terminal?.length) return `<div class="exhibit media"><pre>${p.terminal.map(esc).join('\n')}</pre></div>`;
  return '';
}

function renderProjects({ featured, more }) {
  document.getElementById('projects-list').innerHTML = featured.map(p => `
    <article class="project" data-slug="${esc(p.slug || '')}">
      <div class="project-body">
        <h3>${esc(p.title)}</h3>
        <p class="tag">${esc(p.tag)}</p>
        <p>${esc(p.description)}</p>
        ${p.highlights?.length ? `<ul class="points">${listItems(p.highlights)}</ul>` : ''}
        ${p.stack?.length ? `<p class="stack">Built with ${esc(p.stack.length > 1 ? p.stack.slice(0, -1).join(', ') + ' and ' + p.stack.at(-1) : p.stack[0])}.</p>` : ''}
        <div class="links">${(p.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}<span class="sr-only"> for ${esc(p.title)}</span></a>`).join('')}</div>
      </div>
      ${projectMedia(p)}
    </article>`).join('');

  document.getElementById('more-list').innerHTML = more.map(m => `
    <li><a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">
      ${m.image ? `<img class="thumb" src="${esc(m.image)}" alt="" width="112" height="70" loading="lazy">` : ''}
      <div>
        <div class="row"><strong>${esc(m.title)}</strong><span class="tag">${esc(m.tag)}</span></div>
        <p>${esc(m.line)}</p>
      </div>
    </a></li>`).join('');
}

function renderExperience(jobs) {
  document.getElementById('experience-list').innerHTML = jobs.map(j => `
    <div class="job">
      <div>
        <h3>${esc(j.role)}</h3>
        <p class="org">${esc(j.org)}<br>${esc(j.dateRange)}</p>
        ${j.metrics?.length ? `<div class="metrics">${j.metrics.map(m => `<div class="metric"><b>${esc(m.number)}</b><span>${esc(m.label)}</span></div>`).join('')}</div>` : ''}
      </div>
      <ul>${listItems(j.bullets)}</ul>
    </div>`).join('');
}

function renderAchievements(items) {
  document.getElementById('achievements-list').innerHTML = items.map(a => `
    <div class="award${a.highlighted ? ' gold' : ''}">
      <h3>${esc(a.title)}</h3>
      ${a.meta ? `<p class="org">${esc(a.meta)}</p>` : ''}
      <p>${esc(a.description)}</p>
    </div>`).join('');
}

function renderEducation(items) {
  document.getElementById('education-list').innerHTML = items.map(e => `
    <div class="edu">
      <h3>${esc(e.degree)}</h3>
      <p class="org">${esc(e.school)}<br>${esc(e.dateRange)}</p>
      ${e.details?.length ? `<ul>${listItems(e.details)}</ul>` : ''}
    </div>`).join('');
}

function renderSkills(groups) {
  document.getElementById('skills-list').innerHTML = groups.map(g => `
    <div class="skill-group${g.primary ? ' primary' : ''}">
      <dt>${esc(g.category)}</dt>
      <dd>${(g.items || []).map(esc).join(', ')}</dd>
    </div>`).join('');
}

// ?preview shows unsaved edits from the dashboard (admin/), stored in this browser only.
function previewDraft() {
  if (!new URLSearchParams(location.search).has('preview')) return null;
  try { return JSON.parse(localStorage.getItem('zw-preview')); } catch { return null; }
}

async function loadContent() {
  const draft = previewDraft();
  if (draft) {
    document.body.insertAdjacentHTML('afterbegin', '<div class="preview-banner mono">Preview of unsaved changes · <a href="./">see live version</a></div>');
  }
  const get = f => draft?.[f]
    ? Promise.resolve(draft[f])
    : fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); });
  const sections = {
    projects: renderProjects, experience: renderExperience, education: renderEducation,
    achievements: renderAchievements, skills: renderSkills,
  };
  await Promise.all(Object.entries(sections).map(async ([name, render]) => {
    try {
      render(await get(name));
    } catch (e) {
      console.error('Could not load content:', name, e);
      document.getElementById(name + '-list').innerHTML =
        '<div class="notice">This part didn\'t load. Refresh the page, or read the <a href="assets/Zeyad_Waled_CV.pdf">CV (PDF)</a>.</div>';
    }
  }));
}

/* -------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initCompanion();
  loadContent();

  // Type "sudo" anywhere on the page to open the dashboard.
  let typed = '';
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, [contenteditable]')) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'sudo') location.href = 'admin/';
  });

  const EMAIL = 'zeyadwaled001@gmail.com';
  const copyBtn = document.getElementById('btn-copy-email');
  const copyStatus = document.getElementById('copy-status');
  let copyTimer;
  copyBtn.addEventListener('click', async () => {
    let copied = true;
    try { await navigator.clipboard.writeText(EMAIL); } catch { copied = false; }
    copyBtn.textContent = copied ? 'Copied' : 'Copy failed';
    copyStatus.textContent = copied ? 'Email address copied' : `Could not copy. The address is ${EMAIL}`;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyBtn.textContent = 'Copy email'; copyStatus.textContent = ''; }, 2500);
  });
});
