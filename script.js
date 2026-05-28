/* =====================================================
   WorkLink — main script (vanilla, modular IIFE pattern)
   ===================================================== */
(() => {
'use strict';
/* ---------- tiny helpers ---------- */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const on = (el, ev, fn, opt) => el && el.addEventListener(ev, fn, opt);
const fakeDelay = (ms = 600) => new Promise(r => setTimeout(r, ms));
const store = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; }},
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
/* ---------- year ---------- */
$('#yr').textContent = new Date().getFullYear();
/* ---------- Theme ---------- */
const applyTheme = (t) => {
  document.documentElement.dataset.theme = t;
  store.set('wl_theme', t);
};
applyTheme(store.get('wl_theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
on($('#themeToggle'), 'click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  toast('Theme updated', 'info', 'Preference saved for next visit.');
});
/* ---------- Navbar scroll + active highlight ---------- */
const nav = $('#nav');
const progress = $('.scroll-progress');
const navLinks = $$('.nav-links a');
const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 6);
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = Math.min(100, (scrollY / Math.max(max, 1)) * 100) + '%';
  let active = sections[0];
  for (const s of sections) if (s.getBoundingClientRect().top < 120) active = s;
  navLinks.forEach(l => l.classList.toggle('active', active && l.getAttribute('href') === '#' + active.id));
};
on(window, 'scroll', onScroll, { passive: true });
onScroll();
/* ---------- Mobile drawer ---------- */
const drawer = $('#drawer'), burger = $('#hamburger');
const setDrawer = (open) => {
  drawer.classList.toggle('open', open);
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  drawer.setAttribute('aria-hidden', String(!open));
};
on(burger, 'click', () => setDrawer(!drawer.classList.contains('open')));
$$('#drawer a').forEach(a => on(a, 'click', () => setDrawer(false)));
/* ---------- Smooth nav + reveal ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => e.isIntersecting && e.target.classList.add('in'));
}, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
$$('.reveal').forEach(el => io.observe(el));
/* ---------- Animated counters ---------- */
const counters = $$('[data-counter]');
const cio = new IntersectionObserver((ents) => {
  ents.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, target = +el.dataset.counter, start = performance.now(), dur = 1400;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(target * eased).toLocaleString();
      if (p < 1) requestAnimationFrame(tick); else el.textContent = target.toLocaleString();
    };
    requestAnimationFrame(tick);
    cio.unobserve(el);
  });
}, { threshold: .4 });
counters.forEach(c => cio.observe(c));
/* ---------- Typewriter ---------- */
const tw = $('#typewriter');
const lines = ['Designers, devs, marketers — vetted.', 'Built for ambitious startups.', 'Pay only when work is approved.'];
let li = 0, ci = 0, dir = 1;
const type = () => {
  const line = lines[li];
  if (dir === 1) {
    ci++;
    if (ci > line.length) { dir = -1; setTimeout(type, 1600); return; }
  } else {
    ci--;
    if (ci < 0) { dir = 1; li = (li + 1) % lines.length; setTimeout(type, 200); return; }
  }
  tw.textContent = line.slice(0, ci);
  setTimeout(type, dir === 1 ? 55 : 28);
};
type();
/* ---------- Hero search autocomplete ---------- */
const SUGGESTIONS = [
  { t: 'React developer', c: 'Development' }, { t: 'Next.js engineer', c: 'Development' },
  { t: 'Node.js backend', c: 'Development' }, { t: 'UI/UX designer', c: 'Design' },
  { t: 'Brand designer', c: 'Design' }, { t: 'Webflow designer', c: 'Design' },
  { t: 'SEO expert', c: 'Marketing' }, { t: 'Performance marketer', c: 'Marketing' },
  { t: 'Copywriter', c: 'Content' }, { t: 'Technical writer', c: 'Content' },
  { t: 'Data analyst', c: 'Data' }, { t: 'ML engineer', c: 'Data' },
];
const hsi = $('#heroSearchInput'), hsg = $('#heroSuggest');
let sgIdx = -1;
const renderSuggest = (q) => {
  const list = SUGGESTIONS.filter(s => s.t.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
  if (!q || !list.length) { hsg.hidden = true; return; }
  hsg.innerHTML = list.map((s, i) => `<div class="sg${i===sgIdx?' active':''}" data-i="${i}">🔎 ${s.t}<small>${s.c}</small></div>`).join('');
  hsg.hidden = false;
  $$('.sg', hsg).forEach((el) => on(el, 'click', () => { hsi.value = list[+el.dataset.i].t; hsg.hidden = true; $('#heroSearch').dispatchEvent(new Event('submit', {cancelable:true})); }));
};
on(hsi, 'input', () => { sgIdx = -1; renderSuggest(hsi.value); });
on(hsi, 'keydown', (e) => {
  const items = $$('.sg', hsg);
  if (e.key === 'ArrowDown') { e.preventDefault(); sgIdx = Math.min(items.length - 1, sgIdx + 1); renderSuggest(hsi.value); }
  if (e.key === 'ArrowUp')   { e.preventDefault(); sgIdx = Math.max(0, sgIdx - 1); renderSuggest(hsi.value); }
  if (e.key === 'Escape') hsg.hidden = true;
});
on(document, 'click', (e) => { if (!e.target.closest('#heroSearch')) hsg.hidden = true; });
on($('#heroSearch'), 'submit', (e) => {
  e.preventDefault();
  const q = hsi.value.trim();
  if (!q) return toast('Type a skill to search', 'info');
  document.querySelector('#marketSearch').value = q;
  $('#marketplace').scrollIntoView({ behavior: 'smooth' });
  renderMarket();
});
/* ---------- Marketplace ---------- */
const FREELANCERS = [
  { n: 'Arta Krasniqi',  r: 'Senior UI/UX Designer',  c: 'design',    rate: 48, rating: 4.9, jobs: 86, av: 'Available now', skills: ['Figma','Design Systems','Webflow'] },
  { n: 'Driton Berisha', r: 'Full-stack Engineer',     c: 'dev',       rate: 62, rating: 4.95, jobs: 142, av: 'Available now', skills: ['React','Node.js','Postgres'] },
  { n: 'Erza Hoxha',     r: 'Performance Marketer',    c: 'marketing', rate: 55, rating: 4.8, jobs: 64, av: 'Busy · Jan',    skills: ['Meta Ads','Google Ads','GA4'] },
  { n: 'Blerim Gashi',   r: 'Brand Designer',          c: 'design',    rate: 42, rating: 4.7, jobs: 51, av: 'Available now', skills: ['Identity','Logo','Guidelines'] },
  { n: 'Vlora Krasniqi', r: 'Copywriter & Strategist', c: 'content',   rate: 38, rating: 4.85, jobs: 73, av: 'Available now', skills: ['Web copy','Email','SEO'] },
  { n: 'Endrit Dervishi',r: 'Data Analyst',            c: 'data',      rate: 50, rating: 4.9, jobs: 38, av: 'Available now', skills: ['SQL','Python','dbt'] },
  { n: 'Albulena Ramaj', r: 'Mobile Developer',        c: 'dev',       rate: 58, rating: 4.92, jobs: 64, av: 'Busy · Feb',    skills: ['React Native','iOS','Android'] },
  { n: 'Genti Mehmeti',  r: 'SEO Specialist',          c: 'marketing', rate: 36, rating: 4.6, jobs: 41, av: 'Available now', skills: ['Tech SEO','Content','Links'] },
  { n: 'Rina Hyseni',    r: 'Product Designer',        c: 'design',    rate: 54, rating: 4.93, jobs: 92, av: 'Available now', skills: ['Figma','Prototyping','Research'] },
  { n: 'Petrit Kelmendi',r: 'DevOps Engineer',         c: 'dev',       rate: 70, rating: 4.88, jobs: 47, av: 'Available now', skills: ['AWS','K8s','Terraform'] },
  { n: 'Ardit Shala',    r: 'ML Engineer',             c: 'data',      rate: 78, rating: 4.95, jobs: 33, av: 'Busy · Feb',    skills: ['Python','PyTorch','LLMs'] },
  { n: 'Donika Bytyqi',  r: 'Technical Writer',        c: 'content',   rate: 34, rating: 4.7, jobs: 58, av: 'Available now', skills: ['Docs','API','MDX'] },
];
const marketGrid = $('#marketGrid'), marketEmpty = $('#marketEmpty');
let activeCat = 'all', sortMode = 'top', searchQ = '';
const skeletonCard = () => `<div class="fcard skeleton"><div class="fcard-head"><div class="avatar"></div><div class="name-row" style="flex:1"><div class="skeleton-bar" style="width:60%"></div><div class="skeleton-bar" style="width:40%;margin-top:6px;height:10px"></div></div></div><div class="skeleton-bar" style="width:100%"></div><div class="skeleton-bar" style="width:80%"></div><div class="skeleton-bar" style="height:36px;margin-top:6px"></div></div>`;
const cardHTML = (f, i) => {
  const stars = '★★★★★'.slice(0, Math.round(f.rating)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(f.rating));
  const av = f.av.startsWith('Busy') ? 'busy' : '';
  const init = f.n.split(' ').map(x => x[0]).slice(0,2).join('');
  const hue = (i * 47) % 360;
  return `<article class="fcard reveal in" data-name="${f.n.toLowerCase()}" data-skills="${f.skills.join(' ').toLowerCase()}">
    <div class="fcard-head">
      <div class="avatar" style="background:linear-gradient(135deg,hsl(${hue} 70% 60%),hsl(${(hue+40)%360} 70% 40%));display:grid;place-items:center;color:#fff;font-weight:700;font-size:13px">${init}</div>
      <div class="name-row">
        <div class="name">${f.n} <span class="verified" title="Verified">✓</span></div>
        <div class="role">${f.r}</div>
      </div>
      <div class="rate">€${f.rate}<small>/ hour</small></div>
    </div>
    <div class="skills">${f.skills.map(s=>`<span>${s}</span>`).join('')}</div>
    <div class="fcard-meta"><span class="stars">${stars}</span><small>${f.rating} · ${f.jobs} jobs</small><span class="avail ${av}">${f.av}</span></div>
    <div class="portfolio"><i></i><i></i><i></i></div>
    <button class="btn btn-primary" data-hire="${f.n}">Hire ${f.n.split(' ')[0]} →</button>
  </article>`;
};
const renderMarket = async () => {
  marketGrid.innerHTML = Array.from({length: 6}, skeletonCard).join('');
  marketEmpty.hidden = true;
  await fakeDelay(420);
  let list = FREELANCERS.filter(f => activeCat === 'all' || f.c === activeCat);
  if (searchQ) {
    const q = searchQ.toLowerCase();
    list = list.filter(f => f.n.toLowerCase().includes(q) || f.r.toLowerCase().includes(q) || f.skills.some(s => s.toLowerCase().includes(q)));
  }
  if (sortMode === 'top') list.sort((a,b) => b.rating - a.rating);
  if (sortMode === 'cheap' || sortMode === 'exp') list.sort((a,b) => a.rate - b.rate);
  if (sortMode === 'new') list.reverse();
  if (!list.length) { marketGrid.innerHTML = ''; marketEmpty.hidden = false; return; }
  marketGrid.innerHTML = list.map(cardHTML).join('');
  $$('[data-hire]', marketGrid).forEach(b => on(b, 'click', () => openHire(b.dataset.hire)));
};
$$('#catTabs .tab').forEach(t => on(t, 'click', () => {
  $$('#catTabs .tab').forEach(x => x.classList.remove('active'));
  t.classList.add('active'); activeCat = t.dataset.cat; renderMarket();
}));
on($('#marketSearch'), 'input', (e) => { searchQ = e.target.value; clearTimeout(window.__ms); window.__ms = setTimeout(renderMarket, 220); });
on($('#sortBy'), 'change', (e) => { sortMode = e.target.value; renderMarket(); });
renderMarket();
/* ---------- Team hire ---------- */
$$('[data-hire-team]').forEach(b => on(b, 'click', () => openHire(b.dataset.hireTeam)));
/* ---------- Escrow stepper ---------- */
const efSteps = $$('.ef-step'), efFills = $$('.ef-line .ef-fill');
let efI = 1;
const setEscrow = (i) => {
  efI = Math.max(1, Math.min(5, i));
  efSteps.forEach((s, idx) => s.classList.toggle('active', idx < efI));
  efFills.forEach((f, idx) => f.style.width = idx < efI - 1 ? '100%' : '0%');
};
on($('#escrowAdvance'), 'click', () => { setEscrow(efI === 5 ? 1 : efI + 1); if (efI === 5) toast('Payment released', 'ok', '€1,200 paid to freelancer.'); });
on($('#escrowReset'), 'click', () => setEscrow(1));
setEscrow(1);
/* auto-cycle */
setInterval(() => { if (!document.hidden && $('#escrow').getBoundingClientRect().top < innerHeight && $('#escrow').getBoundingClientRect().bottom > 0) setEscrow(efI === 5 ? 1 : efI + 1); }, 2800);
/* ---------- Dashboard: tasks ---------- */
const TASKS = [
  { t: 'Approve landing page v2', m: 'Today' },
  { t: 'Review dashboard prototypes', m: 'Tomorrow' },
  { t: 'Sign new freelancer contract', m: 'In 2d', done: true },
  { t: 'Release milestone #3 payment', m: 'In 3d' },
  { t: 'Plan Q1 marketing sprint', m: 'Next week' },
];
const taskList = $('#taskList');
const renderTasks = () => {
  taskList.innerHTML = TASKS.map((t,i)=>`<li class="${t.done?'done':''}"><input type="checkbox" ${t.done?'checked':''} data-i="${i}"><span>${t.t}</span><small>${t.m}</small></li>`).join('');
  $$('input', taskList).forEach(c => on(c, 'change', () => { TASKS[+c.dataset.i].done = c.checked; renderTasks(); }));
  const done = TASKS.filter(x=>x.done).length;
  $('#taskProg').textContent = `${done}/${TASKS.length}`;
};
renderTasks();
/* ---------- Dashboard: live chat (simulated) ---------- */
const chatBody = $('#chatBody');
const seed = [
  { who: 'them', t: 'Hey! Pushed the new dashboard v2 — looks 🔥' },
  { who: 'me',   t: 'Awesome, reviewing now.' },
  { who: 'them', t: 'Milestone 3 is ready to release whenever 👍' },
];
const renderChat = () => { chatBody.innerHTML = seed.map(m=>`<div class="msg ${m.who}">${m.t}</div>`).join(''); chatBody.scrollTop = chatBody.scrollHeight; };
renderChat();
on($('#chatForm'), 'submit', async (e) => {
  e.preventDefault();
  const val = $('#chatInput').value.trim(); if (!val) return;
  seed.push({ who: 'me', t: val }); renderChat(); $('#chatInput').value = '';
  const typing = document.createElement('div'); typing.className = 'typing'; typing.textContent = 'Arta is typing…'; chatBody.appendChild(typing); chatBody.scrollTop = chatBody.scrollHeight;
  await fakeDelay(900 + Math.random() * 800);
  typing.remove();
  const replies = ['Got it 👍', 'On it!', 'Sounds good — sending v3 tonight.', 'Will update the milestone.', '💯'];
  seed.push({ who: 'them', t: replies[Math.floor(Math.random()*replies.length)] }); renderChat();
});
/* ---------- Dashboard: activity feed ---------- */
const feed = $('#feed');
const FEED = [
  ['Arta', 'uploaded 3 design files'],
  ['Driton', 'completed milestone #3'],
  ['Endrit', 'left a 5★ review for Blerim'],
  ['Erza', 'started a new ad campaign'],
  ['You', 'released €1,200 to Driton'],
  ['Rina', 'joined the SaaS Launch pod'],
];
let fi = 0;
const pushFeed = () => {
  const [w, t] = FEED[fi % FEED.length]; fi++;
  const li = document.createElement('li');
  li.innerHTML = `<span class="who">${w}</span> ${t} <small>just now</small>`;
  feed.prepend(li);
  while (feed.children.length > 6) feed.lastElementChild.remove();
};
['Arta uploaded design files','Driton completed milestone','Endrit left a 5★ review'].forEach(()=>pushFeed());
setInterval(pushFeed, 4200);
/* ---------- Notifications ---------- */
on($('#notifBtn'), 'click', () => {
  toast('New message from Arta', 'info', '“Pushed v3 of the dashboard 🚀”');
  $('#notifPing').style.display = 'none';
});
/* ---------- Earnings chart (Canvas) ---------- */
const drawChart = () => {
  const cv = $('#earningsChart'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const dpr = devicePixelRatio || 1;
  const w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr; ctx.scale(dpr, dpr);
  ctx.clearRect(0,0,w,h);
  const data = [3.2, 4.1, 3.8, 5.2, 5.0, 6.4, 6.1, 7.2, 7.8, 7.4, 8.1, 8.4];
  const max = Math.max(...data) * 1.15, min = 0;
  const pad = 28;
  // grid
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#e5e7eb';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) { const y = pad + (h - pad*2) * i / 3; ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w-pad, y); ctx.stroke(); }
  // line
  const pts = data.map((v, i) => [pad + (w - pad*2) * i / (data.length - 1), pad + (h - pad*2) * (1 - (v - min) / (max - min))]);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(59,108,240,.35)'); grad.addColorStop(1, 'rgba(59,108,240,0)');
  ctx.beginPath(); ctx.moveTo(pts[0][0], h - pad);
  pts.forEach(p => ctx.lineTo(p[0], p[1]));
  ctx.lineTo(pts[pts.length-1][0], h - pad); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  ctx.beginPath();
  pts.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = '#3b6cf0'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  // points
  pts.forEach(([x,y]) => { ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3b6cf0'; ctx.stroke(); });
};
drawChart();
on(window, 'resize', () => { clearTimeout(window.__cr); window.__cr = setTimeout(drawChart, 100); });
new MutationObserver(drawChart).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
/* ---------- Testimonials carousel ---------- */
const TESTI = [
  { q: 'WorkLink found us a senior dev in 36 hours. The escrow flow is the smoothest I have used.', n: 'Mira Krasniqi', r: 'Founder · Latitude Labs', s: 5 },
  { q: 'We launched our SaaS in 9 weeks with the WorkLink pod. Felt like hiring a full team without the overhead.', n: 'Arben Hoxha', r: 'CEO · Northbound', s: 5 },
  { q: 'Verified talent + milestone payments = zero stress projects. Our agency runs on WorkLink now.', n: 'Eda Berisha', r: 'COO · Studio Pliva', s: 5 },
  { q: 'The marketplace UX is on par with Linear and Notion. Hands-down the best freelancer platform in the region.', n: 'Driton Llapashtica', r: 'Product Lead · Aksa', s: 5 },
];
const track = $('#tTrack'), dots = $('#tDots');
track.innerHTML = TESTI.map(t => `<div class="t-slide"><div class="stars">${'★'.repeat(t.s)}</div><blockquote>“${t.q}”</blockquote><div class="who"><div class="avatar"></div><div style="text-align:left"><b>${t.n}</b><small>${t.r}</small></div></div></div>`).join('');
dots.innerHTML = TESTI.map((_,i)=>`<span data-i="${i}" class="${i===0?'active':''}"></span>`).join('');
let ti = 0, tTimer;
const goT = (i) => {
  ti = (i + TESTI.length) % TESTI.length;
  track.style.transform = `translateX(-${ti*100}%)`;
  $$('#tDots span').forEach((s, idx) => s.classList.toggle('active', idx === ti));
};
const autoT = () => { clearInterval(tTimer); tTimer = setInterval(() => goT(ti+1), 5500); };
on($('#tPrev'), 'click', () => { goT(ti-1); autoT(); });
on($('#tNext'), 'click', () => { goT(ti+1); autoT(); });
$$('#tDots span').forEach(s => on(s, 'click', () => { goT(+s.dataset.i); autoT(); }));
autoT();
/* ---------- Pricing toggle ---------- */
$$('.toggle button').forEach(b => on(b, 'click', () => {
  $$('.toggle button').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  const yearly = b.dataset.cycle === 'year';
  $$('.price').forEach(card => {
    const amt = card.querySelector('.amt'); if (!amt) return;
    const target = +card.dataset[yearly ? 'y' : 'm'];
    const from = +amt.textContent, start = performance.now(), dur = 500;
    const step = (t) => {
      const p = Math.min(1, (t-start)/dur);
      amt.textContent = Math.round(from + (target - from) * (1 - Math.pow(1-p,3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    card.querySelector('.price-amt span').textContent = yearly ? '/mo · billed yearly' : '/mo';
  });
}));
/* ---------- Contact form ---------- */
on($('#contactForm'), 'submit', async (e) => {
  e.preventDefault();
  const name = $('#cName'), email = $('#cEmail'), msg = $('#cMsg');
  let ok = true;
  [name, email, msg].forEach(f => {
    const valid = f.checkValidity() && f.value.trim();
    f.parentElement.classList.toggle('err', !valid);
    if (!valid) ok = false;
  });
  const out = $('#cMsgOut');
  if (!ok) { out.className = 'form-msg err'; out.textContent = 'Please fill in the required fields correctly.'; return; }
  const btn = $('#cSubmit'); btn.disabled = true; btn.textContent = 'Sending…';
  await fakeDelay(900);
  out.className = 'form-msg ok'; out.textContent = '✓ Thanks — we will get back within 1 business day.';
  btn.disabled = false; btn.textContent = 'Send message';
  e.target.reset();
  toast('Message sent', 'ok', 'Our team will reply shortly.');
});
/* ---------- Newsletter ---------- */
on($('#newsletter'), 'submit', async (e) => {
  e.preventDefault();
  await fakeDelay(500);
  e.target.reset();
  toast('Subscribed', 'ok', 'You are on the list.');
});
/* ---------- Demo button ---------- */
on($('#demoBtn'), 'click', () => toast('Demo coming soon', 'info', 'We are recording a new walkthrough this week.'));
on($('#contactSales'), 'click', () => { $('#contact').scrollIntoView({ behavior: 'smooth' }); });
/* ===========================================================
   MODALS — Auth & Hire
   =========================================================== */
const openModal = (id) => { const m = $(id); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; };
const closeModal = (m) => { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };
$$('[data-close-modal]').forEach(b => on(b, 'click', (e) => closeModal(e.target.closest('.modal'))));
$$('.modal').forEach(m => on(m, 'click', (e) => { if (e.target === m) closeModal(m); }));
on(document, 'keydown', (e) => { if (e.key === 'Escape') $$('.modal.open').forEach(closeModal); });
/* Auth */
const authModal = $('#authModal');
const setAuthMode = (mode) => {
  $$('#authModal [data-auth-tab]').forEach(b => b.classList.toggle('active', b.dataset.authTab === mode));
  $$('#authModal [data-only]').forEach(f => f.hidden = f.dataset.only !== mode);
  $('#authForm .btn .lbl').textContent = mode === 'signup' ? 'Create account' : 'Sign in';
};
$$('[data-open-auth]').forEach(b => on(b, 'click', () => { setAuthMode(b.dataset.openAuth); openModal('#authModal'); setDrawer(false); }));
$$('#authModal [data-auth-tab]').forEach(b => on(b, 'click', () => setAuthMode(b.dataset.authTab)));
on($('#authForm'), 'submit', async (e) => {
  e.preventDefault();
  const email = $('#aEmail'), pass = $('#aPass');
  let ok = email.checkValidity() && pass.value.length >= 6;
  email.parentElement.classList.toggle('err', !email.checkValidity());
  pass.parentElement.classList.toggle('err', pass.value.length < 6);
  if (!ok) { $('#aOut').className = 'form-msg err'; $('#aOut').textContent = 'Email and a 6+ char password are required.'; return; }
  const btn = e.target.querySelector('button[type=submit]'), lbl = btn.querySelector('.lbl'), spin = btn.querySelector('.spin');
  btn.disabled = true; spin.hidden = false; lbl.textContent = 'Just a second…';
  await fakeDelay(1100);
  btn.disabled = false; spin.hidden = true;
  closeModal(authModal);
  toast('Welcome to WorkLink', 'ok', `Signed in as ${email.value}`);
});
/* Hire (multi-step) */
const hireModal = $('#hireModal');
let hireStep = 1, hireFor = '';
const setHireStep = (n) => {
  hireStep = Math.max(1, Math.min(3, n));
  $$('.hire-step').forEach(s => s.hidden = +s.dataset.step !== hireStep);
  $$('#hireModal .stepper span').forEach((s, i) => s.classList.toggle('active', i + 1 === hireStep));
  $('#hBack').hidden = hireStep === 1;
  $('#hNext').hidden = hireStep === 3;
  $('#hSubmit').hidden = hireStep !== 3;
  if (hireStep === 3) {
    $('#hReview').innerHTML = `
      <b>Review your request</b>
      <div class="kv"><span>Hiring</span><span>${hireFor}</span></div>
      <div class="kv"><span>Scope</span><span>${$('#hScope').value || '—'}</span></div>
      <div class="kv"><span>Budget</span><span>€${(+$('#hBudget').value).toLocaleString()}</span></div>
      <div class="kv"><span>Duration</span><span>${$('#hWeeks').value} week(s)</span></div>`;
  }
};
const openHire = (name) => {
  hireFor = name; $('#hireTitle').textContent = `Hire · ${name}`;
  $('#hireForm').reset(); setHireStep(1); openModal('#hireModal');
};
on($('#hNext'), 'click', () => {
  if (hireStep === 1 && !$('#hScope').value.trim()) { $('#hScope').parentElement.classList.add('err'); return; }
  if (hireStep === 2 && (!$('#hBudget').value || !$('#hWeeks').value)) { return toast('Please fill in budget & duration', 'err'); }
  setHireStep(hireStep + 1);
});
on($('#hBack'), 'click', () => setHireStep(hireStep - 1));
on($('#hireForm'), 'submit', async (e) => {
  e.preventDefault();
  const btn = $('#hSubmit'); btn.disabled = true; btn.textContent = 'Booking…';
  await fakeDelay(1000);
  btn.disabled = false; btn.textContent = 'Confirm hire';
  closeModal(hireModal);
  toast('Hire request sent', 'ok', `${hireFor} will respond within 24h.`);
});
/* ===========================================================
   TOASTS
   =========================================================== */
function toast(title, kind = 'info', sub = '') {
  const stack = $('#toastStack');
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = 'opacity .3s, transform .3s'; }, 3600);
  setTimeout(() => el.remove(), 4000);
}
/* ===========================================================
   Custom cursor (desktop)
   =========================================================== */
const isTouch = matchMedia('(hover: none)').matches;
if (isTouch) document.body.classList.add('touch');
if (!isTouch) {
  const dot = $('.cursor-dot'), ring = $('.cursor-ring');
  let rx = 0, ry = 0, dx = 0, dy = 0;
  on(window, 'mousemove', (e) => {
    dx = e.clientX; dy = e.clientY;
    dot.style.transform = `translate(${dx}px, ${dy}px) translate(-50%,-50%)`;
  });
  const loop = () => { rx += (dx - rx) * 0.18; ry += (dy - ry) * 0.18; ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`; requestAnimationFrame(loop); };
  loop();
  $$('a, button, input, textarea, select, .feature, .fcard, .team, .price, summary').forEach(el => {
    on(el, 'mouseenter', () => ring.classList.add('hover'));
    on(el, 'mouseleave', () => ring.classList.remove('hover'));
  });
}
/* ===========================================================
   Feature card spotlight (mouse-tracking gradient)
   =========================================================== */
$$('.feature').forEach(f => on(f, 'mousemove', (e) => {
  const r = f.getBoundingClientRect();
  f.style.setProperty('--mx', `${e.clientX - r.left}px`);
}));
/* ===========================================================
   Welcome toast (first visit)
   =========================================================== */
if (!store.get('wl_seen')) {
  setTimeout(() => toast('Welcome to WorkLink 👋', 'info', 'Take the 90s tour — escrow, teams, and more.'), 1200);
  store.set('wl_seen', true);
}
console.log('%cWorkLink %c· UI ready','color:#3b6cf0;font-weight:700','color:#7a8499');
})();