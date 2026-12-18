/* Delivery map previews, versions 1-4 (2D). Preview only: not loaded by the home page. */
import { HOME, PORTS, HUBS, ROTTERDAM, DEST, US_PORTS, zoneOf, label, loadEurope, loadLandDots, fitMercator, pathOf, bowed, animate, esc, ease, clamp, infoPanel } from './delivery-common.js';

const BOX = { w: -11, e: 31, s: 35.5, n: 60.5 };
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const TAU = Math.PI * 2;
const rad = (d) => d * Math.PI / 180;

/* Sizes a canvas to its box at device resolution and calls onSize(w, h) whenever that changes. */
function fitCanvas(canvas, onSize) {
  const apply = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(canvas); apply();
}

/* =====================================================================
   1 · Globe: the ocean leg, United States to the European ports
   ===================================================================== */
async function globe(root) {
  root.innerHTML = '<div class="dv-stage dv-stage--night"><canvas class="dv-canvas" aria-hidden="true"></canvas>' +
    '<div class="dv-overlay dv-overlay--left">' + infoPanel({ dark: true }) + '</div>' +
    '<p class="dv-hint">Drag the globe to turn it</p></div>';
  const canvas = $('canvas', root), c = canvas.getContext('2d');
  const [dots, europe] = await Promise.all([loadLandDots(), loadEurope()]);

  /* colour each land dot by delivery zone, using the country outlines in lon/lat space */
  const zonePath = { home: new Path2D(), eu: new Path2D() };
  europe.forEach((ct) => { const z = zoneOf(ct.name); if (z === 'other') return; ct.polys.forEach((ring) => { ring.forEach((p, i) => zonePath[z][i ? 'lineTo' : 'moveTo'](p[0], p[1])); zonePath[z].closePath(); }); });
  const pts = [];
  for (let i = 0; i < dots.length; i += 2) {
    const lon = dots[i] / 10, lat = dots[i + 1] / 10;
    let z = 0;
    if (lon > -12 && lon < 35 && lat > 34 && lat < 71) z = c.isPointInPath(zonePath.home, lon, lat) ? 2 : c.isPointInPath(zonePath.eu, lon, lat) ? 1 : 0;
    pts.push({ lon: rad(lon), lat: rad(lat), z });
  }
  const vec = (lat, lon) => { const a = rad(lat), b = rad(lon); return [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; };
  const arcs = [];
  US_PORTS.forEach((u, i) => { const e = PORTS[i % PORTS.length]; arcs.push({ a: vec(u[1], u[2]), b: vec(e[1], e[2]), off: i * 0.27 }); });
  arcs.push({ a: vec(US_PORTS[0][1], US_PORTS[0][2]), b: vec(PORTS[2][1], PORTS[2][2]), off: 0.6 }, { a: vec(US_PORTS[1][1], US_PORTS[1][2]), b: vec(PORTS[0][1], PORTS[0][2]), off: 0.85 });
  const slerp = (a, b, s) => {
    const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1), om = Math.acos(d), so = Math.sin(om) || 1e-6;
    const k1 = Math.sin((1 - s) * om) / so, k2 = Math.sin(s * om) / so, lift = 1 + 0.22 * Math.sin(Math.PI * s);
    return [(a[0] * k1 + b[0] * k2) * lift, (a[1] * k1 + b[1] * k2) * lift, (a[2] * k1 + b[2] * k2) * lift];
  };

  let W = 0, H = 0, R = 0, cx = 0, cy = 0, off = 0, drag = null, loop = null;
  const kick = () => { if (loop) loop.kick(); };
  const resize = () => fitCanvas(canvas, (w, h) => { W = w; H = h; const narrow = w < 900; R = Math.min(h * 0.46, w * (narrow ? 0.42 : 0.3)); cx = narrow ? w / 2 : w * 0.64; cy = narrow ? h - R - 40 : h / 2 + 10; kick(); });
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, off }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-dragging'); });
  canvas.addEventListener('pointermove', (e) => { if (drag) { off = drag.off - (e.clientX - drag.x) / R * 57.3; kick(); } });
  const up = () => { drag = null; canvas.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  const tilt = rad(34), st = Math.sin(tilt), ct = Math.cos(tilt);
  loop = animate(canvas, (t) => {
    const lon0 = rad(-38 + 44 * Math.sin(t * 0.16) + off), s0 = Math.sin(lon0), c0 = Math.cos(lon0);
    /* rotate a unit-sphere vector into view space: x right, y up, z towards the viewer */
    const view = (v) => { const x = v[0] * -s0 + v[2] * c0, zz = v[0] * c0 + v[2] * s0; return [x, v[1] * ct - zz * st, v[1] * st + zz * ct]; };
    c.clearRect(0, 0, W, H);
    const halo = c.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.35);
    halo.addColorStop(0, 'rgba(36,154,243,.28)'); halo.addColorStop(1, 'rgba(36,154,243,0)');
    c.fillStyle = halo; c.beginPath(); c.arc(cx, cy, R * 1.35, 0, TAU); c.fill();
    const body = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, '#1B2C42'); body.addColorStop(1, '#0C141F');
    c.fillStyle = body; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(111,192,250,.35)'; c.lineWidth = 1; c.stroke();

    const COL = ['126,197,249', '86,170,255', '61,220,151'];
    for (const p of pts) {
      const cl = Math.cos(p.lat), v = view([cl * Math.cos(p.lon), Math.sin(p.lat), cl * Math.sin(p.lon)]);
      if (v[2] <= 0.02) continue;
      const a = (p.z ? 0.55 : 0.28) + 0.45 * v[2];
      c.fillStyle = 'rgba(' + COL[p.z] + ',' + Math.min(1, a).toFixed(2) + ')';
      const r = (p.z === 2 ? 1.5 : 1.05) * (0.6 + 0.5 * v[2]) * (R / 300);
      c.beginPath(); c.arc(cx + v[0] * R, cy - v[1] * R, Math.max(0.7, r), 0, TAU); c.fill();
    }
    /* routes: a faint full arc, plus a bright head with a tail travelling along it */
    for (const ar of arcs) {
      const head = (t * 0.16 + ar.off) % 1;
      c.lineCap = 'round';
      for (let i = 0; i < 60; i++) {
        const s1 = i / 60, s2 = (i + 1) / 60, p1 = view(slerp(ar.a, ar.b, s1)), p2 = view(slerp(ar.a, ar.b, s2));
        if (p1[2] < -0.05 && Math.hypot(p1[0], p1[1]) < 1) continue;
        const tail = head - s2, lit = tail > 0 && tail < 0.22 ? 1 - tail / 0.22 : 0;
        c.strokeStyle = lit ? 'rgba(140,210,255,' + (0.25 + 0.75 * lit).toFixed(2) + ')' : 'rgba(111,192,250,.16)';
        c.lineWidth = lit ? 1.2 + 1.6 * lit : 1;
        c.beginPath(); c.moveTo(cx + p1[0] * R, cy - p1[1] * R); c.lineTo(cx + p2[0] * R, cy - p2[1] * R); c.stroke();
      }
      const hp = view(slerp(ar.a, ar.b, head));
      if (hp[2] > -0.05 || Math.hypot(hp[0], hp[1]) >= 1) {
        const g = c.createRadialGradient(cx + hp[0] * R, cy - hp[1] * R, 0, cx + hp[0] * R, cy - hp[1] * R, 12);
        g.addColorStop(0, 'rgba(190,230,255,.95)'); g.addColorStop(1, 'rgba(111,192,250,0)');
        c.fillStyle = g; c.beginPath(); c.arc(cx + hp[0] * R, cy - hp[1] * R, 12, 0, TAU); c.fill();
      }
    }
    /* port markers and labels */
    c.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif'; c.textBaseline = 'middle';
    const mark = (p, color, side, dy) => {
      const v = view(vec(p[1], p[2])); if (v[2] <= 0.12) return;
      const x = cx + v[0] * R, y = cy - v[1] * R, pulse = (t * 0.7 + Math.abs(p[2]) * 0.01) % 1;
      c.strokeStyle = 'rgba(' + color + ',' + (0.7 * (1 - pulse)).toFixed(2) + ')'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(x, y, 4 + pulse * 12, 0, TAU); c.stroke();
      c.fillStyle = 'rgb(' + color + ')'; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill();
      const text = p[0], tw = c.measureText(text).width, bx = side > 0 ? x + 10 : x - 10 - tw - 14;
      c.globalAlpha = clamp((v[2] - 0.12) * 4, 0, 1);
      const ly = y + (dy || 0);
      c.fillStyle = 'rgba(12,20,31,.82)'; c.beginPath(); c.roundRect(bx, ly - 11, tw + 14, 22, 11); c.fill();
      c.fillStyle = '#EAF4FE'; c.fillText(text, bx + 7, ly + 0.5);
      c.globalAlpha = 1;
    };
    US_PORTS.forEach((p, i) => mark(p, '240,160,90', i % 2 ? 1 : -1, [-10, 12, 12, 0][i]));
    PORTS.forEach((p, i) => mark(p, '111,192,250', i % 2 ? 1 : -1, [10, 14, -14, -10][i]));
  });
  resize();
}

/* =====================================================================
   Europe as SVG, shared by versions 2 and 3
   ===================================================================== */
const VW = 1000, VH = 640;
function europeSvg(europe, proj) {
  return europe.map((ct) => '<path class="ct ct--' + zoneOf(ct.name) + '" data-name="' + esc(ct.name) + '" d="' + pathOf(ct, proj) + '"/>').join('');
}
const pin = (p, proj, cls, side) => {
  const q = proj(p[2], p[1]);
  return '<g class="pin ' + cls + '" data-place="' + esc(p[0]) + '" transform="translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')"><circle class="pin__ring" r="6"/><circle class="pin__dot" r="4.5"/>' +
    '<text x="' + (side < 0 ? -11 : 11) + '" y="4" text-anchor="' + (side < 0 ? 'end' : 'start') + '">' + esc(p[0]) + '</text></g>';
};

/* 2 · Zones map: which countries get home delivery, with live truck routes from Rotterdam */
async function zones(root) {
  const europe = await loadEurope();
  const proj = fitMercator(VW, VH, BOX, 0);
  const rot = proj(ROTTERDAM[2], ROTTERDAM[1]);
  const routes = HOME.map((n, i) => ({ name: n, curve: bowed(rot, proj(DEST[n][2], DEST[n][1]), i % 2 ? 0.16 : -0.14) }));
  root.innerHTML = '<div class="dv-split">' + infoPanel() + '<div class="dv-stage dv-stage--day">' +
    '<svg class="dv-svg dv-svg--day" viewBox="0 0 ' + VW + ' ' + VH + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of Europe: home delivery countries and pickup locations">' +
    '<g>' + europeSvg(europe, proj) + '</g>' +
    '<g class="routes">' + routes.map((r) => '<path class="route" data-name="' + esc(r.name) + '" d="' + r.curve.d + '"/>').join('') + '</g>' +
    '<g class="trucks">' + routes.map((r) => '<g class="truck" data-name="' + esc(r.name) + '"><circle r="7"/><path d="M-4-2.5h5v5h-5zM1-1h2l1.5 1.8V2.5H1z"/></g>').join('') + '</g>' +
    '<g>' + PORTS.map((p, i) => pin(p, proj, 'pin--port', i === 0 ? -1 : i === 1 ? 1 : i === 2 ? -1 : 1)).join('') + HUBS.map((p, i) => pin(p, proj, 'pin--hub', i ? 1 : -1)).join('') + '</g>' +
    '</svg><div class="dv-tip" hidden></div>' +
    '<ul class="dv-legend"><li><i class="k k--home"></i>Home delivery</li><li><i class="k k--eu"></i>Pickup at a port or hub</li><li><i class="k k--port"></i>Port</li><li><i class="k k--hub"></i>Hub (extra charge)</li></ul></div></div>';
  const svg = $('svg', root), tip = $('.dv-tip', root), stage = $('.dv-stage', root);
  const trucks = $$('.truck', root);
  let focus = null;
  const setFocus = (name) => {
    focus = name;
    root.classList.toggle('has-focus', !!name);
    $$('[data-name]', svg).forEach((el) => el.classList.toggle('is-hot', el.getAttribute('data-name') === name));
    $$('[data-country]', root).forEach((b) => b.classList.toggle('is-hot', b.getAttribute('data-country') === name));
  };
  const setPlace = (place) => {
    $$('.pin', svg).forEach((el) => el.classList.toggle('is-hot', el.getAttribute('data-place') === place));
    $$('[data-place]', root).forEach((b) => { if (b.tagName === 'BUTTON') b.classList.toggle('is-hot', b.getAttribute('data-place') === place); });
  };
  const TEXT = { home: 'Home delivery to your door', eu: 'Pickup at a port or hub', other: 'Not served yet' };
  svg.addEventListener('pointermove', (e) => {
    const ct = e.target.closest('.ct'), pn = e.target.closest('.pin');
    if (!ct && !pn) { tip.hidden = true; setFocus(null); setPlace(null); return; }
    const r = stage.getBoundingClientRect();
    tip.hidden = false; tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px';
    if (pn) { const name = pn.getAttribute('data-place'); tip.innerHTML = '<b>' + esc(name) + '</b>' + (pn.classList.contains('pin--hub') ? 'Pickup hub · extra charge' : 'Pickup port'); setPlace(name); return; }
    const name = ct.getAttribute('data-name'), z = zoneOf(name);
    tip.innerHTML = '<b>' + esc(label(name)) + '</b>' + TEXT[z];
    setFocus(z === 'home' ? name : null); setPlace(null);
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; setFocus(null); setPlace(null); });
  root.addEventListener('pointerover', (e) => { const b = e.target.closest('button[data-country], button[data-place]'); if (!b) return; if (b.hasAttribute('data-country')) setFocus(b.getAttribute('data-country')); else setPlace(b.getAttribute('data-place')); });
  root.addEventListener('focusin', (e) => { const b = e.target.closest('button[data-country], button[data-place]'); if (!b) return; if (b.hasAttribute('data-country')) setFocus(b.getAttribute('data-country')); else setPlace(b.getAttribute('data-place')); });
  $('.dv-info', root).addEventListener('pointerleave', () => { setFocus(null); setPlace(null); });

  animate(svg, (t) => {
    routes.forEach((r, i) => {
      const s = (t * 0.11 + i * 0.137) % 1, p = r.curve.at(ease(s)), fade = Math.min(1, s * 8, (1 - s) * 8);
      trucks[i].setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')');
      trucks[i].style.opacity = fade;
    });
  });
}

/* 3 · Route planner: choose a country and watch the journey from the ship to the door */
async function planner(root) {
  const europe = await loadEurope();
  const proj = fitMercator(VW, VH, { w: -19, e: 31, s: 35.5, n: 60.5 }, 0);
  const rot = proj(ROTTERDAM[2], ROTTERDAM[1]);
  /* the ship comes in from the Atlantic through the English Channel */
  const way = [[-24, 46.6], [-12, 48.2], [-5.6, 49.3], [-1.8, 50.1], [1.45, 51.0], [3.1, 51.75], [ROTTERDAM[2], ROTTERDAM[1]]].map((p) => proj(p[0], p[1]));
  let seaD = 'M' + way[0][0].toFixed(1) + ' ' + way[0][1].toFixed(1);
  for (let i = 0; i < way.length - 1; i++) { /* Catmull-Rom through the waypoints, written as cubic curves */
    const p0 = way[Math.max(0, i - 1)], p1 = way[i], p2 = way[i + 1], p3 = way[Math.min(way.length - 1, i + 2)];
    seaD += 'C' + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map((n) => n.toFixed(1)).join(' ');
  }
  const sea = { d: seaD };
  const OPTIONS = HOME.concat(['Other EU country']);
  root.innerHTML = '<div class="dv-split dv-split--night"><div class="dv-info dv-info--dark dv-plan">' +
    '<h2>Delivery &amp; pickup options</h2><p class="dv-info__sub">Where should we deliver your car?</p>' +
    '<div class="dv-chips" role="group" aria-label="Destination country">' + OPTIONS.map((n) => '<button type="button" data-opt="' + esc(n) + '">' + esc(label(n)) + '</button>').join('') + '</div>' +
    '<ol class="dv-steps"><li><b>Shipped from the US</b><span>By container across the Atlantic</span></li><li><b>Arrives in Rotterdam</b><span>Unloading and customs clearance</span></li><li><b data-s3></b><span data-s3s></span></li><li><b data-s4></b><span data-s4s></span></li></ol></div>' +
    '<div class="dv-stage dv-stage--night"><svg class="dv-svg dv-svg--night" viewBox="0 0 ' + VW + ' ' + VH + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Animated route from the ship to the chosen country">' +
    '<defs><filter id="glow3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    '<g>' + europeSvg(europe, proj) + '</g>' +
    '<path class="leg leg--ghost" d="' + sea.d + '"/><path class="leg leg--sea" pathLength="1" d="' + sea.d + '" filter="url(#glow3)"/>' +
    '<path class="leg leg--road" pathLength="1" d="" filter="url(#glow3)"/>' +
    '<g>' + PORTS.map((p, i) => pin(p, proj, 'pin--port', i === 0 ? -1 : 1)).join('') + HUBS.map((p, i) => pin(p, proj, 'pin--hub', i ? 1 : -1)).join('') + '</g>' +
    '<g class="dest" opacity="0"><circle class="dest__ring" r="10"/><circle class="dest__dot" r="5"/><text x="12" y="-10"></text></g>' +
    '<g class="mover mover--ship"><circle r="9"/><path d="M-5 0h10l-2 3.2h-6zM-2.6-3.4h5.2v2.4h-5.2z"/></g>' +
    '<g class="mover mover--truck" opacity="0"><circle r="9"/><path d="M-5-3h6v6h-6zM1-1.4h2.4L5 .6V3H1z"/></g>' +
    '</svg></div></div>';
  const svg = $('svg', root), seaPath = $('.leg--sea', svg), road = $('.leg--road', svg), ship = $('.mover--ship', svg), truck = $('.mover--truck', svg), dest = $('.dest', svg);
  const steps = $$('.dv-steps li', root), chips = $$('[data-opt]', root);
  const seaLen = seaPath.getTotalLength();
  let choice = 'Poland', picked = false, t0 = 0, curve = null, roadLen = 0;
  const choose = (name) => {
    choice = name; t0 = -1;
    chips.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-opt') === name)));
    const home = HOME.indexOf(name) !== -1;
    root.classList.toggle('is-pickup', !home);
    $$('.ct', svg).forEach((el) => el.classList.toggle('is-hot', el.getAttribute('data-name') === name));
    $('[data-s3]', root).textContent = home ? 'Truck to ' + DEST[name][0] : 'Choose a pickup point';
    $('[data-s3s]', root).textContent = home ? 'Our car carrier leaves Rotterdam' : '4 ports and 2 hubs across Europe';
    $('[data-s4]', root).textContent = home ? 'Delivered to your door' : 'Collect your car';
    $('[data-s4s]', root).textContent = home ? 'Anywhere in ' + label(name) : 'In person, at the location you chose';
    if (home) {
      const q = proj(DEST[name][2], DEST[name][1]);
      curve = bowed(rot, q, 0.12); road.setAttribute('d', curve.d); roadLen = road.getTotalLength();
      dest.setAttribute('transform', 'translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')'); $('text', dest).textContent = DEST[name][0];
    } else { curve = null; road.setAttribute('d', ''); }
  };
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-opt]'); if (b) { picked = true; choose(b.getAttribute('data-opt')); loop.kick(); } });
  choose(choice);

  const CYCLE = 9;
  const loop = animate(svg, (t) => {
    if (t0 < 0) t0 = t;
    let u = (t - t0) / CYCLE;
    if (loop.still) u = 0.95;
    if (u >= 1) { if (!picked) choose(OPTIONS[(OPTIONS.indexOf(choice) + 1) % OPTIONS.length]); t0 = t; u = 0; }
    const a = clamp(u / 0.36, 0, 1), b = clamp((u - 0.46) / 0.36, 0, 1), done = u > 0.84;
    seaPath.style.strokeDashoffset = 1 - ease(a);
    const sp = seaPath.getPointAtLength(seaLen * ease(a));
    ship.setAttribute('transform', 'translate(' + sp.x.toFixed(1) + ' ' + sp.y.toFixed(1) + ')'); ship.setAttribute('opacity', a < 1 ? 1 : 0.35);
    if (curve) {
      road.style.strokeDashoffset = 1 - ease(b);
      const tp = road.getPointAtLength(roadLen * ease(b));
      truck.setAttribute('transform', 'translate(' + tp.x.toFixed(1) + ' ' + tp.y.toFixed(1) + ')'); truck.setAttribute('opacity', u > 0.44 ? 1 : 0);
      dest.setAttribute('opacity', clamp((u - 0.4) * 6, 0, 1)); dest.classList.toggle('is-done', done);
    } else { truck.setAttribute('opacity', 0); dest.setAttribute('opacity', 0); }
    root.classList.toggle('is-arrived', u > 0.38);
    const stage = u < 0.36 ? 0 : u < 0.46 ? 1 : done ? 3 : 2;
    steps.forEach((li, i) => { li.classList.toggle('is-on', i === stage); li.classList.toggle('is-past', i < stage); });
  });
}

/* =====================================================================
   4 · Signal map: dotted Europe with a pulse from Rotterdam and live traffic
   ===================================================================== */
async function signal(root) {
  root.innerHTML = '<div class="dv-stage dv-stage--night dv-stage--tall"><canvas class="dv-canvas" aria-hidden="true"></canvas>' +
    '<div class="dv-overlay dv-overlay--top"><div><h2>Delivery &amp; pickup options</h2><p>Home delivery from Rotterdam to your doorstep, or pickup at a port or hub.</p></div>' +
    '<div class="dv-seg" role="group" aria-label="Show"><button type="button" data-layer="all" aria-pressed="true">Everything</button><button type="button" data-layer="home" aria-pressed="false"><i class="k k--home"></i>Home delivery</button><button type="button" data-layer="eu" aria-pressed="false"><i class="k k--eu"></i>Pickup</button></div></div>' +
    '<ul class="dv-hud"><li><b>' + HOME.length + '</b>countries with home delivery</li><li><b>' + PORTS.length + '</b>pickup ports</li><li><b>' + HUBS.length + '</b>inland hubs</li></ul>' +
    '<div class="dv-readout" aria-live="polite"></div></div>';
  const canvas = $('canvas', root), c = canvas.getContext('2d'), readout = $('.dv-readout', root);
  const europe = await loadEurope();
  let W = 0, H = 0, proj = null, dots = [], base = null, routes = [], rot = [0, 0], layer = 'all', mouse = null, hover = '', loop = null;
  const kick = () => { if (loop) loop.kick(); };
  const COL = { home: '61,220,151', eu: '86,170,255', other: '120,140,165' };

  const paintBase = () => {
    base = document.createElement('canvas'); base.width = canvas.width; base.height = canvas.height;
    const b = base.getContext('2d'); b.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    for (const d of dots) {
      const on = layer === 'all' || d.z === layer;
      b.fillStyle = 'rgba(' + COL[d.z] + ',' + (d.z === 'other' ? 0.2 : on ? 0.62 : 0.14) + ')';
      b.beginPath(); b.arc(d.x, d.y, d.z === 'other' ? 1.1 : 1.6, 0, TAU); b.fill();
    }
  };
  const resize = () => fitCanvas(canvas, (w, h) => {
    W = w; H = h;
    const narrow = w < 800;
    proj = fitMercator(w, h, narrow ? { w: -6, e: 27, s: 41, n: 60 } : BOX, narrow ? 0 : -h * 0.06);
    rot = proj(ROTTERDAM[2], ROTTERDAM[1]);
    const paths = europe.map((ct) => { const p = new Path2D(pathOf(ct, proj)); return { z: zoneOf(ct.name), name: ct.name, p }; });
    const sp = clamp(Math.round(w / 150), 6, 10); dots = [];
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = sp / 2; y < h; y += sp) for (let x = (Math.round(y / sp) % 2 ? sp / 2 : 0); x < w; x += sp) {
      for (const q of paths) if (c.isPointInPath(q.p, x, y)) { dots.push({ x, y, z: q.z, name: q.name, d: Math.hypot(x - rot[0], y - rot[1]) }); break; }
    }
    c.restore();
    routes = HOME.map((n, i) => ({ name: n, curve: bowed(rot, proj(DEST[n][2], DEST[n][1]), i % 2 ? 0.16 : -0.14) }));
    paintBase(); kick();
  });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-layer]'); if (!b) return; layer = b.getAttribute('data-layer'); $$('[data-layer]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); paintBase(); kick(); });
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; kick(); });
  canvas.addEventListener('pointerleave', () => { mouse = null; hover = ''; readout.textContent = ''; });

  loop = animate(canvas, (t) => {
    if (!base) return;
    c.clearRect(0, 0, W, H); c.drawImage(base, 0, 0, W, H);
    /* pulse from Rotterdam, and a lens under the pointer: only the dots they touch are redrawn */
    const maxR = Math.hypot(W, H) * 0.75, ring = ((t * 0.22) % 1) * maxR;
    let near = null, nd = 26;
    for (const d of dots) {
      let boost = Math.exp(-Math.pow((d.d - ring) / 22, 2)) * (1 - ring / maxR);
      if (mouse) { const m = Math.hypot(d.x - mouse[0], d.y - mouse[1]); if (m < 70) boost = Math.max(boost, 1 - m / 70); if (m < nd && d.z !== 'other') { nd = m; near = d; } }
      if (boost < 0.08 || d.z === 'other' || !(layer === 'all' || d.z === layer)) continue;
      c.fillStyle = 'rgba(' + COL[d.z] + ',' + Math.min(1, 0.5 + boost).toFixed(2) + ')';
      c.beginPath(); c.arc(d.x, d.y, 1.6 + boost * 2.2, 0, TAU); c.fill();
    }
    const name = near ? near.name : '';
    if (name !== hover) { hover = name; readout.innerHTML = near ? '<b>' + esc(label(name)) + '</b>' + (near.z === 'home' ? 'Home delivery to your door' : 'Pickup at a port or hub') : ''; }
    /* truck traffic on the home-delivery routes */
    if (layer !== 'eu') routes.forEach((r, i) => {
      c.strokeStyle = 'rgba(61,220,151,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(r.curve.a[0], r.curve.a[1]); c.quadraticCurveTo(r.curve.c[0], r.curve.c[1], r.curve.b[0], r.curve.b[1]); c.stroke();
      for (let k = 0; k < 2; k++) {
        const s = (t * 0.14 + i * 0.19 + k * 0.5) % 1;
        for (let j = 0; j < 10; j++) { const q = r.curve.at(Math.max(0, s - j * 0.012)); c.fillStyle = 'rgba(150,255,210,' + (0.9 * (1 - j / 10)).toFixed(2) + ')'; c.beginPath(); c.arc(q[0], q[1], 2.4 * (1 - j / 14), 0, TAU); c.fill(); }
      }
      const e = r.curve.b; c.fillStyle = 'rgba(61,220,151,.95)'; c.beginPath(); c.arc(e[0], e[1], 2.6, 0, TAU); c.fill();
    });
    /* pickup points */
    c.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif'; c.textBaseline = 'middle';
    const place = (p, color, side, hub) => {
      const q = proj(p[2], p[1]), pulse = (t * 0.6 + p[1] * 0.07) % 1, dim = layer === 'home' && p !== ROTTERDAM ? 0.35 : 1;
      c.globalAlpha = dim;
      c.strokeStyle = 'rgba(' + color + ',' + (0.8 * (1 - pulse)).toFixed(2) + ')'; c.lineWidth = 1.4; c.beginPath(); c.arc(q[0], q[1], 5 + pulse * 16, 0, TAU); c.stroke();
      c.fillStyle = '#0E1620'; c.strokeStyle = 'rgb(' + color + ')'; c.lineWidth = 2; c.beginPath();
      if (hub) c.rect(q[0] - 4, q[1] - 4, 8, 8); else c.arc(q[0], q[1], 4.5, 0, TAU);
      c.fill(); c.stroke();
      const tw = c.measureText(p[0]).width, bx = side > 0 ? q[0] + 12 : q[0] - 12 - tw - 16;
      c.fillStyle = 'rgba(14,22,32,.86)'; c.beginPath(); c.roundRect(bx, q[1] - 12, tw + 16, 24, 12); c.fill();
      c.fillStyle = '#EAF4FE'; c.fillText(p[0], bx + 8, q[1] + 0.5);
      c.globalAlpha = 1;
    };
    PORTS.forEach((p, i) => place(p, '111,192,250', i === 0 || i === 2 ? -1 : 1, false));
    HUBS.forEach((p, i) => place(p, '240,190,90', i ? 1 : -1, true));
  });
  resize();
}

const BUILD = { globe, zones, planner, signal };
$$('[data-variant]').forEach((el) => { const fn = BUILD[el.getAttribute('data-variant')]; if (fn) fn(el).catch((err) => { el.innerHTML = '<p class="dv-error">This map could not load: ' + esc(err.message) + '</p>'; }); });
