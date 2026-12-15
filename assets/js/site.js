// Page rendering for every page. Each page sets <body data-page="home|about|articles|gallery">.
// Content lives in /data/*.json — edit it through the admin form, not here.

const PAGE = document.body.dataset.page || 'home';
const PAGE_DATA = {
  home: ['profile', 'projects', 'articles', 'awards', 'gallery'],
  about: ['profile', 'experience', 'education', 'publications', 'awards', 'certifications', 'skills'],
  articles: ['profile', 'articles'],
  gallery: ['profile', 'gallery'],
  notfound: ['profile'],
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* ---------------- small helpers ---------------- */

const status = (s) => (s ? `<span class="status s-${slug(s)}">${esc(s)}</span>` : '');
const sample = (x) => (x && x.sample ? '<span class="sample">Sample: replace me</span>' : '');
const points = (items, cls) => {
  const list = (items || []).filter(Boolean);
  return list.length ? `<ul class="${cls}">${list.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
};
const tagList = (items) => `<div class="tags">${(items || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`;
const extLink = (title, url) => (safeUrl(url) ? `<a href="${safeUrl(url)}" target="_blank" rel="noopener">${esc(title)}</a>` : esc(title));
const byDateDesc = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));

function fmtDate(d) {
  const m = String(d || '').match(/^(\d{4})(?:-(\d{1,2}))?/);
  if (!m) return esc(d || '');
  return m[2] ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : m[1];
}

function emptyState(text, hint) {
  return `<div class="empty-state"><p>${esc(text)}</p>${hint ? `<p class="mono">${esc(hint)}</p>` : ''}</div>`;
}

function linkButtons(p) {
  const hasEmail = p.email && p.email !== 'your.email@example.com';
  const links = [
    hasEmail ? ['Email me', `mailto:${p.email}`, 'btn-lime'] : null,
    p.linkedin ? ['LinkedIn', p.linkedin, hasEmail ? 'btn-ghost' : 'btn-lime'] : null,
    p.github ? ['GitHub', p.github, 'btn-ghost'] : null,
    p.medium ? ['Medium', p.medium, 'btn-ghost'] : null,
    p.orcid ? ['ORCID', p.orcid, 'btn-ghost'] : null,
    p.resume ? ['Résumé', p.resume, 'btn-ghost'] : null,
  ].filter(Boolean);
  return links.map(([label, url, cls]) => {
    const href = safeUrl(url);
    if (!href) return '';
    const ext = /^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : '';
    return `<a class="${cls}" href="${href}"${ext}>${esc(label)} <span aria-hidden="true">↗</span></a>`;
  }).join('');
}

/* ---------------- shared: profile bits on every page ---------------- */

function renderShared(p) {
  if (!p) return;
  const words = (p.name || '').split(/\s+/).filter(Boolean);
  const short = words.length > 2 ? `${words[0]} ${words[words.length - 1]}` : p.name;
  document.querySelectorAll('[data-brand-name]').forEach((e) => { e.textContent = short; });
  document.querySelectorAll('[data-full-name]').forEach((e) => { e.textContent = p.name; });
  const cl = $('contact-links'); if (cl) cl.innerHTML = linkButtons(p);
}

/* ---------------- HOME ---------------- */

let allProjects = [];

function renderHome(d) {
  const p = d.profile || {};
  if (p.eyebrow) $('hero-eyebrow').textContent = p.eyebrow;
  if (p.headline) $('hero-headline').textContent = p.headline;
  $('hero-tagline').textContent = p.tagline || '';
  $('hero-now').textContent = p.currently ? `Now: ${p.currently}` : '';
  document.title = `${p.name || 'Portfolio'}${p.title ? ': ' + p.title : ''}`;

  renderProjects(d.projects);

  // Writing teaser: three newest articles
  const arts = (d.articles || []).slice().sort(byDateDesc).slice(0, 3);
  $('writing-teaser').innerHTML = arts.length ? arts.map(articleRow).join('') : emptyState('Articles you publish will appear here.');

  // Recognition teaser
  const aw = (d.awards || []).slice().sort((a, b) => String(b.year || '').localeCompare(String(a.year || ''))).slice(0, 3);
  $('awards-teaser').innerHTML = aw.length ? aw.map((a) => `
    <article class="award-card">
      <span class="award-year mono">${esc(a.year)}</span>
      <h3>${extLink(a.title, a.link)}</h3>
      <p>${esc(a.issuer)}</p>${sample(a)}
    </article>`).join('') : emptyState('Awards and recognition will appear here.');

  // Gallery teaser: featured photos first
  const photos = (d.gallery || []).slice().sort((a, b) => (b.featured === true) - (a.featured === true)).slice(0, 4);
  $('gallery-teaser').innerHTML = photos.map((ph) => `
    <a class="strip-photo" href="gallery.html">
      <img src="${safeUrl(ph.src)}" alt="${esc(ph.caption || ph.album || 'Photo')}" loading="lazy">
      <span class="strip-cap">${esc(ph.album || '')}</span>
    </a>`).join('') || emptyState('Photos you add will appear here.');
}

function renderProjects(items) {
  allProjects = (items || []).map((p, i) => ({ ...p, _i: i })).sort((a, b) =>
    (b.featured === true) - (a.featured === true) || String(b.year || '').localeCompare(String(a.year || '')) || a._i - b._i);
  const cats = ['All', ...new Set(allProjects.map((p) => p.category).filter(Boolean))];
  const f = $('project-filters');
  f.innerHTML = cats.map((c, i) => `<button class="filter" data-cat="${esc(c)}" aria-pressed="${i === 0}">${esc(c)}</button>`).join('');
  f.addEventListener('click', (e) => {
    const b = e.target.closest('.filter'); if (!b) return;
    f.querySelectorAll('.filter').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    drawCards(b.dataset.cat);
  });
  $('project-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.card'); if (card) openProject(allProjects[Number(card.dataset.idx)]);
  });
  drawCards('All');
}

function drawCards(cat) {
  const grid = $('project-grid');
  const list = allProjects.map((p, idx) => ({ p, idx })).filter(({ p }) => cat === 'All' || p.category === cat);
  grid.innerHTML = list.map(({ p, idx }) => `
    <button class="card${p.featured ? ' big' : ''}" data-idx="${idx}" aria-haspopup="dialog">
      <span class="card-top"><span class="card-title">${esc(p.title)}</span><span class="card-arrow" aria-hidden="true">↗</span></span>
      <span class="card-viz"><canvas aria-hidden="true"></canvas></span>
      <span class="card-foot">
        <span class="card-summary">${esc(p.summary)}</span>
        <span class="card-meta"><span>${esc(p.category)}${p.year ? ' / ' + esc(p.year) : ''}</span>${status(p.status)}</span>
      </span>
    </button>`).join('') || emptyState('No projects in this area yet.');
  const big = grid.querySelectorAll('.card.big');
  if (big.length % 2 === 1) big[big.length - 1].classList.add('wide');
  grid.querySelectorAll('.card').forEach((card) => {
    const p = allProjects[Number(card.dataset.idx)];
    attachViz(card.querySelector('canvas'), p.visual || VIZ_BY_CATEGORY[p.category] || 'cloud', p.title);
  });
}

function openProject(p) {
  const dlg = $('project-dialog');
  $('dlg-meta').textContent = [p.category, p.status, p.year].filter(Boolean).join(' / ');
  $('dlg-title').textContent = p.title;
  $('dlg-summary').textContent = p.summary || '';
  $('dlg-points').innerHTML = (p.highlights || []).filter(Boolean).map((h) => `<li>${esc(h)}</li>`).join('');
  $('dlg-tags').innerHTML = (p.tech || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
  $('dlg-links').innerHTML = [
    safeUrl(p.link) ? `<a href="${safeUrl(p.link)}" target="_blank" rel="noopener">View live ↗</a>` : '',
    safeUrl(p.repo) ? `<a href="${safeUrl(p.repo)}" target="_blank" rel="noopener">View code ↗</a>` : '',
    safeUrl(p.article) ? `<a href="${safeUrl(p.article)}" target="_blank" rel="noopener">Read the write-up ↗</a>` : '',
  ].join('');
  const old = $('dlg-viz'), fresh = old.cloneNode(false);
  old.replaceWith(fresh);
  dlg.showModal();
  attachViz(fresh, p.visual || VIZ_BY_CATEGORY[p.category] || 'cloud', p.title + '-detail');
}

/* ---------------- ARTICLES ---------------- */

function articleRow(a) {
  const href = safeUrl(a.url);
  const inner = `
    <span class="art-meta mono"><span class="art-platform p-${slug(a.platform)}">${esc(a.platform || 'Article')}</span><span>${fmtDate(a.date)}</span></span>
    <span class="art-main">
      <span class="art-title">${esc(a.title)}</span>
      ${a.summary ? `<span class="art-summary">${esc(a.summary)}</span>` : ''}
      ${(a.tags || []).length ? `<span class="art-tags">${a.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</span>` : ''}
      ${sample(a)}
    </span>
    <span class="art-arrow" aria-hidden="true">↗</span>`;
  return href
    ? `<a class="art-row" href="${href}" target="_blank" rel="noopener">${inner}</a>`
    : `<div class="art-row">${inner.replace('<span class="art-arrow" aria-hidden="true">↗</span>', '<span></span>')}</div>`;
}

function renderArticles(d) {
  const all = (d.articles || []).slice().sort(byDateDesc);
  const platforms = ['All', ...new Set(all.map((a) => a.platform).filter(Boolean))];
  const f = $('article-filters'), q = $('article-search'), list = $('article-list'), count = $('article-count');
  let current = 'All';
  f.innerHTML = platforms.map((p, i) => `<button class="filter" data-p="${esc(p)}" aria-pressed="${i === 0}">${esc(p)}</button>`).join('');

  const draw = () => {
    const term = q.value.trim().toLowerCase();
    const shown = all.filter((a) => (current === 'All' || a.platform === current) &&
      (!term || [a.title, a.summary, (a.tags || []).join(' '), a.platform].join(' ').toLowerCase().includes(term)));
    count.textContent = `${shown.length} of ${all.length} article${all.length === 1 ? '' : 's'}`;
    list.innerHTML = shown.length ? shown.map(articleRow).join('')
      : emptyState(all.length ? 'No articles match that search.' : 'No articles yet.', all.length ? 'Try another word or platform.' : 'Add one from the admin panel: Articles → Add.');
  };
  f.addEventListener('click', (e) => {
    const b = e.target.closest('.filter'); if (!b) return;
    current = b.dataset.p;
    f.querySelectorAll('.filter').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  });
  q.addEventListener('input', draw);
  draw();
}

/* ---------------- GALLERY ---------------- */

function renderGallery(d) {
  const all = (d.gallery || []).slice();
  const albums = ['All', ...new Set(all.map((g) => g.album).filter(Boolean))];
  const f = $('album-filters'), grid = $('gallery-grid');
  let shown = all;
  f.innerHTML = albums.map((a, i) => `<button class="filter" data-a="${esc(a)}" aria-pressed="${i === 0}">${esc(a)}</button>`).join('');

  const draw = () => {
    grid.innerHTML = shown.length ? shown.map((g, i) => `
      <button class="photo" data-i="${i}" aria-label="Open photo: ${esc(g.caption || g.album || 'photo')}">
        <img src="${safeUrl(g.src)}" alt="${esc(g.caption || '')}" loading="lazy">
        <span class="photo-cap"><span>${esc(g.caption || '')}</span><span class="mono">${esc([g.location, fmtDate(g.date)].filter(Boolean).join(', '))}</span></span>
        ${sample(g)}
      </button>`).join('') : emptyState('No photos yet.', 'Add them from the admin panel: Gallery → Add.');
  };
  f.addEventListener('click', (e) => {
    const b = e.target.closest('.filter'); if (!b) return;
    f.querySelectorAll('.filter').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    shown = b.dataset.a === 'All' ? all : all.filter((g) => g.album === b.dataset.a);
    draw();
  });

  // Lightbox
  const box = $('lightbox'), img = $('lb-img'), cap = $('lb-cap'), meta = $('lb-meta');
  let idx = 0;
  const show = (i) => {
    idx = (i + shown.length) % shown.length;
    const g = shown[idx];
    img.src = safeUrl(g.src); img.alt = g.caption || '';
    cap.textContent = g.caption || '';
    meta.textContent = [g.album, g.location, fmtDate(g.date)].filter(Boolean).join(' / ') + `  (${idx + 1} of ${shown.length})`;
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('.photo'); if (!b) return; show(Number(b.dataset.i)); box.showModal(); });
  $('lb-prev').addEventListener('click', () => show(idx - 1));
  $('lb-next').addEventListener('click', () => show(idx + 1));
  $('lb-close').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
  let x0 = null;
  box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1)); x0 = null; });

  draw();
}

/* ---------------- ABOUT ---------------- */

function renderAbout(d) {
  const p = d.profile || {};
  const avatar = safeUrl(p.avatar);
  if (avatar) $('about-portrait').innerHTML = `<img src="${avatar}" alt="${esc(p.name)}">`;
  else attachViz($('about-viz'), 'fed', 'about');
  $('about-tagline').textContent = p.tagline || '';

  const bio = p.bio_long || p.about || '';
  $('bio').innerHTML = String(bio).split(/\n\s*\n/).filter(Boolean).map((para) => `<p>${esc(para)}</p>`).join('');
  $('facts').innerHTML = (p.facts || []).map((f) => `<div class="fact"><b>${esc(f.value)}</b><span>${esc(f.label)}</span></div>`).join('');

  $('experience-list').innerHTML = (d.experience || []).map((e) => {
    const current = !e.end || /present/i.test(e.end);
    const org = [e.team, e.location].filter(Boolean).map(esc).join(', ');
    return `<li>
      <div class="row-when">${esc(e.start)} to ${esc(e.end || 'Present')}${current ? '<br><span class="now-tag">■ Current</span>' : ''}</div>
      <div><h3 class="row-title">${esc(e.role)}</h3>
        <p class="row-org"><strong>${esc(e.company)}</strong>${org ? `, ${org}` : ''}</p>
        ${points(e.highlights, 'row-points')}</div></li>`;
  }).join('');

  const rows = (id, items, fn, empty) => { $(id).innerHTML = (items || []).map(fn).join('') || emptyState(empty || 'Nothing here yet.'); };

  rows('education-list', d.education, (e) => `<article>
      <div class="row-head"><h3 class="row-title">${esc(e.degree)}</h3><span class="row-when">${esc(e.start)} to ${esc(e.end)}</span></div>
      <p class="row-text">${esc(e.school)}</p>${e.details ? `<p class="row-text">${esc(e.details)}</p>` : ''}</article>`);

  rows('publication-list', d.publications, (x) => `<article>
      <div class="row-head"><h3 class="row-title">${extLink(x.title, x.link)}</h3>${status(x.status)}</div>
      <p class="row-text">${esc([x.venue, x.year].filter(Boolean).join(', '))}</p>${x.summary ? `<p class="row-text">${esc(x.summary)}</p>` : ''}</article>`);

  rows('award-list', (d.awards || []).slice().sort((a, b) => String(b.year || '').localeCompare(String(a.year || ''))), (a) => `<article>
      <div class="row-when">${esc(a.year)}</div>
      <div><h3 class="row-title">${extLink(a.title, a.link)}</h3><p class="row-org"><strong>${esc(a.issuer)}</strong></p>
      ${a.description ? `<p class="row-text">${esc(a.description)}</p>` : ''}${sample(a)}</div></article>`, 'Awards and recognition will appear here.');

  rows('cert-list', d.certifications, (c) => `<article>
      <div class="row-when">${esc(c.issuer)}${c.year ? ', ' + esc(c.year) : ''}</div>
      <div class="row-head"><h3 class="row-title">${extLink(c.name, c.link)}</h3>${status(c.status)}</div></article>`);

  $('skills-list').innerHTML = (d.skills || []).map((s) => `<div class="skill-cell"><dt>${esc(s.group)}</dt><dd>${tagList(s.items)}</dd></div>`).join('');

  $('interest-list').innerHTML = (p.interests || []).map((i, k) => `
    <article class="quest"><span class="quest-n mono">${String(k + 1).padStart(2, '0')}</span><h3>${esc(i.title)}</h3><p>${esc(i.note || '')}</p></article>`).join('')
    || emptyState('Interests will appear here.');
}

/* ---------------- chrome + boot ---------------- */

function setupChrome() {
  document.querySelectorAll('[data-year]').forEach((e) => { e.textContent = new Date().getFullYear(); });
  const links = $('nav-links'), btn = $('menu-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const open = !links.classList.contains('open');
      links.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', (e) => { if (e.target.closest('a')) { links.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
  }
  const dlg = $('project-dialog');
  if (dlg) {
    $('dlg-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }
  // decorative header visuals on inner pages
  document.querySelectorAll('canvas[data-viz]').forEach((c) => attachViz(c, c.dataset.viz, PAGE));
}

(async function boot() {
  setupChrome();
  const stack = $('stack'); if (stack) buildStack(stack);
  if (!REDUCED) requestAnimationFrame(vizLoop);

  const names = PAGE_DATA[PAGE] || ['profile'];
  const results = await Promise.all(names.map(loadJSON));
  const d = Object.fromEntries(names.map((n, i) => [n, results[i]]));
  if (!d.profile) {
    const msg = document.createElement('p');
    msg.className = 'load-error wrap';
    msg.textContent = 'Site data could not be loaded. If you opened this file from disk, run "python -m http.server" in the site folder and open http://localhost:8000.';
    document.querySelector('main').prepend(msg);
  }
  renderShared(d.profile);
  ({ home: renderHome, about: renderAbout, articles: renderArticles, gallery: renderGallery })[PAGE]?.(d);
})();
