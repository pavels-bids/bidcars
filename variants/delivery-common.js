/* Shared data and helpers for the delivery map previews (variants/delivery.html). Preview only. */

export const HOME = ['Poland', 'Austria', 'Belgium', 'Czechia', 'Denmark', 'Germany', 'Luxembourg', 'Netherlands', 'Slovakia'];
export const HOME_LABEL = { Czechia: 'Czech Republic', Luxembourg: 'Luxemburg' };
export const EU_OTHER = ['France', 'Spain', 'Portugal', 'Italy', 'Ireland', 'Sweden', 'Finland', 'Hungary', 'Romania', 'Bulgaria', 'Greece', 'Slovenia', 'Croatia', 'Lithuania', 'Latvia', 'Estonia', 'Cyprus'];

/* [name, lat, lon] */
export const PORTS = [['Rotterdam, NL', 51.95, 4.14], ['Bremerhaven, DE', 53.54, 8.58], ['Gdynia, PL', 54.52, 18.53], ['Klaipeda, LT', 55.71, 21.13]];
export const HUBS = [['Poznań, PL', 52.41, 16.93], ['Katowice, PL', 50.26, 19.02]];
export const ROTTERDAM = PORTS[0];
/* where the home-delivery truck is drawn to in each country (its capital) */
export const DEST = {
  Poland: ['Warsaw', 52.23, 21.01], Austria: ['Vienna', 48.21, 16.37], Belgium: ['Brussels', 50.85, 4.35], Czechia: ['Prague', 50.08, 14.44],
  Denmark: ['Copenhagen', 55.68, 12.57], Germany: ['Berlin', 52.52, 13.4], Luxembourg: ['Luxembourg', 49.61, 6.13], Netherlands: ['Amsterdam', 52.37, 4.9], Slovakia: ['Bratislava', 48.15, 17.11]
};
/* US departure ports, for the ocean leg (illustrative) */
export const US_PORTS = [['New York', 40.69, -74.15], ['Savannah', 32.08, -81.09], ['Houston', 29.75, -95.36], ['Los Angeles', 33.74, -118.27]];

export const zoneOf = (name) => HOME.indexOf(name) !== -1 ? 'home' : EU_OTHER.indexOf(name) !== -1 ? 'eu' : 'other';
export const label = (name) => HOME_LABEL[name] || name;

const here = new URL('.', import.meta.url);
let geoP = null, dotsP = null;
export const loadEurope = () => geoP || (geoP = fetch(new URL('data/europe.json', here)).then((r) => r.json()));
export const loadLandDots = () => dotsP || (dotsP = fetch(new URL('data/land-dots.json', here)).then((r) => r.json()));

const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
/* Mercator projection that fits a lon/lat box into a W x H area */
export function fitMercator(W, H, box, pad) {
  pad = pad || 0;
  const x0 = box.w, x1 = box.e, y0 = mercY(box.s), y1 = mercY(box.n);
  const k = Math.min((W - 2 * pad) / ((x1 - x0) * Math.PI / 180), (H - 2 * pad) / (y1 - y0));
  const ox = (W - (x1 - x0) * Math.PI / 180 * k) / 2, oy = (H - (y1 - y0) * k) / 2;
  return (lon, lat) => [ox + (lon - x0) * Math.PI / 180 * k, H - oy - (mercY(lat) - y0) * k];
}
export const pathOf = (country, proj) => country.polys.map((ring) => 'M' + ring.map((p) => { const q = proj(p[0], p[1]); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z').join('');

/* quadratic curve between two screen points, bowed sideways by `bend` (fraction of the distance) */
export function bowed(a, b, bend) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const c = [mx - dy * bend, my + dx * bend];
  return { a, b, c, d: 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'Q' + c[0].toFixed(1) + ' ' + c[1].toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1),
    at: (t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; } };
}

export const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Runs tick(seconds, dt) every frame, but only while the element is on screen and the tab is visible.
   With reduced motion it draws a single still frame instead. */
export function animate(el, tick) {
  let visible = false, raf = 0, last = 0, t = 0;
  const still = reducedMotion();
  const frame = (now) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now; t += dt;
    tick(t, dt);
    if (!still) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }, { rootMargin: '100px' }).observe(el);
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', () => { if (still) kick(); });
  return { kick, still };
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* The text panel every variant shares: where home delivery is available and where pickup is. */
export function infoPanel(opts) {
  opts = opts || {};
  return '<div class="dv-info' + (opts.dark ? ' dv-info--dark' : '') + '">' +
    '<h2>Delivery &amp; pickup options</h2>' +
    '<p class="dv-info__sub">Home delivery from Rotterdam to your doorstep available in:</p>' +
    '<ul class="dv-list dv-list--home">' + HOME.map((n) => '<li><button type="button" data-country="' + esc(n) + '"><i></i>' + esc(label(n)) + '</button></li>').join('') + '</ul>' +
    '<p class="dv-info__sub">The rest of EU: in-person pickup from these locations:</p>' +
    '<ul class="dv-list dv-list--pick">' + PORTS.map((p) => '<li><button type="button" data-place="' + esc(p[0]) + '"><i class="is-port"></i>' + esc(p[0]) + '</button></li>').join('') +
    HUBS.map((p) => '<li><button type="button" data-place="' + esc(p[0]) + '"><i class="is-hub"></i>' + esc(p[0]) + ' <small>(extra charge)</small></button></li>').join('') + '</ul></div>';
}
