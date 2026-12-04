const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* -------------------------------------------------------------------------
   Reveal on scroll
   ------------------------------------------------------------------------- */
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); revealObserver.unobserve(e.target); }
  });
}, { threshold: 0.12 });
const observeReveals = root => root.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* -------------------------------------------------------------------------
   Pixel companion
   ------------------------------------------------------------------------- */
const POSES = {
  hello:   { pose: 'wave', label: 'HELLO', cmd: '$ ./hello.sh', out: "hi, I'm Zeyad" },
  idle:    { label: 'IDLE',     cmd: '$ ./zeyad --status',     out: 'open to work · Cairo / remote' },
  coding:  { label: 'CODING',   cmd: '$ git push origin main', out: 'shipping side projects…' },
  coffee:  { label: 'ON SHIFT', cmd: '$ cat experience.log',   out: 'fuel: coffee · 3 roles' },
  victory: { label: 'VICTORY',  cmd: '$ ./show-awards',        out: '★ national finalist' },
  powerup: { label: 'POWER UP', cmd: '$ npm run skills',       out: '+1 LVL · stack loaded' },
  wave:    { label: 'HELLO',    cmd: '$ ./contact --init',     out: 'say hi →' },
};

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

    arm.save();
    arm.clip(path);
    arm.drawImage(img, 0, 0);
    arm.restore();
    rig.classList.add('ready');
  };
  img.src = 'assets/avatar.png';
}

function initBuddy() {
  const buddy = document.getElementById('buddy');
  const slot = document.getElementById('buddy-slot');
  const stage = document.getElementById('buddy-stage');
  const rig = document.getElementById('rig');
  const label = document.getElementById('pose-label');
  const cmdEl = document.getElementById('term-cmd');
  const outEl = document.getElementById('term-out');
  const minBtn = document.getElementById('buddy-min');
  const xp = document.getElementById('xp-fill');
  if (!buddy) return;

  rigSprite();

  let typingToken = 0;
  async function type(cmd, out) {
    const token = ++typingToken;
    if (reduceMotion) { cmdEl.textContent = cmd; outEl.textContent = out; return; }
    cmdEl.textContent = ''; outEl.textContent = '';
    for (const ch of cmd) {
      if (token !== typingToken) return;
      cmdEl.textContent += ch;
      await new Promise(r => setTimeout(r, 22 + Math.random() * 30));
    }
    await new Promise(r => setTimeout(r, 160));
    if (token === typingToken) outEl.textContent = out;
  }

  let current = null;
  function setPose(name) {
    if (!POSES[name] || name === current) return;
    current = name;
    stage.dataset.pose = POSES[name].pose || name;
    label.textContent = 'MODE: ' + POSES[name].label;
    if (!reduceMotion) {
      rig.classList.remove('hop'); stage.classList.remove('flash');
      void rig.offsetWidth; // restart the animations
      rig.classList.add('hop'); stage.classList.add('flash');
      setTimeout(() => { rig.classList.remove('hop'); stage.classList.remove('flash'); }, 340);
    }
    type(POSES[name].cmd, POSES[name].out);
  }

  // Say hi on load, then settle into idle (unless the visitor already scrolled on).
  setPose('hello');
  let introDone = false;
  setTimeout(() => { introDone = true; if (current === 'hello' && activeSection === 'about') setPose('idle'); }, 2200);

  // Which section is crossing the middle of the viewport decides the pose.
  let activeSection = 'about';
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      activeSection = e.target.id;
      if (activeSection !== 'about' || introDone) setPose(e.target.dataset.pose);
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + activeSection));
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('[data-pose]:not(.buddy-stage)').forEach(s => sectionObserver.observe(s));

  // Dock to the corner once the hero card has scrolled away.
  const dockObserver = new IntersectionObserver(([e]) => {
    const scrolledPast = !e.isIntersecting && e.boundingClientRect.top < 0;
    buddy.classList.toggle('docked', scrolledPast);
    if (!scrolledPast) { buddy.classList.remove('minimized'); minBtn.setAttribute('aria-expanded', 'true'); }
  }, { threshold: 0, rootMargin: '-35% 0px 0px 0px' });
  dockObserver.observe(slot);

  minBtn.addEventListener('click', () => {
    const min = buddy.classList.toggle('minimized');
    minBtn.setAttribute('aria-expanded', String(!min));
    minBtn.textContent = min ? '+' : '–';
    minBtn.setAttribute('aria-label', min ? 'Show avatar' : 'Minimize avatar');
  });

  // XP bar = how far down the page you are.
  let ticking = false;
  const updateXp = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    xp.style.width = (max > 0 ? Math.min(100, (scrollY / max) * 100) : 0) + '%';
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(updateXp); } }, { passive: true });
  updateXp();
}

/* -------------------------------------------------------------------------
   Content
   ------------------------------------------------------------------------- */
function projectMedia(p) {
  if (p.image) {
    const pos = p.imagePosition ? ` style="object-position:${esc(p.imagePosition)}"` : '';
    return `<img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}" loading="lazy"${pos}>`;
  }
  const lines = (p.terminal || []).map((l, i) => `<span class="ln" style="--i:${i}">${esc(l)}</span>`).join('');
  return `<div class="term-card"><div class="chrome"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${esc(p.slug)}</span></div><pre>${lines}</pre></div>`;
}

function renderProjects({ featured, more }) {
  const list = document.getElementById('projects-list');
  list.innerHTML = featured.map(p => `
    <article class="card project reveal">
      <div>
        <div class="project-meta"><span>${esc(p.tag)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.description)}</p>
        <ul class="highlights">${p.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
        <div class="stack">${p.stack.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>
        <div class="project-links">${(p.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} -&gt;</a>`).join('')}</div>
      </div>
      <div class="media">${projectMedia(p)}</div>
    </article>`).join('');
  observeReveals(list);

  document.getElementById('more-list').innerHTML = more.map(m => `
    <li><a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">
      ${m.image ? `<div class="thumb"><img src="${esc(m.image)}" alt="${esc(m.imageAlt || m.title)}" loading="lazy"></div>` : ''}
      <div class="row"><strong>${esc(m.title)}</strong><span class="tag">${esc(m.tag)}</span></div>
      <p>${esc(m.line)}</p>
      <span class="go">${esc(m.label)} -&gt;</span>
    </a></li>`).join('');
}

function renderExperience(jobs) {
  const list = document.getElementById('experience-list');
  list.innerHTML = jobs.map(j => `
    <div class="job reveal">
      <h3>${esc(j.role)}</h3>
      <div class="org">${esc(j.org)} · ${esc(j.dateRange)}</div>
      ${j.metrics.length ? `<div class="metrics">${j.metrics.map(m => `<div class="metric"><b>${esc(m.number)}</b><span>${esc(m.label)}</span></div>`).join('')}</div>` : ''}
      <ul>${j.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
    </div>`).join('');
  observeReveals(list);
}

function renderAchievements(items) {
  const list = document.getElementById('achievements-list');
  list.innerHTML = items.map(a => `
    <div class="card award reveal ${a.highlighted ? 'gold' : ''}">
      <h3>${esc(a.title)}</h3>
      ${a.meta ? `<div class="award-meta">${esc(a.meta)}</div>` : ''}
      <p>${esc(a.description)}</p>
    </div>`).join('');
  observeReveals(list);
}

function renderEducation(items) {
  const list = document.getElementById('education-list');
  list.innerHTML = items.map(e => `
    <div class="card edu reveal">
      <div class="edu-head">
        <h3>${esc(e.degree)}</h3>
        <span class="edu-date">${esc(e.dateRange)}</span>
      </div>
      <div class="edu-school">${esc(e.school)}</div>
      ${(e.details || []).length ? `<ul>${e.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
    </div>`).join('');
  observeReveals(list);
}

function renderSkills(groups) {
  const list = document.getElementById('skills-list');
  list.innerHTML = groups.map(g => `
    <div class="card skill-group reveal ${g.primary ? 'primary' : ''}">
      <h3>${esc(g.category)}</h3>
      <div class="stack">${g.items.map(i => `<span class="chip ${g.primary ? 'chip-solid' : ''}">${esc(i)}</span>`).join('')}</div>
    </div>`).join('');
  observeReveals(list);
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
  const tasks = [
    get('projects').then(renderProjects),
    get('experience').then(renderExperience),
    get('education').then(renderEducation),
    get('achievements').then(renderAchievements),
    get('skills').then(renderSkills),
  ];
  (await Promise.allSettled(tasks)).forEach(r => r.status === 'rejected' && console.error('Could not load content:', r.reason));
}

/* -------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  observeReveals(document);
  initBuddy();
  loadContent();

  // Type "sudo" anywhere on the page to open the dashboard.
  let typed = '';
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, [contenteditable]')) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'sudo') location.href = 'admin/';
  });

  const copyBtn = document.getElementById('btn-copy-email');
  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('zeyadwaled001@gmail.com');
      copyBtn.textContent = 'Copied';
    } catch {
      copyBtn.textContent = 'zeyadwaled001@gmail.com';
    }
    setTimeout(() => { copyBtn.textContent = 'Copy email'; }, 2000);
  });
});
