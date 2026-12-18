/* Delivery map, third round: three ideas that are not maps in the usual sense. Preview only. */
import { HOME, PORTS, HUBS, ROTTERDAM, DEST, zoneOf, label, loadEurope, animate, esc, clamp, ease } from './delivery-common.js';

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180;
const LEGEND = '<ul class="nw-legend"><li><i class="sw sw--home"></i>Home delivery</li><li><i class="sw sw--port"></i>Pickup port</li><li><i class="sw sw--hub"></i>Pickup hub · extra charge</li></ul>';

/* =====================================================================
   H · Network diagram: the routes drawn like a metro map
   ===================================================================== */
function metro(root) {
  const R = [130, 300];
  const LINES = [
    { id: 'east', color: '#00A868', name: 'East line', stops: [['Rotterdam', 130, 300], ['Utrecht', 215, 300], ['Osnabrück', 310, 300], ['Hannover', 410, 300], ['Berlin', 530, 300, 'Germany'], ['Poznań', 660, 300], ['Warsaw', 810, 300, 'Poland']] },
    { id: 'north', color: '#1F86DB', name: 'North line', stops: [['Rotterdam', 130, 292], ['Utrecht', 215, 292], ['Osnabrück', 310, 292], ['Bremen', 370, 232], ['Hamburg', 430, 172], ['Kolding', 430, 110], ['Copenhagen', 520, 60, 'Denmark']] },
    { id: 'south', color: '#E0582B', name: 'Danube line', stops: [['Rotterdam', 130, 308], ['Eindhoven', 190, 368], ['Cologne', 275, 368], ['Frankfurt', 345, 438], ['Nuremberg', 455, 438], ['Regensburg', 500, 483], ['Linz', 610, 483], ['Vienna', 715, 483, 'Austria'], ['Bratislava', 815, 483, 'Slovakia']] },
    { id: 'prague', color: '#8E5BD9', name: 'Prague branch', stops: [['Nuremberg', 455, 430], ['Plzeň', 510, 380], ['Prague', 610, 380, 'Czechia']] },
    { id: 'benelux', color: '#E8A013', name: 'Benelux line', stops: [['Rotterdam', 122, 300], ['Antwerp', 122, 385], ['Brussels', 122, 450, 'Belgium'], ['Namur', 165, 493], ['Luxembourg', 250, 535, 'Luxembourg']] },
    { id: 'ams', color: '#12B5C9', name: 'Amsterdam shuttle', stops: [['Rotterdam', 130, 300], ['Amsterdam', 130, 215, 'Netherlands']] }
  ];
  const d = (stops) => 'M' + stops.map((s) => s[1] + ' ' + s[2]).join('L');
  const seen = {};
  const stations = LINES.map((l) => l.stops.map((s, i) => {
    if (s[0] === 'Rotterdam') return '';
    const end = !!s[3], key = s[0]; if (seen[key] && !end) return ''; seen[key] = 1;
    const up = l.id === 'north' || l.id === 'ams' || (l.id === 'east' && i % 2 === 1) || s[0] === 'Eindhoven' || s[0] === 'Bratislava' || s[0] === 'Frankfurt';
    const side = l.id === 'benelux' ? 'right' : null;
    const lx = side ? s[1] + 14 : s[1], ly = side ? s[2] + 5 : up ? s[2] - 14 : s[2] + 24, anchor = side ? 'start' : 'middle';
    return '<g class="st' + (end ? ' st--end' : '') + '" data-line="' + l.id + '"><circle cx="' + s[1] + '" cy="' + s[2] + '" r="' + (end ? 9 : 4.5) + '" style="stroke:' + l.color + '"/>' +
      '<text x="' + lx + '" y="' + ly + '" text-anchor="' + anchor + '">' + esc(s[0]) + '</text>' + (end ? '<text class="st__c" x="' + lx + '" y="' + (ly + (up && !side ? -16 : 16)) + '" text-anchor="' + anchor + '">' + esc(label(s[3])) + ' · home delivery</text>' : '') + '</g>';
  }).join('')).join('');
  const PICK = [['Bremerhaven, DE', 318, 150, 370, 232, 'port', 'end'], ['Gdynia, PL', 700, 190, 660, 300, 'port'], ['Klaipeda, LT', 820, 140, 700, 190, 'port'], ['Katowice, PL', 735, 385, 660, 300, 'hub']];
  root.innerHTML = '<div class="nw-frame nw-frame--split"><aside class="nw-panel"><h2>Delivery &amp; pickup options</h2><p class="nw-lead">Every home-delivery route starts in Rotterdam. Pick a line to follow it.</p>' +
    '<ul class="nw-lines">' + LINES.map((l) => { const ends = l.stops.filter((s) => s[3]); return '<li><button type="button" data-line="' + l.id + '"><i style="background:' + l.color + '"></i><b>' + esc(l.name) + '</b><small>' + ends.map((s) => esc(label(s[3]))).join(', ') + '</small></button></li>'; }).join('') + '</ul>' + LEGEND + '</aside>' +
    '<div class="nw-stage nw-stage--paper"><svg class="nw-svg" viewBox="0 0 940 600" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Route diagram from Rotterdam to the nine home-delivery countries">' +
    '<g class="mt-pick">' + PICK.map((p) => '<path d="M' + p[1] + ' ' + p[2] + 'L' + p[3] + ' ' + p[4] + '"/>').join('') + '</g>' +
    '<g>' + LINES.map((l) => '<path class="mt-line" data-line="' + l.id + '" d="' + d(l.stops) + '" style="stroke:' + l.color + '"/>').join('') + '</g>' +
    '<g>' + LINES.map((l) => '<path class="mt-flow" data-line="' + l.id + '" d="' + d(l.stops) + '"/>').join('') + '</g>' + stations +
    '<g class="st st--hubmark"><rect x="651" y="291" width="18" height="18" rx="4" transform="rotate(45 660 300)"/></g>' +
    PICK.map((p) => '<g class="mt-place mt-place--' + p[5] + '"><' + (p[5] === 'hub' ? 'rect x="' + (p[1] - 8) + '" y="' + (p[2] - 8) + '" width="16" height="16" rx="4" transform="rotate(45 ' + p[1] + ' ' + p[2] + ')"' : 'circle cx="' + p[1] + '" cy="' + p[2] + '" r="9"') + '/><text x="' + (p[1] + (p[6] ? -16 : 16)) + '" y="' + (p[2] - 2) + '"' + (p[6] ? ' text-anchor="end"' : '') + '>' + esc(p[0]) + '</text><text class="st__c" x="' + (p[1] + (p[6] ? -16 : 16)) + '" y="' + (p[2] + 14) + '"' + (p[6] ? ' text-anchor="end"' : '') + '>Pickup ' + p[5] + (p[5] === 'hub' ? ' · extra charge' : '') + '</text></g>').join('') +
    '<g class="mt-hub"><circle cx="' + R[0] + '" cy="' + R[1] + '" r="26" class="mt-hub__ring"/><circle cx="' + R[0] + '" cy="' + R[1] + '" r="17"/><text x="' + (R[0] - 34) + '" y="' + (R[1] - 4) + '" text-anchor="end">Rotterdam</text><text class="st__c" x="' + (R[0] - 34) + '" y="' + (R[1] + 13) + '" text-anchor="end">Port · all routes start here</text></g>' +
    '<g>' + LINES.map((l) => '<g class="mt-car" data-line="' + l.id + '"><rect x="-11" y="-6" width="22" height="12" rx="4" style="fill:' + l.color + '"/><rect x="3" y="-3.5" width="5" height="7" rx="1.5" fill="#fff"/></g>').join('') + '</g></svg></div></div>';
  const paths = $$('.mt-line', root), cars = $$('.mt-car', root), lens = paths.map((p) => p.getTotalLength());
  let hot = null;
  const set = (id) => { hot = id; root.classList.toggle('has-hot', !!id); $$('[data-line]', root).forEach((el) => el.classList.toggle('is-hot', el.getAttribute('data-line') === id)); };
  root.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-line]'); set(el ? el.getAttribute('data-line') : null); });
  root.addEventListener('focusin', (e) => { const el = e.target.closest('[data-line]'); if (el) set(el.getAttribute('data-line')); });
  root.addEventListener('pointerleave', () => set(null));
  animate($('svg', root), (t) => {
    paths.forEach((p, i) => {
      const s = (t * 62 / lens[i] + i * 0.31) % 1, a = p.getPointAtLength(ease(s) * lens[i]), b = p.getPointAtLength(Math.min(lens[i], ease(s) * lens[i] + 2));
      cars[i].setAttribute('transform', 'translate(' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ') rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 57.3).toFixed(1) + ')');
      cars[i].style.opacity = Math.min(1, s * 12, (1 - s) * 12);
    });
  });
}

/* =====================================================================
   J · Distance rings: everything placed by how far it is from Rotterdam
   ===================================================================== */
async function rings(root) {
  root.innerHTML = '<div class="nw-frame nw-frame--dark"><div class="nw-stage nw-stage--night"><canvas class="nw-canvas" aria-hidden="true"></canvas>' +
    '<div class="nw-top"><div><h2>Delivery &amp; pickup options</h2><p class="nw-lead">How far your car travels from the port of Rotterdam. Distances are straight-line.</p></div>' + LEGEND + '</div>' +
    '<div class="nw-read" aria-live="polite"></div></div></div>';
  const canvas = $('canvas', root), c = canvas.getContext('2d'), read = $('.nw-read', root);
  const europe = await loadEurope();
  const la0 = rad(ROTTERDAM[1]), lo0 = rad(ROTTERDAM[2]);
  /* azimuthal equidistant projection centred on Rotterdam: distance and direction from the port are both true */
  const polar = (lat, lon) => {
    const la = rad(lat), dl = rad(lon) - lo0;
    const cosc = Math.sin(la0) * Math.sin(la) + Math.cos(la0) * Math.cos(la) * Math.cos(dl), cc = Math.acos(clamp(cosc, -1, 1)), k = cc ? cc / Math.sin(cc) : 1;
    return [6371 * k * Math.cos(la) * Math.sin(dl), -6371 * k * (Math.cos(la0) * Math.sin(la) - Math.sin(la0) * Math.cos(la) * Math.cos(dl))];
  };
  const nodes = HOME.map((n) => { const p = polar(DEST[n][1], DEST[n][2]); return { name: DEST[n][0], sub: label(n) + ' · home delivery', kind: 'home', p, km: Math.round(Math.hypot(p[0], p[1]) / 10) * 10 }; })
    .concat(PORTS.slice(1).map((q) => { const p = polar(q[1], q[2]); return { name: q[0], sub: 'Pickup port', kind: 'port', p, km: Math.round(Math.hypot(p[0], p[1]) / 10) * 10 }; }))
    .concat(HUBS.map((q) => { const p = polar(q[1], q[2]); return { name: q[0], sub: 'Pickup hub · extra charge', kind: 'hub', p, km: Math.round(Math.hypot(p[0], p[1]) / 10) * 10 }; }));
  const shapes = europe.map((ct) => ({ z: zoneOf(ct.name), rings: ct.polys.map((r) => r.map((p) => polar(p[1], p[0]))) }));
  const COL = { home: '61,220,151', port: '111,192,250', hub: '240,190,90' };
  let W = 0, H = 0, cx = 0, cy = 0, k = 1, mouse = null, hot = null, loop = null, land = null;
  const paintLand = () => {
    land = document.createElement('canvas'); land.width = canvas.width; land.height = canvas.height; const g = land.getContext('2d'); g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    shapes.forEach((s) => { g.beginPath(); s.rings.forEach((r) => { r.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](cx + p[0] * k, cy + p[1] * k)); g.closePath(); });
      g.fillStyle = s.z === 'home' ? 'rgba(61,220,151,.16)' : s.z === 'eu' ? 'rgba(86,170,255,.13)' : 'rgba(150,170,195,.07)'; g.fill(); g.strokeStyle = s.z === 'home' ? 'rgba(61,220,151,.5)' : s.z === 'eu' ? 'rgba(86,170,255,.34)' : 'rgba(150,170,195,.16)'; g.lineWidth = 1; g.stroke(); });
  };
  const fit = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const narrow = W < 800; cx = narrow ? W * 0.3 : W * 0.4; cy = H * (narrow ? 0.58 : 0.54); k = Math.min((W - cx - 40) / 1250, (H * 0.5) / 760);
    paintLand(); if (loop) loop.kick();
  };
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; if (loop) loop.kick(); });
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  loop = animate(canvas, (t) => {
    if (!land) return;
    c.clearRect(0, 0, W, H); c.drawImage(land, 0, 0, W, H);
    c.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif'; c.textBaseline = 'middle';
    for (let km = 250; km <= 1250; km += 250) { c.strokeStyle = 'rgba(160,190,225,' + (km % 500 ? 0.16 : 0.26) + ')'; c.lineWidth = 1; c.setLineDash(km % 500 ? [3, 6] : []); c.beginPath(); c.arc(cx, cy, km * k, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(180,205,235,.62)'; c.fillText(km + ' km', cx + 6, cy - km * k - 9); }
    /* sweep */
    const ang = t * 0.5; const grad = c.createConicGradient(ang, cx, cy); grad.addColorStop(0, 'rgba(111,192,250,0)'); grad.addColorStop(0.86, 'rgba(111,192,250,0)'); grad.addColorStop(1, 'rgba(111,192,250,.2)');
    c.fillStyle = grad; c.beginPath(); c.arc(cx, cy, 1250 * k, 0, TAU); c.fill();
    let near = null, nd = 30;
    nodes.forEach((n, i) => {
      const x = cx + n.p[0] * k, y = cy + n.p[1] * k;
      if (mouse) { const dm = Math.hypot(x - mouse[0], y - mouse[1]); if (dm < nd) { nd = dm; near = n; } }
      n.x = x; n.y = y;
    });
    hot = near;
    nodes.forEach((n, i) => {
      const on = !hot || hot === n, col = COL[n.kind];
      c.globalAlpha = on ? 1 : 0.3;
      if (n.kind === 'home') {
        c.strokeStyle = 'rgba(' + col + ',' + (hot === n ? 0.9 : 0.34) + ')'; c.lineWidth = hot === n ? 2 : 1.2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(n.x, n.y); c.stroke();
        for (let j = 0; j < 2; j++) { const s = (t * 0.2 + i * 0.13 + j * 0.5) % 1; for (let q = 0; q < 8; q++) { const u = Math.max(0, s - q * 0.012); c.fillStyle = 'rgba(170,255,215,' + (0.9 * (1 - q / 8)).toFixed(2) + ')'; c.beginPath(); c.arc(cx + (n.x - cx) * u, cy + (n.y - cy) * u, 2.6 * (1 - q / 12), 0, TAU); c.fill(); } }
      }
      const pulse = (t * 0.6 + i * 0.21) % 1; c.strokeStyle = 'rgba(' + col + ',' + (0.7 * (1 - pulse)).toFixed(2) + ')'; c.lineWidth = 1.3; c.beginPath(); c.arc(n.x, n.y, 6 + pulse * 14, 0, TAU); c.stroke();
      c.fillStyle = '#0B121B'; c.strokeStyle = 'rgb(' + col + ')'; c.lineWidth = 2.2; c.beginPath(); if (n.kind === 'hub') c.rect(n.x - 5, n.y - 5, 10, 10); else c.arc(n.x, n.y, n.kind === 'home' ? 6 : 5, 0, TAU); c.fill(); c.stroke();
      const right = n.x >= cx - 10, text = n.name.replace(/, [A-Z]{2}$/, ''), kmText = n.km + ' km';
      c.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif'; const tw = c.measureText(text).width; c.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif'; const kw = c.measureText(kmText).width;
      const bw = tw + kw + 26, bx = right ? n.x + 12 : n.x - 12 - bw, by = n.y - 12 + (n.name === 'Bratislava' ? 14 : n.name === 'Vienna' ? -10 : n.name === 'Luxembourg' ? 12 : n.name === 'Brussels' ? -2 : 0);
      c.fillStyle = 'rgba(11,18,27,.84)'; c.beginPath(); c.roundRect(bx, by, bw, 24, 12); c.fill();
      c.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = '#fff'; c.fillText(text, bx + 9, by + 12.5); c.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = 'rgb(' + col + ')'; c.fillText(kmText, bx + 17 + tw, by + 12.5);
      c.globalAlpha = 1;
    });
    const pp = (t * 0.5) % 1; c.strokeStyle = 'rgba(111,192,250,' + (0.8 * (1 - pp)).toFixed(2) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 9 + pp * 26, 0, TAU); c.stroke();
    c.fillStyle = '#6FC0FA'; c.beginPath(); c.arc(cx, cy, 8, 0, TAU); c.fill(); c.fillStyle = '#0B121B'; c.beginPath(); c.arc(cx, cy, 3, 0, TAU); c.fill();
    c.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText('Rotterdam', cx - 16, cy - 2); c.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillStyle = 'rgba(180,205,235,.75)'; c.fillText('Port · 0 km', cx - 16, cy + 14); c.textAlign = 'left';
    read.innerHTML = hot ? '<b>' + esc(hot.name) + '</b><span>' + esc(hot.sub) + '</span><em>' + hot.km + ' km from Rotterdam</em>' : '<span>Point at a city to see its distance</span>';
  });
  new ResizeObserver(fit).observe(canvas); fit();
}

/* =====================================================================
   K · Journey strip: a side view of the whole trip that you can scrub
   ===================================================================== */
function journey(root) {
  const carShape = (x, y, fill) => '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 0v-9q0-3 4-4l9-2q6-9 14-9h17q8 0 14 9l10 3q4 1 4 5v7z" fill="' + fill + '"/><path d="M16-16q5-6 11-6h6v6zM36-22h7q6 0 10 6h-17z" fill="#DDEBFA"/><circle cx="15" cy="0" r="6.5" fill="#1B2430"/><circle cx="15" cy="0" r="2.6" fill="#C8D0DA"/><circle cx="56" cy="0" r="6.5" fill="#1B2430"/><circle cx="56" cy="0" r="2.6" fill="#C8D0DA"/></g>';
  const STEPS = [['Shipped from the US', 'By container across the Atlantic'], ['Unloaded in Rotterdam', 'The crane lifts your container onto the quay'], ['On our car carrier', 'Loaded for the road'], ['Delivered to your door', 'Anywhere in the nine home-delivery countries']];
  root.innerHTML = '<div class="nw-frame"><div class="nw-bar"><h2>Delivery &amp; pickup options</h2><div class="nw-seg" role="group" aria-label="Option"><button type="button" data-mode="home" aria-pressed="true"><i class="sw sw--home"></i>Home delivery</button><button type="button" data-mode="pick" aria-pressed="false"><i class="sw sw--port"></i>Pickup</button></div></div>' +
    '<div class="nw-stage nw-stage--sky"><svg class="nw-svg" viewBox="0 0 1200 430" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Side view of a car travelling from the ship to your door">' +
    '<defs><linearGradient id="jsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEBFA"/><stop offset="1" stop-color="#F4F8FC"/></linearGradient><linearGradient id="jsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5BA8EA"/><stop offset="1" stop-color="#2D74C4"/></linearGradient></defs>' +
    '<rect width="1200" height="430" fill="url(#jsky)"/><circle cx="1010" cy="86" r="34" fill="#FFE9A8"/><g fill="#fff" opacity=".9"><ellipse cx="250" cy="80" rx="60" ry="14"/><ellipse cx="300" cy="70" rx="40" ry="12"/><ellipse cx="760" cy="56" rx="54" ry="12"/></g>' +
    '<g class="jr-skyline" fill="#C9D8E8"><rect x="640" y="250" width="34" height="90"/><rect x="684" y="222" width="26" height="118"/><rect x="720" y="264" width="44" height="76"/><rect x="900" y="270" width="30" height="70"/></g>' +
    '<rect x="470" y="330" width="730" height="100" fill="#CBD5E1"/><rect x="470" y="330" width="730" height="12" fill="#B4C0CE"/><rect x="560" y="384" width="640" height="46" fill="#3B4654"/><path d="M570 407h620" stroke="#E8EEF5" stroke-width="3" stroke-dasharray="26 22"/>' +
    '<rect x="0" y="352" width="470" height="78" fill="url(#jsea)"/><path class="jr-wave" d="M0 356q15-8 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0v12H0z" fill="#8CC6F5" opacity=".7"/>' +
    '<g class="jr-crane" stroke="#1F86DB" stroke-width="9" stroke-linecap="round" fill="none"><path d="M520 330V120M580 330V120M520 150h60M520 230l60-60M500 120h-150M500 120h130"/><path d="M550 120V80l-170 36M550 80l90 38" stroke-width="4"/></g>' +
    '<g class="jr-trolley"><rect x="-16" y="112" width="32" height="14" rx="3" fill="#1B2430"/><path class="jr-cable" d="M0 126V200" stroke="#1B2430" stroke-width="2.5"/><g class="jr-hook"><rect x="-38" y="0" width="76" height="34" rx="3" fill="#E0582B"/><path d="M-26 4v26M-13 4v26M0 4v26M13 4v26M26 4v26" stroke="#B8431C" stroke-width="2"/><text x="0" y="23" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" font-family="Arial">BIDCARS</text></g></g>' +
    '<g class="jr-ship"><path d="M-170 0h330l-34 44h-262z" fill="#1B2430"/><rect x="-136" y="-8" width="262" height="8" fill="#B3202A"/><rect x="96" y="-64" width="46" height="56" fill="#F2F5F8"/><rect x="104" y="-56" width="30" height="8" fill="#6FA9E0"/><rect x="112" y="-84" width="12" height="20" fill="#249AF3"/>' +
    [['#249AF3', -128, -42], ['#2BB673', -50, -42], ['#E8B33A', 28, -42], ['#7C8794', -128, -76], ['#249AF3', 28, -76]].map((b) => '<rect x="' + b[1] + '" y="' + b[2] + '" width="74" height="32" rx="3" fill="' + b[0] + '"/>').join('') + '<g class="jr-onship"><rect x="-50" y="-76" width="74" height="32" rx="3" fill="#E0582B"/></g></g>' +
    '<g class="jr-house"><path d="M1050 340v-78l52-40 52 40v78z" fill="#fff" stroke="#C5D0DC" stroke-width="2"/><path d="M1040 266l62-48 62 48" fill="none" stroke="#E0582B" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="1090" y="290" width="26" height="50" fill="#249AF3"/><rect x="1064" y="284" width="18" height="18" fill="#DDEBFA"/><rect x="1124" y="284" width="18" height="18" fill="#DDEBFA"/></g>' +
    '<g class="jr-lot"><rect x="610" y="342" width="150" height="6" fill="#1F86DB"/><text x="685" y="322" text-anchor="middle" font-size="13" font-weight="700" fill="#1F4E8C" font-family="Arial">PICKUP POINT</text></g>' +
    '<g class="jr-truck"><rect x="-190" y="-12" width="214" height="8" rx="3" fill="#B3202A"/><rect x="-190" y="-56" width="150" height="6" rx="3" fill="#B3202A"/><path d="M-186-12v-44M-112-12v-44M-44-12v-44" stroke="#B3202A" stroke-width="5"/><path d="M24-4v-64q0-8 8-8h30q8 0 12 8l12 26q2 4 2 8v30z" fill="#F4F7FA" stroke="#D5DDE6" stroke-width="1.5"/><rect x="24" y="-26" width="64" height="12" fill="#249AF3"/><path d="M50-68h14q5 0 7 5l9 19h-30z" fill="#1B2430"/>' +
    '<g class="jr-load">' + carShape(-176, -12, '#1D4E9E') + carShape(-96, -12, '#C8CFD8') + '<g class="jr-mine">' + carShape(-172, -56, '#E0582B') + '</g>' + carShape(-98, -56, '#20262E') + '</g>' +
    [-160, -128, -20, 58].map((x) => '<circle cx="' + x + '" cy="6" r="11" fill="#1B2430"/><circle cx="' + x + '" cy="6" r="4.5" fill="#C8D0DA"/>').join('') + '</g>' +
    '<g class="jr-own">' + carShape(0, 0, '#E0582B') + '</g>' +
    '<g class="jr-done" opacity="0"><circle cx="1102" cy="180" r="22" fill="#00B873"/><path d="M1091 180l8 8 14-16" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>' +
    '</svg></div>' +
    '<div class="nw-scrub"><button type="button" class="nw-play" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-pause" d="M8 6v12M16 6v12"/><path class="i-play" d="M9 6l9 6-9 6z"/></svg></button><input type="range" min="0" max="1000" value="0" aria-label="Journey progress"><ol class="nw-steps">' + STEPS.map((s) => '<li><b>' + s[0] + '</b><span>' + s[1] + '</span></li>').join('') + '</ol></div></div>';
  const ship = $('.jr-ship', root), trolley = $('.jr-trolley', root), cable = $('.jr-cable', root), hook = $('.jr-hook', root), onship = $('.jr-onship', root), truck = $('.jr-truck', root), mine = $('.jr-mine', root), own = $('.jr-own', root), done = $('.jr-done', root), house = $('.jr-house', root), lot = $('.jr-lot', root), wave = $('.jr-wave', root);
  const range = $('input', root), steps = $$('.nw-steps li', root), play = $('.nw-play', root);
  let u = 0, playing = true, mode = 'home', loop = null;
  const seg = (a, b) => clamp((u - a) / (b - a), 0, 1);
  const draw = (t) => {
    const home = mode === 'home';
    const sail = ease(seg(0, 0.26)); ship.setAttribute('transform', 'translate(' + (-190 + sail * 470) + ' ' + (352 + Math.sin(t * 1.6) * 2) + ')');
    wave.setAttribute('transform', 'translate(' + (-(t * 14) % 60) + ' 0)');
    /* crane: out over the ship, down, up with the container, back over the quay, down */
    const a = ease(seg(0.26, 0.32)), b = ease(seg(0.32, 0.37)), c2 = ease(seg(0.37, 0.42)), d2 = ease(seg(0.42, 0.5)), e2 = ease(seg(0.5, 0.56));
    const tx = 550 - a * 293 + d2 * 363, drop = 30 + b * 132 - c2 * 132 + e2 * 150 - ease(seg(0.58, 0.64)) * 150;
    trolley.setAttribute('transform', 'translate(' + tx + ' 0)'); cable.setAttribute('d', 'M0 126V' + (126 + drop)); hook.setAttribute('transform', 'translate(0 ' + (126 + drop) + ')');
    const carrying = u >= 0.37; hook.style.opacity = carrying && u < 0.6 ? 1 : 0; onship.style.opacity = carrying ? 0 : 1;
    /* truck or own car */
    const go = ease(seg(0.62, 0.9));
    house.style.opacity = home ? 1 : 0.25; lot.style.opacity = home ? 0 : 1;
    truck.style.opacity = home ? 1 : 0; mine.style.opacity = u >= 0.58 ? 1 : 0;
    truck.setAttribute('transform', 'translate(' + (790 + go * 220) + ' 396)');
    own.style.opacity = !home && u >= 0.58 ? 1 : 0; own.setAttribute('transform', 'translate(' + (650 + go * 620) + ' 402)');
    done.setAttribute('opacity', home ? seg(0.9, 0.95) : 0);
    const st = u < 0.26 ? 0 : u < 0.56 ? 1 : u < 0.9 ? 2 : 3;
    steps.forEach((li, i) => { li.classList.toggle('is-on', i === st); li.classList.toggle('is-past', i < st); });
    range.value = Math.round(u * 1000); range.style.setProperty('--p', (u * 100) + '%');
  };
  const setMode = (m) => {
    mode = m; $$('[data-mode]', root).forEach((x) => x.setAttribute('aria-pressed', String(x.getAttribute('data-mode') === m)));
    const home = m === 'home';
    $('b', steps[2]).textContent = home ? 'On our car carrier' : 'Ready at the pickup point'; $('span', steps[2]).textContent = home ? 'Loaded for the road' : '4 ports and 2 hubs across Europe';
    $('b', steps[3]).textContent = home ? 'Delivered to your door' : 'You drive it home'; $('span', steps[3]).textContent = home ? 'Anywhere in the nine home-delivery countries' : 'Collect in person, anywhere in the rest of the EU';
  };
  root.addEventListener('click', (e) => { const m = e.target.closest('[data-mode]'); if (m) { setMode(m.getAttribute('data-mode')); if (loop) loop.kick(); } if (e.target.closest('.nw-play')) { playing = !playing; play.classList.toggle('is-paused', !playing); play.setAttribute('aria-label', playing ? 'Pause' : 'Play'); } });
  range.addEventListener('input', () => { u = range.value / 1000; playing = false; play.classList.add('is-paused'); play.setAttribute('aria-label', 'Play'); if (loop) loop.kick(); });
  setMode('home');
  loop = animate($('svg', root), (t, dt) => { if (loop && loop.still) u = 0.97; else if (playing) u = (u + dt / 15) % 1; draw(t); });
}

const BUILD = { metro, rings, journey };
$$('[data-new]').forEach((el) => { const fn = BUILD[el.getAttribute('data-new')]; if (fn) Promise.resolve(fn(el)).catch((err) => { el.innerHTML = '<p class="dv-error">This version could not load: ' + esc(err.message) + '</p>'; console.error(err); }); });
