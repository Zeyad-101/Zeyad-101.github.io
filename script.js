const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* -------------------------------------------------------------------------
   Pixel companion: one avatar that moves to the ledge you are reading.
   Each .perch in index.html names its pose; the poses are CSS (style.css).
   ------------------------------------------------------------------------- */
const SPEED = 1.25; // how fast he acts; 1 is relaxed
const PLAY_MS = 3800; // everything he does on a ledge fits in this, then he holds still

function loadAvatar(onReady) {
  const img = new Image();
  img.onload = () => {
    const rig = document.getElementById('rig');
    const draw = AVATAR.create(rig.querySelector('canvas'), img);
    rig.classList.add('ready');
    onReady(p => {
      const hand = draw(p);
      rig.style.setProperty('--hand-x', hand.x + '%');
      rig.style.setProperty('--hand-y', hand.y + '%');
    });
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

  let draw = null, current = null, frame = 0;
  const joints = Object.fromEntries(AVATAR.JOINTS.map(name => [name, { at: 0, speed: 0 }]));
  const show = extra => draw({
    ...Object.fromEntries(AVATAR.JOINTS.map(name => [name, joints[name].at])),
    lift: 0, breath: 0, blink: false, face: 1, ...extra,
  });

  // Pull every joint towards its target like a spring.
  function follow(target, dt, stiffness, damping) {
    for (const name of AVATAR.JOINTS) {
      const j = joints[name];
      j.speed += ((target[name] || 0) - j.at) * stiffness * dt - j.speed * damping * dt;
      j.at += j.speed * dt;
    }
  }

  // Walk in from the right edge of the screen, turn to face the reader, act.
  function perform(pose, walkIn) {
    cancelAnimationFrame(frame);
    const action = AVATAR.ACTIONS[pose];
    const distance = walkIn ? Math.max(0, document.documentElement.clientWidth - me.parentElement.getBoundingClientRect().left) : 0;
    const scale = me.offsetHeight / AVATAR.SPRITE_HEIGHT;
    const walkTime = distance ? Math.min(1.3, Math.max(.55, distance / (me.offsetHeight * 1.9))) : 0;
    const total = PLAY_MS / 1000;
    let start = null, before = 0, acting = false;

    function tick(now) {
      start ??= now;
      const t = Math.min(total, (now - start) / 1000);
      const acts = (t - walkTime) * SPEED;
      let target, extra = {};
      if (acts < 0) {
        const left = distance * (1 - t / walkTime);
        me.style.transform = `translateX(${left}px)`;
        target = AVATAR.walk((distance - left) / (AVATAR.STRIDE * scale) * Math.PI * 2);
        extra.face = -1;
        if (pose === 'sit') { // the chair hangs from his trailing hand
          extra.chair = AVATAR.CARRY;
          target.armL = 14; target.elbowL = -10;
        }
      } else {
        if (!acting) {
          acting = true;
          me.style.transform = '';
          me.dataset.pose = pose;
          me.classList.add('playing');
        }
        const on = 1 - AVATAR.ease((t - total + .9) / .6);
        target = action(acts, on);
        extra.lift = target.lift || 0;
        extra.chair = target.chair;
        extra.breath = .008 * on * Math.sin(acts * 3);
        extra.blink = [.5, 2.2].some(at => acts > at && acts < at + .13);
        if (walkIn) extra.face = -Math.cos(Math.PI * AVATAR.ease(acts / .22)) || .01;
      }
      for (let dt = Math.min(.05, t - before); dt > 1e-4; dt -= 1 / 240) {
        follow(target, Math.min(dt, 1 / 240), ...(acts < 0 ? [900, 50] : [260, 23.5]));
      }
      before = t;
      show(extra);
      if (t < total) frame = requestAnimationFrame(tick);
      else { hold(pose); me.classList.remove('playing'); }
    }
    frame = requestAnimationFrame(tick);
  }

  // The still pose: what reduced motion shows, and where every action ends.
  function hold(pose) {
    const target = AVATAR.ACTIONS[pose](PLAY_MS / 1000, 0);
    for (const name of AVATAR.JOINTS) joints[name] = { at: target[name] || 0, speed: 0 };
    show({ chair: target.chair });
  }

  function arrive(walkIn) {
    const pose = current.dataset.pose;
    if (reduceMotion) { me.dataset.pose = pose; hold(pose); } else perform(pose, walkIn);
  }

  function landOn(perch) {
    if (perch === current) return;
    const first = current === null;
    current = perch;
    if (me.parentElement !== perch) perch.append(me);
    me.classList.remove('playing');
    me.style.transform = '';
    me.dataset.pose = first ? perch.dataset.pose : 'idle';
    if (draw) arrive(!first);
    typeTerm(perch.parentElement.querySelector('.term')); // only the hero has one
  }

  loadAvatar(fn => { draw = fn; if (current) arrive(false); });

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
  midan: `<div class="payment-demo">
    <h4>Which apartment fits?</h4>
    <p>Both cost EGP 9.8 million with EGP 980,000 down. Move the slider to change the buyer’s quarterly limit.</p>
    <div class="budget-label">
      <label for="quarter-limit">Quarterly limit</label>
      <strong id="limit-value"></strong>
    </div>
    <input type="range" id="quarter-limit" min="250000" max="340000" step="1000" value="280000">
    <div class="verdict" aria-live="polite" aria-atomic="true"></div>
    <details>
      <summary>Read the original example</summary>
      <div class="chat">
        <p lang="ar" dir="rtl">بدور على شقة غرفتين في التجمع، آخري ١٠ مليون ومعايا مليون مقدم.</p>
        <p class="reply" lang="ar" dir="rtl">أقصى قسط كام بالجنيه وشهري ولا كل ٣ شهور؟</p>
        <p lang="ar" dir="rtl">٢٨٠ ألف كل ٣ شهور بالكتير.</p>
      </div>
      <p>The buyer wants a two-bedroom apartment in New Cairo. They can pay EGP 1 million upfront and EGP 10 million in total. When asked about installments, they set a limit of EGP 280,000 per quarter.</p>
      <button type="button">Restore the buyer’s limit</button>
    </details>
  </div>`,
  khatak: `<div class="route" role="img" aria-label="Example route: Ain Helwan to Kit Kat. Line 1 to Nasser, 18 stops, then Line 3, 3 stops. 15 pounds, 21 stops, 1 change.">
    <div class="stops">${dots(18, 'l1')}<i class="swap"></i>${dots(3, 'l3')}</div>
    <div class="names"><span>Ain Helwan</span><span>Nasser</span><span>Kit Kat</span></div>
    <p>15 EGP, 21 stops, 1 change</p>
  </div>`,
};

// Midan example NC-104. Both plans divide the same balance into equal installments.
function initPaymentDemo() {
  const demo = document.querySelector('.payment-demo');
  if (!demo) return;
  const slider = demo.querySelector('input');
  const money = amount => 'EGP ' + amount.toLocaleString('en-US');
  function compare() {
    const limit = slider.valueAsNumber;
    demo.querySelector('#limit-value').textContent = money(limit);
    slider.setAttribute('aria-valuetext', money(limit) + ' per quarter');
    demo.querySelector('.verdict').innerHTML = [32, 28].map((quarters, i) => {
      const installment = (9800000 - 980000) / quarters;
      const gap = limit - installment;
      const result = gap === 0 ? 'Exactly at limit' : money(Math.abs(gap)) + (gap > 0 ? ' under' : ' over');
      return `<div class="plan">
        <span>Apartment ${i === 0 ? 'A' : 'B'}<small>${quarters} × ${money(installment)}</small></span>
        <strong class="${gap >= 0 ? 'yes' : 'no'}">${result}</strong>
      </div>`;
    }).join('');
  }
  slider.addEventListener('input', compare);
  demo.querySelector('button').addEventListener('click', () => {
    slider.value = slider.defaultValue;
    compare();
    slider.focus();
  });
  compare();
}

function projectMedia(p) {
  if (EXHIBITS[p.slug]) return `<div class="exhibit">${EXHIBITS[p.slug]}</div>`;
  if (p.image) return `<div class="exhibit media"><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}" loading="lazy"></div>`;
  if (p.terminal?.length) return `<div class="exhibit media"><pre>${p.terminal.map(esc).join('\n')}</pre></div>`;
  return '';
}

function projectLinks({ links = [], title }) {
  const guides = [];
  const external = [];
  for (const link of links) {
    const href = esc(link.url);
    const label = esc(link.label);
    if (/^assets\/.*\.pdf$/i.test(link.url)) {
      guides.push(`<a href="${href}" class="btn guide-btn" download>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M10 2v10m-4-4 4 4 4-4M3 13v4h14v-4"/>
        </svg>
        <span class="sr-only">Download ${esc(title)} guide (PDF) in </span><span lang="${esc(link.lang || 'en')}" dir="auto">${label}</span>
      </a>`);
    } else {
      external.push(`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> for ${esc(title)}</span></a>`);
    }
  }
  const downloads = guides.length ? `<div class="guides" role="group" aria-label="${esc(title)} PDF guides">
    <p>Download guide (PDF)</p>
    <div class="guide-buttons">${guides.join('')}</div>
  </div>` : '';
  return `${downloads}<div class="links">${external.join('')}</div>`;
}

function renderProjects({ featured, more }) {
  document.getElementById('projects-list').innerHTML = featured.map(p => `
    <article class="project" ${p.slug ? `id="project-${esc(p.slug)}"` : ''} data-slug="${esc(p.slug || '')}">
      <div class="project-body">
        <h3>${esc(p.title)}</h3>
        <p class="tag">${esc(p.tag)}</p>
        <p>${esc(p.description)}</p>
        ${p.highlights?.length ? `<ul class="points">${listItems(p.highlights)}</ul>` : ''}
        ${p.stack?.length ? `<p class="stack">Built with ${esc(p.stack.length > 1 ? p.stack.slice(0, -1).join(', ') + ' and ' + p.stack.at(-1) : p.stack[0])}.</p>` : ''}
        ${projectLinks(p)}
      </div>
      ${projectMedia(p)}
    </article>`).join('');
  initPaymentDemo();

  // Keep repository links usable if project data is unavailable.
  document.querySelectorAll('a[data-project]').forEach(link => {
    const id = 'project-' + link.dataset.project;
    if (document.getElementById(id)) link.href = '#' + id;
  });
  if (location.hash.startsWith('#project-')) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }

  document.getElementById('more-list').innerHTML = more.map(m => `
    <li>
      ${m.image ? `<button class="thumb" aria-label="Enlarge ${esc(m.title)} preview" aria-haspopup="dialog">
        <img src="${esc(m.image)}" alt="" width="112" height="70" loading="lazy">
      </button>` : ''}
      <a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">
        <div class="row"><strong>${esc(m.title)}</strong><span class="tag">${esc(m.tag)}</span></div>
        <p>${esc(m.line)}</p>
        ${m.label ? `<span class="destination">${esc(m.label === 'Live' ? 'Try demo' : m.label === 'Source' ? 'View source' : m.label)}</span>` : ''}
      </a>
    </li>`).join('');

  const preview = document.getElementById('project-preview');
  document.querySelectorAll('#more-list .thumb').forEach(button => {
    button.addEventListener('click', () => {
      const title = button.closest('li').querySelector('strong').textContent;
      document.getElementById('preview-title').textContent = title;
      const image = preview.querySelector('img');
      image.alt = title + ' project preview';
      image.src = button.querySelector('img').src;
      preview.showModal();
    });
  });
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
  const cards = entries => entries.map(a => `
    <div class="award${a.highlighted ? ' gold' : ''}">
      <h3>${esc(a.title)}</h3>
      ${a.meta ? `<p class="org">${esc(a.meta)}</p>` : ''}
      ${a.description ? `<p>${esc(a.description)}</p>` : ''}
    </div>`).join('');
  const volunteering = items.filter(a => a.volunteer);
  document.getElementById('achievements-list').innerHTML = cards(items.filter(a => !a.volunteer));
  document.getElementById('volunteering-list').innerHTML = cards(volunteering);
  document.getElementById('volunteering').hidden = !volunteering.length;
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
    : fetch(`data/${f}.json?v=20270101a`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); });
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
