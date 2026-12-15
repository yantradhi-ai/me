// Shared engine: helpers, data loading, the hero stack (SVG) and canvas visuals.
// Page rendering lives in site.js. Content lives in /data/*.json.

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIME = '46, 230, 197'; // accent (teal)
const CREAM = '226, 236, 246';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const safeUrl = (u) => {
  const s = String(u ?? '').trim();
  if (!s) return '';
  if (/^(https?:|mailto:)/i.test(s) || !/^[a-z][a-z0-9+.-]*:/i.test(s)) return esc(s);
  return '';
};
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Small seeded RNG so every card's visual is stable between reloads.
function rng(seed) {
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const gauss = (r) => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

async function loadJSON(name) {
  try {
    const res = await fetch(`data/${name}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } catch (e) {
    console.warn(`Could not load data/${name}.json`, e);
    return null;
  }
}

/* ======================= Hero: exploded AI stack (SVG) ======================= */

function buildStack(svg) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  svg.setAttribute('viewBox', '0 0 860 640');

  const CX = 310, W = 250, H = 120, T = 16;
  const YS = [132, 250, 368, 484];
  const LABELS = ['Agents', 'Generative models', 'Federated learning', 'HPC compute'];
  const iso = (cy, u, v) => [CX + (u - v) * W / 2, cy + (u + v) * H / 2];
  const pts = (arr) => arr.map((p) => p.join(',')).join(' ');
  const diamond = (cy) => pts([iso(cy, -1, -1), iso(cy, 1, -1), iso(cy, 1, 1), iso(cy, -1, 1)]);

  // Gradients and glow
  const defs = el('defs', {}, svg);
  const grad = (id, stops, x2 = 1, y2 = 1) => {
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2, y2 }, defs);
    stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
  };
  grad('gGlass', [[0, 'rgba(255,255,255,.34)'], [1, 'rgba(255,255,255,.07)']]);
  grad('gDark', [[0, '#2E3A52'], [1, '#111A2A']]);
  grad('gLime', [[0, 'rgba(46,230,197,.62)'], [1, 'rgba(30,120,255,.32)']]);
  grad('gMetal', [[0, '#44526C'], [0.5, '#232E44'], [1, '#141D2E']]);
  const glow = el('filter', { id: 'fGlow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  el('feGaussianBlur', { stdDeviation: 5, result: 'b' }, glow);
  const merge = el('feMerge', {}, glow);
  el('feMergeNode', { in: 'b' }, merge); el('feMergeNode', { in: 'SourceGraphic' }, merge);
  const halo = el('radialGradient', { id: 'gHalo' }, defs);
  el('stop', { offset: 0, 'stop-color': 'rgba(46,210,220,.42)' }, halo);
  el('stop', { offset: 1, 'stop-color': 'rgba(46,210,220,0)' }, halo);

  // Background halo behind the glowing layer
  el('ellipse', { cx: CX, cy: YS[2] + 20, rx: 360, ry: 220, fill: 'url(#gHalo)' }, svg);

  const STYLE = [
    { top: 'url(#gGlass)', left: 'rgba(255,255,255,.16)', right: 'rgba(255,255,255,.24)', edge: 'rgba(255,255,255,.55)' },
    { top: 'url(#gDark)', left: '#0F1626', right: '#1A2438', edge: 'rgba(255,255,255,.18)' },
    { top: 'url(#gLime)', left: 'rgba(28,150,170,.62)', right: 'rgba(46,230,197,.78)', edge: 'rgba(170,255,235,.9)' },
    { top: 'url(#gMetal)', left: '#0E1524', right: '#192336', edge: 'rgba(255,255,255,.22)' },
  ];

  const anim = { waves: [], cells: [], packets: [], chips: [], dots: [] };
  const layerGroups = [];

  function plate(i) {
    const cy = YS[i], s = STYLE[i];
    const g = el('g', { class: 'bob', style: `animation-delay:${-i * 1.3}s` }, svg);
    if (i === 2) g.setAttribute('filter', 'url(#fGlow)');
    // sides
    el('polygon', { points: pts([iso(cy, -1, 1), iso(cy, 1, 1), [iso(cy, 1, 1)[0], iso(cy, 1, 1)[1] + T], [iso(cy, -1, 1)[0], iso(cy, -1, 1)[1] + T]]), fill: s.left }, g);
    el('polygon', { points: pts([iso(cy, 1, 1), iso(cy, 1, -1), [iso(cy, 1, -1)[0], iso(cy, 1, -1)[1] + T], [iso(cy, 1, 1)[0], iso(cy, 1, 1)[1] + T]]), fill: s.right }, g);
    // top
    el('polygon', { points: diamond(cy), fill: s.top, stroke: s.edge, 'stroke-width': 1.2 }, g);
    const clipId = `clip${i}`;
    el('polygon', { points: diamond(cy) }, el('clipPath', { id: clipId }, defs));
    const content = el('g', { 'clip-path': `url(#${clipId})` }, g);
    layerGroups[i] = { g, content, cy };
    return layerGroups[i];
  }

  // Layer 4: HPC compute — a grid of cores lit by scheduled jobs
  function hpc({ content, cy }) {
    const n = 11, m = 0.025;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const u0 = -1 + (2 * a) / n + m, u1 = -1 + (2 * (a + 1)) / n - m;
      const v0 = -1 + (2 * b) / n + m, v1 = -1 + (2 * (b + 1)) / n - m;
      const c = el('polygon', { points: pts([iso(cy, u0, v0), iso(cy, u1, v0), iso(cy, u1, v1), iso(cy, u0, v1)]), fill: `rgba(${LIME},0)`, stroke: 'rgba(255,255,255,.07)', 'stroke-width': .6 }, content);
      anim.cells.push({ el: c, a, b, v: 0 });
    }
    // screws
    [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]].forEach(([u, v]) => {
      const [x, y] = iso(cy, u, v); el('ellipse', { cx: x, cy: y, rx: 3.5, ry: 2, fill: '#060A13' }, layerGroups[3].g);
    });
  }

  // Layer 3: federated learning — clients send updates to an aggregator
  function federated({ content, cy }) {
    const center = iso(cy, 0, 0);
    const N = 7;
    for (let k = 0; k < N; k++) {
      const ang = (k / N) * Math.PI * 2 + 0.3;
      const u = Math.cos(ang) * 0.78, v = Math.sin(ang) * 0.78;
      const p = iso(cy, u, v);
      const mid = iso(cy, u * 0.35 + Math.sin(ang) * 0.18, v * 0.35 - Math.cos(ang) * 0.18);
      const d = `M${p[0]},${p[1]} Q${mid[0]},${mid[1]} ${center[0]},${center[1]}`;
      el('path', { d, fill: 'none', stroke: 'rgba(200,255,240,.55)', 'stroke-width': 1.4 }, content);
      const vein = el('path', { d, fill: 'none', stroke: 'rgba(230,255,250,.95)', 'stroke-width': 1.6, class: 'vein', style: `animation-delay:${-k * 0.23}s` }, content);
      // branches like roots
      for (let br = 0; br < 2; br++) {
        const q = iso(cy, u * (1.05 + br * 0.08) + (br ? 0.12 : -0.12), v * (1.05 + br * 0.08) + (br ? -0.12 : 0.12));
        el('path', { d: `M${p[0]},${p[1]} L${q[0]},${q[1]}`, stroke: 'rgba(200,255,240,.45)', 'stroke-width': 1 }, content);
      }
      el('circle', { cx: p[0], cy: p[1], r: 4.5, fill: '#D9FFF6' }, content);
      const pk = el('circle', { r: 3.2, fill: '#FFFFFF' }, content);
      anim.packets.push({ path: vein, el: pk, off: k / N });
    }
    // aggregator (hexagon)
    const hex = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; hex.push([center[0] + Math.cos(a) * 14, center[1] + Math.sin(a) * 8]); }
    el('polygon', { points: pts(hex), fill: '#ECFFFA', stroke: '#FFFFFF', 'stroke-width': 1 }, content);
  }

  // Layer 2: generative models — chips on a board
  function models({ content, cy }) {
    const chips = [[-0.45, -0.35, 0.42, 0.3], [0.2, -0.55, 0.32, 0.36], [0.35, 0.15, 0.4, 0.28], [-0.35, 0.3, 0.3, 0.32], [-0.05, -0.05, 0.22, 0.22]];
    chips.forEach(([u, v, su, sv], idx) => {
      const hh = 7;
      const a = iso(cy, u, v), b = iso(cy, u + su, v), c = iso(cy, u + su, v + sv), d = iso(cy, u, v + sv);
      const up = (p) => [p[0], p[1] - hh];
      el('polygon', { points: pts([d, c, up(c), up(d)]), fill: '#0C1322' }, content);
      el('polygon', { points: pts([c, b, up(b), up(c)]), fill: '#172033' }, content);
      const top = el('polygon', { points: pts([up(a), up(b), up(c), up(d)]), fill: idx === 4 ? `rgba(${LIME},.9)` : '#36445E', stroke: 'rgba(255,255,255,.2)', 'stroke-width': .6 }, content);
      if (idx === 4) anim.chips.push(top);
      // traces
      const t0 = iso(cy, u + su / 2, v + sv), t1 = iso(cy, u + su / 2, Math.min(1, v + sv + 0.25));
      el('path', { d: `M${t0[0]},${t0[1]} L${t1[0]},${t1[1]}`, stroke: `rgba(${LIME},.35)`, 'stroke-width': 1 }, content);
    });
  }

  // Layer 1: agents — flowing orchestration lines on glass
  function agents({ content, cy }) {
    for (let k = 0; k < 9; k++) {
      const p = el('path', { fill: 'none', stroke: `rgba(255,255,255,${0.16 + (k % 3) * 0.08})`, 'stroke-width': 1.1 }, content);
      anim.waves.push({ el: p, k, cy });
    }
  }

  function connectors(lower, upper) {
    [[0.82, -0.82], [-0.82, 0.82], [0.82, 0.82], [0.2, -0.95]].forEach(([u, v], idx) => {
      const [x, y1] = iso(YS[lower], u, v); const y0 = iso(YS[upper], u, v)[1];
      el('line', { x1: x, y1, x2: x, y2: y0, stroke: `rgba(${LIME},.55)`, 'stroke-width': 1.2 }, svg);
      el('circle', { cx: x, cy: y1, r: 2.5, fill: `rgb(${LIME})` }, svg);
      const dot = el('circle', { cx: x, cy: y1, r: 2.2, fill: '#CFFFF3' }, svg);
      anim.dots.push({ el: dot, x, y0, y1, off: (idx * 0.27 + lower * 0.13) % 1 });
    });
  }

  // Draw bottom-up so upper plates occlude lower ones.
  hpc(plate(3)); connectors(3, 2);
  federated(plate(2)); connectors(2, 1);
  models(plate(1)); connectors(1, 0);
  agents(plate(0));

  // Callout labels
  LABELS.forEach((text, i) => {
    const [x, y] = iso(YS[i], 1, -1);
    el('line', { x1: x + 14, y1: y, x2: 628, y2: y, stroke: 'rgba(242,238,227,.75)', 'stroke-width': 1.2 }, svg);
    const t = el('text', { x: 640, y: y + 6, class: 'label' }, svg);
    t.textContent = text;
  });

  // Animation
  let lastJob = 0, running = true, raf = 0;
  const lit = (cell) => `rgba(${LIME},${(cell.v * 0.85).toFixed(3)})`;
  function frame(now) {
    const t = now / 1000;
    anim.waves.forEach(({ el: p, k, cy }) => {
      let d = '';
      for (let s = 0; s <= 36; s++) {
        const u = -1.1 + (2.2 * s) / 36;
        const v = -1 + k * 0.25 + 0.12 * Math.sin(u * 3.2 + t * 0.9 + k * 0.7) + 0.05 * Math.sin(u * 7 - t * 1.3);
        const [x, y] = iso(cy, u, v);
        d += (s ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
      }
      p.setAttribute('d', d);
    });
    if (now - lastJob > 420) {
      lastJob = now;
      const a0 = Math.floor(Math.random() * 9), b0 = Math.floor(Math.random() * 9), wa = 1 + Math.floor(Math.random() * 3), wb = 1 + Math.floor(Math.random() * 3);
      anim.cells.forEach((c) => { if (c.a >= a0 && c.a < a0 + wa && c.b >= b0 && c.b < b0 + wb) c.v = 1; });
    }
    anim.cells.forEach((c) => { if (c.v > 0.01) { c.v *= 0.975; c.el.setAttribute('fill', lit(c)); } });
    anim.packets.forEach((pk) => {
      const L = pk.path.getTotalLength();
      const q = ((t * 0.32 + pk.off) % 1);
      const pt = pk.path.getPointAtLength(q * L);
      pk.el.setAttribute('cx', pt.x); pk.el.setAttribute('cy', pt.y);
      pk.el.setAttribute('opacity', Math.sin(q * Math.PI).toFixed(2));
    });
    anim.chips.forEach((c) => c.setAttribute('fill', `rgba(${LIME},${(0.55 + 0.45 * Math.sin(t * 2.4)).toFixed(2)})`));
    anim.dots.forEach((d) => {
      const q = (t * 0.45 + d.off) % 1;
      d.el.setAttribute('cy', (d.y1 + (d.y0 - d.y1) * q).toFixed(1));
      d.el.setAttribute('opacity', Math.sin(q * Math.PI).toFixed(2));
    });
    if (running) raf = requestAnimationFrame(frame);
  }

  if (REDUCED) {
    anim.cells.forEach((c, i) => { if (i % 7 === 0 || i % 11 === 3) { c.v = 0.8; c.el.setAttribute('fill', lit(c)); } });
    running = false; frame(2500); return;
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
    if (!e.isIntersecting) { running = false; cancelAnimationFrame(raf); }
  }).observe(svg);
  raf = requestAnimationFrame(frame);
}

/* ======================= Card visuals (canvas) ======================= */

const VIZ_BY_CATEGORY = {
  'RAG': 'cloud', 'Agents': 'flow', 'LLM Evaluation': 'flow', 'Document AI': 'doc',
  'Research': 'fed', 'HPC': 'grid', 'LLMs': 'tokens', 'Classical ML': 'scatter', 'Cloud': 'grid',
};

const VIZ = {
  // Embedding space: a drifting band of vectors with glowing retrieval clusters
  cloud(ctx, w, h, t, r) {
    if (!r.pts) {
      r.pts = Array.from({ length: 1100 }, () => ({ x: r(), n: gauss(r), s: r() }));
      r.cl = [0.22, 0.55, 0.78].map((x, i) => ({ x, dy: [0.12, -0.18, 0.2][i], pts: Array.from({ length: 90 }, () => [gauss(r), gauss(r)]) }));
    }
    const band = (x) => h * 0.55 + Math.sin(x * Math.PI * 2.2 + t * 0.25) * h * 0.17;
    r.pts.forEach((p) => {
      const x = p.x * w, y = band(p.x) + p.n * h * 0.11;
      ctx.fillStyle = `rgba(${CREAM},${0.25 + p.s * 0.5})`;
      ctx.fillRect(x, y, 1.4, 1.4);
    });
    r.cl.forEach((c, i) => {
      const cx = c.x * w, cy = band(c.x) + c.dy * h, pulse = 0.6 + 0.4 * Math.sin(t * 2 + i * 2);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
      g.addColorStop(0, `rgba(${LIME},${0.35 * pulse})`); g.addColorStop(1, `rgba(${LIME},0)`);
      ctx.fillStyle = g; ctx.fillRect(cx - 30, cy - 30, 60, 60);
      ctx.fillStyle = `rgba(${LIME},.95)`;
      c.pts.forEach(([a, b]) => ctx.fillRect(cx + a * 9 * pulse, cy + b * 7 * pulse, 1.6, 1.6));
    });
  },

  // Pipeline / agent graph with a signal travelling through it
  flow(ctx, w, h, t) {
    const n = (x, y) => [x * w, y * h];
    const root = n(0.1, 0.55), hub = n(0.33, 0.55);
    const mids = [n(0.57, 0.3), n(0.57, 0.55), n(0.57, 0.8)];
    const leaves = [[0, n(0.85, 0.18)], [0, n(0.85, 0.4)], [1, n(0.85, 0.55)], [2, n(0.85, 0.7)], [2, n(0.85, 0.92)]];
    const edges = [[root, hub], ...mids.map((m) => [hub, m]), ...leaves.map(([i, l]) => [mids[i], l])];
    const curve = (a, b) => { const mx = (a[0] + b[0]) / 2; return [a, [mx, a[1]], [mx, b[1]], b]; };
    const at = (c, s) => {
      const [p0, p1, p2, p3] = c, k = 1 - s;
      return [k * k * k * p0[0] + 3 * k * k * s * p1[0] + 3 * k * s * s * p2[0] + s * s * s * p3[0],
              k * k * k * p0[1] + 3 * k * k * s * p1[1] + 3 * k * s * s * p2[1] + s * s * s * p3[1]];
    };
    ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(${LIME},.75)`;
    edges.forEach(([a, b]) => { const c = curve(a, b); ctx.beginPath(); ctx.moveTo(...c[0]); ctx.bezierCurveTo(...c[1], ...c[2], ...c[3]); ctx.stroke(); });
    // travelling signals
    const phase = (t * 0.45) % 1;
    const stage = phase < 0.33 ? 0 : phase < 0.66 ? 1 : 2, s = (phase % 0.33) / 0.33;
    const active = stage === 0 ? [edges[0]] : stage === 1 ? edges.slice(1, 4) : edges.slice(4);
    active.forEach(([a, b]) => {
      const p = at(curve(a, b), s);
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 12);
      g.addColorStop(0, `rgba(${LIME},.9)`); g.addColorStop(1, `rgba(${LIME},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], 12, 0, 7); ctx.fill();
    });
    const box = ([x, y]) => { ctx.fillStyle = '#0E1626'; ctx.strokeStyle = `rgb(${LIME})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(x - 11, y - 11, 22, 22, 4); ctx.fill(); ctx.stroke(); };
    const dot = ([x, y], fill) => { ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fillStyle = fill ? `rgb(${LIME})` : '#0E1626'; ctx.fill(); ctx.strokeStyle = `rgb(${LIME})`; ctx.stroke(); };
    dot(root, true); box(hub); mids.forEach(box); leaves.forEach(([, l]) => dot(l, false));
  },

  // Federated rounds: updates flow in, the global model flows out
  fed(ctx, w, h, t) {
    const cx = w * 0.5, cy = h * 0.52, rx = Math.min(w * 0.36, 210), ry = h * 0.36, N = 8;
    const ph = (t * 0.22) % 1;
    ctx.strokeStyle = 'rgba(242,238,227,.18)'; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (let k = 0; k < N; k++) {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / N, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      ctx.strokeStyle = 'rgba(242,238,227,.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(cx, cy); ctx.stroke();
      const q = ph < 0.5 ? ph * 2 : 2 - ph * 2;           // in, then out
      const px = x + (cx - x) * q, py = y + (cy - y) * q;
      ctx.fillStyle = ph < 0.5 ? `rgba(${CREAM},.95)` : `rgba(${LIME},.95)`;
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = '#0E1626'; ctx.fill();
      ctx.strokeStyle = ph > 0.9 || ph < 0.05 ? `rgb(${LIME})` : `rgba(${CREAM},.8)`; ctx.lineWidth = 1.5; ctx.stroke();
    }
    const pulse = ph > 0.45 && ph < 0.6 ? Math.sin(((ph - 0.45) / 0.15) * Math.PI) : 0;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40 + pulse * 30);
    g.addColorStop(0, `rgba(${LIME},${0.35 + pulse * 0.4})`); g.addColorStop(1, `rgba(${LIME},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, 7); ctx.fill();
    ctx.beginPath();
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; ctx[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); }
    ctx.closePath(); ctx.fillStyle = `rgb(${LIME})`; ctx.fill();
  },

  // Cluster cores allocated by a scheduler
  grid(ctx, w, h, t, r) {
    const s = 14, cols = Math.floor((w - 20) / s), rows = Math.floor((h - 10) / s);
    if (!r.cells || r.cols !== cols || r.rows !== rows) { r.cells = new Float32Array(cols * rows); r.cols = cols; r.rows = rows; r.last = 0; }
    if (t - r.last > 0.35) {
      r.last = t;
      const bw = 2 + Math.floor(r() * 6), bh = 1 + Math.floor(r() * 4), x0 = Math.floor(r() * (cols - bw)), y0 = Math.floor(r() * (rows - bh));
      for (let i = x0; i < x0 + bw; i++) for (let j = y0; j < y0 + bh; j++) r.cells[i * rows + j] = 1;
    }
    const ox = (w - cols * s) / 2, oy = (h - rows * s) / 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const v = r.cells[i * rows + j];
      ctx.fillStyle = v > 0.03 ? `rgba(${LIME},${0.15 + v * 0.8})` : 'rgba(242,238,227,.08)';
      ctx.fillRect(ox + i * s + 2, oy + j * s + 2, s - 4, s - 4);
      r.cells[i * rows + j] = v * 0.985;
    }
  },

  // Document scanned into structured fields
  doc(ctx, w, h, t, r) {
    if (!r.lines) r.lines = Array.from({ length: 11 }, () => 0.35 + r() * 0.6);
    const pw = Math.min(w * 0.34, 170), ph = h * 0.82, px = w * 0.12, py = (h - ph) / 2;
    ctx.strokeStyle = 'rgba(242,238,227,.55)'; ctx.lineWidth = 1.2; ctx.strokeRect(px, py, pw, ph);
    const scan = ((t * 0.28) % 1);
    r.lines.forEach((len, i) => {
      const y = py + 18 + i * (ph - 30) / r.lines.length;
      const hit = scan * ph + py > y;
      ctx.fillStyle = hit && [1, 3, 6, 9].includes(i) ? `rgba(${LIME},.9)` : 'rgba(242,238,227,.22)';
      ctx.fillRect(px + 12, y, (pw - 24) * len, 4);
    });
    const sy = py + scan * ph;
    const g = ctx.createLinearGradient(0, sy - 18, 0, sy);
    g.addColorStop(0, `rgba(${LIME},0)`); g.addColorStop(1, `rgba(${LIME},.4)`);
    ctx.fillStyle = g; ctx.fillRect(px, sy - 18, pw, 18);
    ctx.fillStyle = `rgb(${LIME})`; ctx.fillRect(px - 4, sy, pw + 8, 1.5);
    // extracted JSON fields
    const fx = px + pw + w * 0.12, fw = Math.min(w - fx - w * 0.08, 200);
    [1, 3, 6, 9].forEach((li, k) => {
      const y = py + 18 + li * (ph - 30) / r.lines.length;
      const on = scan * ph + py > y;
      const fy = py + 14 + k * (ph / 4.4);
      ctx.strokeStyle = on ? `rgba(${LIME},.65)` : 'rgba(242,238,227,.12)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px + pw, y + 2); ctx.bezierCurveTo(px + pw + 40, y + 2, fx - 40, fy + 12, fx, fy + 12); ctx.stroke();
      ctx.strokeStyle = on ? `rgb(${LIME})` : 'rgba(242,238,227,.25)';
      ctx.strokeRect(fx, fy, fw, 24);
      ctx.fillStyle = on ? `rgba(${LIME},.85)` : 'rgba(242,238,227,.15)';
      ctx.fillRect(fx + 8, fy + 10, fw * 0.3, 4);
      ctx.fillStyle = on ? `rgba(${CREAM},.75)` : 'rgba(242,238,227,.1)';
      ctx.fillRect(fx + 14 + fw * 0.3, fy + 10, fw * 0.45, 4);
    });
  },

  // Attention heat map shimmering across tokens
  tokens(ctx, w, h, t) {
    const cols = 22, rows = 9, s = Math.min((w - 40) / cols, (h - 20) / rows), ox = (w - cols * s) / 2, oy = (h - rows * s) / 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const v = 0.5 + 0.5 * Math.sin(i * 0.55 - t * 1.6 + j * 0.9) * Math.cos(j * 0.7 + t * 0.6 - i * 0.12);
      const hot = v > 0.82;
      ctx.fillStyle = hot ? `rgba(${LIME},${0.4 + v * 0.6})` : `rgba(${CREAM},${0.05 + v * 0.22})`;
      ctx.fillRect(ox + i * s + 1.5, oy + j * s + 1.5, s - 3, s - 3);
    }
  },

  // Two classes and a learned decision boundary
  scatter(ctx, w, h, t, r) {
    if (!r.p) r.p = Array.from({ length: 220 }, () => { const c = r() > 0.5; return { c, x: (c ? 0.62 : 0.36) + gauss(r) * 0.12, y: (c ? 0.38 : 0.62) + gauss(r) * 0.16 }; });
    r.p.forEach((p) => { ctx.fillStyle = p.c ? `rgba(${LIME},.9)` : `rgba(${CREAM},.55)`; ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 2.2, 0, 7); ctx.fill(); });
    ctx.strokeStyle = `rgb(${LIME})`; ctx.lineWidth = 1.6; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 20;
    ctx.beginPath();
    for (let s = 0; s <= 40; s++) { const x = 0.1 + s * 0.02, y = 0.12 + x * 0.85 + 0.06 * Math.sin(x * 9 + t * 0.6); ctx[s ? 'lineTo' : 'moveTo'](x * w, y * h); }
    ctx.stroke(); ctx.setLineDash([]);
  },
};

const vizList = [];
function attachViz(canvas, kind, seed) {
  const ctx = canvas.getContext('2d');
  const item = { canvas, ctx, kind: VIZ[kind] ? kind : 'cloud', r: rng(seed), w: 0, h: 0, visible: false };
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    item.w = canvas.clientWidth; item.h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(item.w * dpr)); canvas.height = Math.max(1, Math.round(item.h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawViz(item, REDUCED ? 3 : performance.now() / 1000);
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { item.visible = e.isIntersecting; }).observe(canvas);
  vizList.push(item);
  return item;
}
function drawViz(item, t) {
  if (!item.w) return;
  item.ctx.clearRect(0, 0, item.w, item.h);
  VIZ[item.kind](item.ctx, item.w, item.h, t, item.r);
}
function vizLoop(now) {
  const t = now / 1000;
  for (let i = vizList.length - 1; i >= 0; i--) {
    const v = vizList[i];
    if (!v.canvas.isConnected) { vizList.splice(i, 1); continue; }
    if (v.visible) drawViz(v, t);
  }
  requestAnimationFrame(vizLoop);
}

