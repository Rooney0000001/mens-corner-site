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

/* ---------- Page chrome ---------- */
function chrome() {
  const page = document.body.dataset.page;
  const links = [['blog', '/blog', 'Blog'], ['word', '/word', 'Word of the day'], ['videos', '/videos', 'Videos'], ['photos', '/photos', 'Photos']];
  const join = CONFIG.WHATSAPP_URL ? `<a class="join" href="${esc(CONFIG.WHATSAPP_URL)}" target="_blank" rel="noopener">Join the channel</a>` : '';
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="site-head"><div class="wrap">
      <div class="bar">
        <a class="brand" href="/"><img src="/logo-mark.png" alt=""><span>Men's Corner</span></a>${join}
      </div>
      <nav class="nav" aria-label="Main">
        ${links.map(([k, h, l]) => `<a href="${h}" ${k === page ? 'aria-current="page"' : ''}>${l}</a>`).join('')}
      </nav>
    </div></header>`);
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="site-foot"><div class="wrap">
      <img src="/logo.png" alt="Men's Corner">
      <span>&copy; ${new Date().getFullYear()} Men's Corner</span>
    </div></footer>`);
}

/* ---------- Renderers ---------- */
function featuredPost(p) {
  const bg = p.cover_url ? `style="background-image:url('${esc(p.cover_url)}')"` : '';
  return `<a class="featured" href="/post?slug=${encodeURIComponent(p.slug)}" ${bg}>
    <div class="inner">
      <span class="tag">${esc(p.category_name || '')}</span>
      <h3>${esc(p.title)}</h3>
      ${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}
    </div></a>`;
}
function postRow(p) {
  return `<a class="row ${p.cover_url ? '' : 'no-thumb'}" href="/post?slug=${encodeURIComponent(p.slug)}">
    <div>
      <span class="tag">${esc(p.category_name || '')}</span>
      <h3>${esc(p.title)}</h3>
      ${p.excerpt ? `<p class="excerpt">${esc(p.excerpt)}</p>` : ''}
      <div class="meta">${fmtDate(p.created_at)}</div>
    </div>
    ${p.cover_url ? `<img class="thumb" src="${esc(p.cover_url)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
  </a>`;
}
function videoCard(v, i) {
  return `<button class="vcard" data-v="${i}"><div class="vthumb">${img(videoThumb(v))}</div><h3>${esc(v.title)}</h3></button>`;
}
function photoBtn(p, i) {
  return `<button class="pbtn" data-p="${i}" aria-label="${esc(p.caption || 'Open photo')}">${img(p.url)}</button>`;
}
function chips(cats, active) {
  return `<div class="chips">
    <a class="chip" href="/blog" aria-current="${!active}">All</a>
    ${cats.map((c) => `<a class="chip" href="/blog?category=${encodeURIComponent(c.slug)}" aria-current="${active === c.slug}">${esc(c.name)}</a>`).join('')}
  </div>`;
}
function wordBlock(w) {
  return `<p class="hero-date">Word of the day, ${fmtDate(w.date)}</p>
    <h1 class="hero-word">${esc(w.word)}</h1>
    <p class="hero-meaning">${esc(w.meaning)}</p>
    ${w.example ? `<p class="hero-example">${esc(w.example)}</p>` : ''}`;
}

/* ---------- Modal ---------- */
function openModal(html) {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal';
  m.id = 'modal';
  m.innerHTML = `<button class="modal-close" aria-label="Close">&times;</button><div class="modal-box">${html}</div>`;
  m.addEventListener('click', (e) => { if (e.target === m || e.target.classList.contains('modal-close')) closeModal(); });
  document.body.appendChild(m);
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  const m = $('#modal');
  if (m) m.remove();
  document.body.style.overflow = '';
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

function playVideo(v) {
  let src = '';
  if (ytId(v.url)) src = `https://www.youtube.com/embed/${ytId(v.url)}?autoplay=1&rel=0`;
  else if (/facebook\.com|fb\.watch/.test(v.url)) src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(v.url)}&show_text=false&autoplay=true`;
  else { window.open(v.url, '_blank', 'noopener'); return; }
  openModal(`<div class="player"><iframe src="${esc(src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
    <p class="modal-title">${esc(v.title)}</p>${v.description ? `<p class="modal-desc">${esc(v.description)}</p>` : ''}`);
}
function showPhoto(p) {
  openModal(`<img class="big" src="${esc(p.url)}" alt="${esc(p.caption || '')}">${p.caption ? `<p class="modal-title">${esc(p.caption)}</p>` : ''}`);
}
function wireMedia(root, videos, photos) {
  root.addEventListener('click', (e) => {
    const v = e.target.closest('[data-v]');
    const p = e.target.closest('[data-p]');
    if (v && videos) playVideo(videos[v.dataset.v]);
    if (p && photos) showPhoto(photos[p.dataset.p]);
  });
}

/* ---------- Pages ---------- */
const pages = {
  async home() {
    const main = $('#main');
    const [word, cats, posts, videos, photos] = await Promise.allSettled([
      get('/api/words/today'), get('/api/categories'), get('/api/posts?limit=4'), get('/api/videos'), get('/api/photos'),
    ]).then((r) => r.map((x) => (x.status === 'fulfilled' ? x.value : null)));

    const hero = word
      ? `<section class="hero"><div class="wrap">${wordBlock(word)}<a class="hero-link" href="/word">Read past words</a></div></section>`
      : `<section class="hero"><div class="wrap hero-empty"><img src="/logo.png" alt="Men's Corner"><h1 class="hero-word">A corner for men who want to grow</h1></div></section>`;

    let html = hero;
    if (cats && cats.length) html += `<div class="wrap"><div class="section"><div class="section-head"><h2>Topics</h2></div>${chips(cats, null)}</div></div>`;
    if (posts && posts.length) {
      html += `<div class="wrap"><section class="section"><div class="section-head"><h2>Latest posts</h2><a href="/blog">See all</a></div>
        ${featuredPost(posts[0])}${posts.slice(1).map(postRow).join('')}</section></div>`;
    }
    if (videos && videos.length) {
      const vs = videos.slice(0, 3);
      html += `<div class="wrap"><section class="section" id="vsec"><div class="section-head"><h2>Videos</h2><a href="/videos">See all</a></div>
        <div class="grid videos">${vs.map(videoCard).join('')}</div></section></div>`;
      main.dataset.videos = JSON.stringify(vs);
    }
    if (photos && photos.length) {
      const ps = photos.slice(0, 8);
      html += `<div class="wrap"><section class="section" id="psec"><div class="section-head"><h2>Photos</h2><a href="/photos">See all</a></div>
        <div class="grid photos">${ps.map(photoBtn).join('')}</div></section></div>`;
      main.dataset.photos = JSON.stringify(ps);
    }
    if (CONFIG.WHATSAPP_URL) {
      html += `<div class="wrap"><div class="cta"><h2>Get every post and word of the day on WhatsApp</h2>
        <a class="btn" href="${esc(CONFIG.WHATSAPP_URL)}" target="_blank" rel="noopener">Join the channel</a></div></div>`;
    }
    main.innerHTML = html;
    wireMedia(main, main.dataset.videos && JSON.parse(main.dataset.videos), main.dataset.photos && JSON.parse(main.dataset.photos));
  },

  async blog() {
    const main = $('#main');
    const active = new URLSearchParams(location.search).get('category');
    main.innerHTML = `<div class="wrap"><h1 class="page-title">Blog</h1><div id="chips"></div><div id="list">${state('Loading...')}</div></div>`;
    try {
      const [cats, posts] = await Promise.all([get('/api/categories'), get('/api/posts' + (active ? `?category=${encodeURIComponent(active)}` : ''))]);
      $('#chips').innerHTML = chips(cats, active);
      $('#list').innerHTML = posts.length ? posts.map(postRow).join('') : state('No posts here yet. Check back soon.');
    } catch { $('#list').innerHTML = state(FAIL); }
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
      const wa = 'https://wa.me/?text=' + encodeURIComponent(p.title + ' ' + location.href);
      main.innerHTML = `<article class="article">
        <a class="tag" href="/blog?category=${encodeURIComponent(p.category_slug || '')}">${esc(p.category_name || 'Blog')}</a>
        <h1>${esc(p.title)}</h1>
        <div class="meta">${fmtDate(p.created_at)}</div>
        ${p.cover_url ? `<img class="cover" src="${esc(p.cover_url)}" alt="" onerror="this.remove()">` : ''}
        <div class="prose">${body}</div>
        <div class="share">
          <a class="btn" href="${wa}" target="_blank" rel="noopener">Share on WhatsApp</a>
          <button class="btn ghost" id="copy">Copy link</button>
        </div></article>`;
      $('#copy').onclick = async (e) => {
        try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Link copied'; } catch { e.target.textContent = 'Copy failed'; }
      };
    } catch { main.innerHTML = `<div class="article">${state('This post could not be found.')}<a class="btn ghost" href="/blog">Back to the blog</a></div>`; }
  },

  async word() {
    const main = $('#main');
    main.innerHTML = `<div class="wrap">${state('Loading...')}</div>`;
    try {
      const all = (await get('/api/words')).filter((w) => w.date <= todayStr());
      if (!all.length) { main.innerHTML = `<div class="wrap"><h1 class="page-title">Word of the day</h1>${state('The first word is coming soon.')}</div>`; return; }
      const [now, ...past] = all;
      main.innerHTML = `<section class="hero"><div class="wrap">${wordBlock(now)}</div></section>
        <div class="wrap">${past.length ? `<section class="section"><div class="section-head"><h2>Past words</h2></div>
        ${past.map((w) => `<div class="word-item"><div class="meta">${fmtDate(w.date)}</div><h3>${esc(w.word)}</h3><p>${esc(w.meaning)}</p>${w.example ? `<p class="ex">${esc(w.example)}</p>` : ''}</div>`).join('')}</section>` : ''}</div>`;
    } catch { main.innerHTML = `<div class="wrap">${state(FAIL)}</div>`; }
  },

  async videos() {
    const main = $('#main');
    main.innerHTML = `<div class="wrap"><h1 class="page-title">Videos</h1><div id="g">${state('Loading...')}</div></div>`;
    try {
      const vs = await get('/api/videos');
      $('#g').innerHTML = vs.length ? `<div class="grid videos">${vs.map(videoCard).join('')}</div>` : state('No videos yet. Check back soon.');
      wireMedia(main, vs, null);
    } catch { $('#g').innerHTML = state(FAIL); }
  },

  async photos() {
    const main = $('#main');
    main.innerHTML = `<div class="wrap"><h1 class="page-title">Photos</h1><div id="g">${state('Loading...')}</div></div>`;
    try {
      const ps = await get('/api/photos');
      $('#g').innerHTML = ps.length ? `<div class="grid photos">${ps.map(photoBtn).join('')}</div>` : state('No photos yet. Check back soon.');
      wireMedia(main, null, ps);
    } catch { $('#g').innerHTML = state(FAIL); }
  },
};

document.addEventListener('DOMContentLoaded', () => {
  chrome();
  const run = pages[document.body.dataset.page];
  if (run) run();
});
