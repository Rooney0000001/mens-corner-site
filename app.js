document.documentElement.classList.add('js');

const CONFIG = {
  API: 'https://menscorner-backend.rooneywonder90.workers.dev',
  WHATSAPP_URL: '', // paste your WhatsApp channel link here, between the quotes
};

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (d) => {
  if (!d) return '';
  const s = String(d);
  const iso = s.length > 10 ? s.replace(' ', 'T') + 'Z' : s + 'T00:00:00';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const todayStr = () => new Date().toISOString().slice(0, 10);
const get = async (path) => {
  const r = await fetch(CONFIG.API + path);
  if (!r.ok) throw new Error('Request failed');
  return r.json();
};
const ytId = (u) => ((u || '').match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{11})/) || [])[1];
const videoThumb = (v) => v.thumbnail_url || (ytId(v.url) ? `https://i.ytimg.com/vi/${ytId(v.url)}/hqdefault.jpg` : '');
const img = (url, cls = '') => (url ? `<img class="${cls}" src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : '');
const state = (msg) => `<p class="state">${msg}</p>`;
const FAIL = 'Could not load this right now. Check your connection and refresh.';
const readMins = (t) => Math.max(1, Math.round(String(t || '').trim().split(/\s+/).length / 200));
const waLink = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);

function observeReveals() {
  const els = document.querySelectorAll('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

function fitWord(el) {
  if (!el) return;
  const fit = () => {
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth && size > 18) { size -= 2; el.style.fontSize = size + 'px'; }
  };
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('resize', fit);
}

/* ---------- Page chrome ---------- */
function chrome() {
  const join = CONFIG.WHATSAPP_URL ? `<a class="join" href="${esc(CONFIG.WHATSAPP_URL)}" target="_blank" rel="noopener">Join the channel</a>` : '';
  const links = [['/#word', 'Word of the day'], ['/#posts', 'Posts'], ['/#videos', 'Videos'], ['/#photos', 'Photos']];
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="site-head"><div class="wrap">
      <div class="bar"><a class="brand" href="/"><img src="/logo-mark.png" alt=""><span>Men's Corner</span></a>${join}</div>
      <nav class="nav" aria-label="Main">${links.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</nav>
    </div></header>`);
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="site-foot"><div class="wrap">
      <img src="/logo.png" alt="Men's Corner">
      <nav class="foot-links" aria-label="Footer">${links.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</nav>
      <span>&copy; ${new Date().getFullYear()} Men's Corner</span>
    </div></footer>`);
}

/* ---------- Renderers ---------- */
function featuredPost(p) {
  const bg = p.cover_url ? `style="background-image:url('${esc(p.cover_url)}')"` : '';
  return `<a class="featured" href="/post?slug=${encodeURIComponent(p.slug)}" ${bg}>
    <div class="inner"><span class="tag">${esc(p.category_name || '')}</span>
    <h3>${esc(p.title)}</h3>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}</div></a>`;
}
function postCard(p, i = 0) {
  const media = p.cover_url ? `<img class="cv" src="${esc(p.cover_url)}" alt="" loading="lazy" onerror="this.remove()">` : `<img class="mk" src="/logo-mark.png" alt="">`;
  return `<a class="pcard" style="--n:${Math.min(i, 8)}" href="/post?slug=${encodeURIComponent(p.slug)}">
    <div class="pimg">${media}</div>
    <div class="pbody"><span class="tag">${esc(p.category_name || '')}</span>
      <h3>${esc(p.title)}</h3>${p.excerpt ? `<p class="pex">${esc(p.excerpt)}</p>` : ''}
      <div class="pmeta"><span>${fmtDate(p.created_at)}</span><span>${readMins(p.content)} min read</span></div>
    </div></a>`;
}
function videoCard(v, i) {
  return `<button class="vcard" data-v="${i}"><div class="vthumb">${img(videoThumb(v))}</div><h3>${esc(v.title)}</h3></button>`;
}
function wordItem(w) {
  return `<div class="word-item"><div class="meta">${fmtDate(w.date)}</div><h3>${esc(w.word)}</h3><p>${esc(w.meaning)}</p>${w.example ? `<p class="ex">${esc(w.example)}</p>` : ''}</div>`;
}

/* ---------- Modal, player, lightbox ---------- */
const lb = { list: [], i: 0 };
function openModal(html) {
  const old = $('#modal');
  if (old) old.remove();
  const m = document.createElement('div');
  m.className = 'modal';
  m.id = 'modal';
  m.innerHTML = `<button class="modal-close" aria-label="Close">&times;</button><div class="modal-box">${html}</div>`;
  m.addEventListener('click', (e) => {
    const nav = e.target.closest('.lb-nav');
    if (nav) { lbStep(nav.classList.contains('prev') ? -1 : 1); return; }
    if (e.target === m || e.target.classList.contains('modal-close')) closeModal();
  });
  let x0 = null;
  m.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  m.addEventListener('touchend', (e) => {
    if (x0 === null || lb.list.length < 2) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) lbStep(dx < 0 ? 1 : -1);
    x0 = null;
  });
  document.body.appendChild(m);
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  const m = $('#modal');
  if (m) m.remove();
  lb.list = [];
  document.body.style.overflow = '';
}
function lbRender() {
  const p = lb.list[lb.i];
  const nav = lb.list.length > 1 ? '<button class="lb-nav prev" aria-label="Previous photo">&lsaquo;</button><button class="lb-nav next" aria-label="Next photo">&rsaquo;</button>' : '';
  openModal(`<div class="lb">${nav}<img class="big" src="${esc(p.url)}" alt="${esc(p.caption || '')}"></div>
    ${p.caption ? `<p class="modal-title">${esc(p.caption)}</p>` : ''}<p class="modal-desc">${lb.i + 1} of ${lb.list.length}</p>`);
}
function lbStep(d) { lb.i = (lb.i + d + lb.list.length) % lb.list.length; lbRender(); }
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
  if ($('#modal') && lb.list.length > 1) {
    if (e.key === 'ArrowRight') lbStep(1);
    if (e.key === 'ArrowLeft') lbStep(-1);
  }
});
function playVideo(v) {
  let src = '';
  if (ytId(v.url)) src = `https://www.youtube.com/embed/${ytId(v.url)}?autoplay=1&rel=0`;
  else if (/facebook\.com|fb\.watch/.test(v.url)) src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(v.url)}&show_text=false&autoplay=true`;
  else { window.open(v.url, '_blank', 'noopener'); return; }
  lb.list = [];
  openModal(`<div class="player"><iframe src="${esc(src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
    <p class="modal-title">${esc(v.title)}</p>${v.description ? `<p class="modal-desc">${esc(v.description)}</p>` : ''}`);
}

/* ---------- Home sections ---------- */
async function loadTicker(catsP) {
  const cats = await catsP;
  const names = cats && cats.length ? cats.map((c) => c.name) : ['Mindset', 'Discipline', 'Relationships', 'Money', 'Fitness', 'Fatherhood'];
  const set = names.map((n) => `<span>${esc(n)}</span><i></i>`).join('');
  $('#track').innerHTML = set.repeat(Math.max(2, Math.ceil(8 / names.length)) * 2);
}

async function loadWord() {
  const box = $('#wordbox');
  try {
    const w = await get('/api/words/today');
    if (!w) {
      box.innerHTML = `<div class="wordcard"><div class="wc-top"><b>Word of the day</b></div><p class="wc-meaning">Today's word is on its way. Check back soon.</p></div>`;
      return;
    }
    const letters = [...w.word.toUpperCase()].map((c, i) => (c === ' ' ? ' ' : `<span class="l" style="--i:${i}">${esc(c)}</span>`)).join('');
    box.innerHTML = `<article class="wordcard reveal">
      <div class="wc-top"><b>Word of the day</b><span>${fmtDate(w.date)}</span></div>
      <h2 class="wc-word" id="wcw">${letters}</h2>
      <p class="wc-meaning">${esc(w.meaning)}</p>
      ${w.example ? `<p class="wc-ex">${esc(w.example)}</p>` : ''}
      <div class="wc-actions">
        <a class="btn" target="_blank" rel="noopener" href="${waLink(`Word of the day: ${w.word}\n${w.meaning}\n\n${location.origin}`)}">Share on WhatsApp</a>
        <button class="btn ghost" id="pastBtn">Past words</button>
      </div>
      <div class="past" id="past" hidden></div></article>`;
    fitWord($('#wcw'));
    observeReveals();
    $('#pastBtn').onclick = async (e) => {
      const past = $('#past');
      if (!past.hidden) { past.hidden = true; e.target.textContent = 'Past words'; return; }
      past.hidden = false;
      e.target.textContent = 'Hide past words';
      if (past.dataset.loaded) return;
      past.innerHTML = state('Loading...');
      try {
        const all = (await get('/api/words')).filter((x) => x.date <= todayStr() && x.id !== w.id);
        past.innerHTML = all.length ? all.map(wordItem).join('') : state('No past words yet.');
        past.dataset.loaded = '1';
      } catch { past.innerHTML = state(FAIL); }
    };
  } catch { box.innerHTML = state(FAIL); }
}

async function loadPosts(catsP) {
  const box = $('#postsbox');
  try {
    const [posts, cats] = await Promise.all([get('/api/posts?limit=100'), catsP]);
    if (!posts.length) { box.innerHTML = state('Posts are coming soon.'); return; }
    const used = (cats || []).filter((c) => posts.some((p) => p.category_slug === c.slug));
    let active = null;
    let shown = 6;
    const draw = () => {
      const list = active ? posts.filter((p) => p.category_slug === active) : posts;
      const chips = used.length ? `<div class="chips">
        <button class="chip" data-cat="" aria-pressed="${!active}">All</button>
        ${used.map((c) => `<button class="chip" data-cat="${esc(c.slug)}" aria-pressed="${active === c.slug}">${esc(c.name)}</button>`).join('')}</div>` : '';
      let body = '';
      if (list.length) {
        const [first, ...rest] = list;
        body = featuredPost(first) + `<div class="pgrid">${rest.slice(0, shown).map(postCard).join('')}</div>` +
          (rest.length > shown ? '<div class="more"><button class="btn ghost" data-more>Show more posts</button></div>' : '');
      } else body = state('No posts in this topic yet.');
      box.innerHTML = chips + body;
    };
    box.onclick = (e) => {
      const c = e.target.closest('[data-cat]');
      if (c) { active = c.dataset.cat || null; shown = 6; draw(); }
      if (e.target.closest('[data-more]')) { shown += 6; draw(); }
    };
    draw();
  } catch { box.innerHTML = state(FAIL); }
}

async function loadVideos() {
  const sec = $('#videos');
  try {
    const vs = await get('/api/videos');
    if (!vs.length) { sec.remove(); return; }
    $('#vbox').innerHTML = `<div class="vtrack" id="vtrack">${vs.map(videoCard).join('')}</div>`;
    sec.hidden = false;
    sec.onclick = (e) => {
      const v = e.target.closest('[data-v]');
      const a = e.target.closest('[data-arrow]');
      if (v) playVideo(vs[v.dataset.v]);
      if (a) $('#vtrack').scrollBy({ left: Number(a.dataset.arrow) * 340, behavior: 'smooth' });
    };
    observeReveals();
  } catch { sec.remove(); }
}

async function loadPhotos() {
  const sec = $('#photos');
  try {
    const ps = await get('/api/photos');
    if (!ps.length) { sec.remove(); return; }
    let shown = 12;
    const draw = () => {
      $('#pbox').innerHTML = `<div class="pgallery">${ps.slice(0, shown).map((p, i) =>
        `<button class="pbtn ${i % 7 === 0 ? 'wide' : ''}" data-p="${i}" aria-label="${esc(p.caption || 'Open photo')}">${img(p.url)}</button>`).join('')}</div>` +
        (ps.length > shown ? '<div class="more"><button class="btn ghost" data-more>Show more photos</button></div>' : '');
    };
    sec.hidden = false;
    sec.onclick = (e) => {
      const p = e.target.closest('[data-p]');
      if (p) { lb.list = ps; lb.i = Number(p.dataset.p); lbRender(); }
      if (e.target.closest('[data-more]')) { shown += 12; draw(); }
    };
    draw();
    observeReveals();
  } catch { sec.remove(); }
}

/* ---------- Pages ---------- */
const toHome = (hash) => () => location.replace('/' + hash);
const pages = {
  home() {
    const join = CONFIG.WHATSAPP_URL ? `<a class="btn ghost" href="${esc(CONFIG.WHATSAPP_URL)}" target="_blank" rel="noopener">Join on WhatsApp</a>` : '';
    $('#main').innerHTML = `
      <section class="intro">
        <img class="watermark" src="/logo-mark.png" alt="">
        <div class="wrap">
          <h1 class="rise" style="--d:.05s">A corner for men who want to <em>grow</em></h1>
          <p class="intro-sub rise" style="--d:.2s">Guidance on masculinity, discipline and everyday life. Read the latest posts, learn today's word and watch the videos, all in one place.</p>
          <div class="intro-actions rise" style="--d:.35s"><a class="btn" href="#word">See today's word</a><a class="btn ghost" href="#posts">Read the posts</a>${join}</div>
        </div>
      </section>
      <div class="ticker" aria-hidden="true"><div class="track" id="track"></div></div>
      <section class="wrap word-sec" id="word"><div id="wordbox">${state('Loading...')}</div></section>
      <section class="wrap section" id="posts"><div class="section-head"><h2>Posts</h2></div><div id="postsbox">${state('Loading...')}</div></section>
      <section class="section reveal" id="videos" hidden>
        <div class="wrap"><div class="section-head"><h2>Videos</h2><div class="arrows"><button class="arrow" data-arrow="-1" aria-label="Scroll left">&lsaquo;</button><button class="arrow" data-arrow="1" aria-label="Scroll right">&rsaquo;</button></div></div></div>
        <div id="vbox"></div>
      </section>
      <section class="wrap section reveal" id="photos" hidden><div class="section-head"><h2>Photos</h2></div><div id="pbox"></div></section>
      ${CONFIG.WHATSAPP_URL ? `<div class="wrap"><div class="cta reveal"><h2>Get the word of the day and every new post on WhatsApp</h2><a class="btn" href="${esc(CONFIG.WHATSAPP_URL)}" target="_blank" rel="noopener">Join the channel</a></div></div>` : ''}`;
    const catsP = get('/api/categories').catch(() => null);
    loadTicker(catsP);
    loadWord();
    loadPosts(catsP);
    loadVideos();
    loadPhotos();
    observeReveals();
  },

  async post() {
    const main = $('#main');
    const slug = new URLSearchParams(location.search).get('slug');
    main.innerHTML = `<div class="article">${state('Loading...')}</div>`;
    try {
      if (!slug) throw new Error('missing');
      const p = await get('/api/posts/' + encodeURIComponent(slug));
      document.title = p.title + " | Men's Corner";
      const body = String(p.content || '').split(/\n{2,}/).map((t) => `<p>${esc(t.trim()).replace(/\n/g, '<br>')}</p>`).join('');
      main.innerHTML = `<div class="progress" id="prog"></div>
        <article class="article">
          <a class="back" href="/#posts">&larr; All posts</a><br>
          <span class="tag">${esc(p.category_name || 'Blog')}</span>
          <h1>${esc(p.title)}</h1>
          <div class="meta"><span>${fmtDate(p.created_at)}</span><span>${readMins(p.content)} min read</span></div>
          ${p.cover_url ? `<img class="cover" src="${esc(p.cover_url)}" alt="" onerror="this.remove()">` : ''}
          <div class="prose">${body}</div>
          <div class="share">
            <a class="btn" href="${waLink(p.title + ' ' + location.href)}" target="_blank" rel="noopener">Share on WhatsApp</a>
            <button class="btn ghost" id="copy">Copy link</button>
          </div>
        </article>
        <div class="wrap" id="more"></div>`;
      $('#copy').onclick = async (e) => {
        try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Link copied'; } catch { e.target.textContent = 'Copy failed'; }
      };
      const prog = $('#prog');
      const onScroll = () => {
        const h = document.documentElement.scrollHeight - innerHeight;
        prog.style.width = (h > 0 ? Math.min(100, (scrollY / h) * 100) : 0) + '%';
      };
      addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      try {
        const others = (await get('/api/posts?limit=7')).filter((x) => x.slug !== p.slug).slice(0, 3);
        if (others.length) $('#more').innerHTML = `<section class="section"><div class="section-head"><h2>More posts</h2></div><div class="pgrid">${others.map(postCard).join('')}</div></section>`;
      } catch { /* related posts are optional */ }
    } catch { main.innerHTML = `<div class="article">${state('This post could not be found.')}<a class="btn ghost" href="/#posts">Back to the posts</a></div>`; }
  },

  // Old page addresses now send visitors to the matching section on the home page.
  blog: toHome('#posts'),
  word: toHome('#word'),
  videos: toHome('#videos'),
  photos: toHome('#photos'),
};

document.addEventListener('DOMContentLoaded', () => {
  chrome();
  const run = pages[document.body.dataset.page];
  if (run) run();
});
