/* BidCars delivery map: 3D map of Europe with trucks driving from the four ports to the home-delivery countries.
   Used by the home page (index.html, loaded lazily) and by the settings playground (variants/delivery-studio.html).
   Mount point: <div data-delivery-map>. Add data-settings to show the settings panel and remember changes in the browser. */
import * as THREE from 'three';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from './vendor/jsm/environments/RoomEnvironment.js';
import { truckMaterials, buildTruck } from './truck.js?v=1';

/* ---- delivery area ---- */
const HOME = ['Poland', 'Austria', 'Belgium', 'Czechia', 'Denmark', 'Germany', 'Luxembourg', 'Netherlands', 'Slovakia'];
const HOME_LABEL = { Czechia: 'Czech Republic', Luxembourg: 'Luxemburg' };
const EU_OTHER = ['France', 'Spain', 'Portugal', 'Italy', 'Ireland', 'Sweden', 'Finland', 'Hungary', 'Romania', 'Bulgaria', 'Greece', 'Slovenia', 'Croatia', 'Lithuania', 'Latvia', 'Estonia', 'Cyprus'];
const PORTS = [['Rotterdam, NL', 51.95, 4.14], ['Bremerhaven, DE', 53.54, 8.58], ['Gdynia, PL', 54.52, 18.53], ['Klaipeda, LT', 55.71, 21.13]]; /* [name, lat, lon] */
const HUBS = [['Poznań, PL', 52.41, 16.93], ['Katowice, PL', 50.26, 19.02]];
const zoneOf = (name) => HOME.indexOf(name) !== -1 ? 'home' : EU_OTHER.indexOf(name) !== -1 ? 'eu' : 'other';
const label = (name) => HOME_LABEL[name] || name;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* Runs tick(seconds, dt) every frame, but only while the element is on screen and the tab is visible.
   With reduced motion it draws single still frames instead. */
function animate(el, tick) {
  let visible = false, raf = 0, last = 0, t = 0;
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = (now) => { raf = 0; if (!visible || document.hidden) return; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now; t += dt; tick(t, dt); if (!still) raf = requestAnimationFrame(frame); };
  const kick = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }, { rootMargin: '100px' }).observe(el);
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', () => { if (still) kick(); });
  return { kick, still };
}

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const X = (lon) => (lon - 10) * 0.62, Z = (lat) => -(lat - 50);
const at = (lat, lon, y) => new THREE.Vector3(X(lon), y || 0, Z(lat));
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

/* =====================================================================
   ROUTES. Edit this table to match the real network.
   from: port name · to: city · country: where the car is delivered · w: how busy (more trucks) · via: [lat, lon] waypoints
   ===================================================================== */
const P = { rtm: [51.92, 4.3], ams: [52.37, 4.9], utr: [52.09, 5.12], arn: [51.98, 5.91], osn: [52.28, 8.05], han: [52.37, 9.73], mag: [52.13, 11.63], ber: [52.52, 13.4], poz: [52.41, 16.93], lodz: [51.76, 19.46], waw: [52.23, 21.01],
  ant: [51.22, 4.4], bru: [50.85, 4.35], nam: [50.47, 4.87], lux: [49.61, 6.13], ein: [51.44, 5.47], col: [50.94, 6.96], fra: [50.11, 8.68], nur: [49.45, 11.08], plz: [49.75, 13.38], prg: [50.08, 14.44], reg: [49.01, 12.1], pas: [48.57, 13.43], lin: [48.31, 14.29], vie: [48.21, 16.37], bra: [48.15, 17.11],
  brh: [53.54, 8.58], bre: [53.08, 8.8], ham: [53.55, 9.99], kol: [55.49, 9.47], ode: [55.4, 10.39], cph: [55.68, 12.57], lei: [51.34, 12.37], dre: [51.05, 13.74], wro: [51.11, 17.03], kat: [50.26, 19.02], kra: [50.06, 19.94],
  gdy: [54.45, 18.5], byd: [53.12, 18.0], tor: [53.01, 18.6], elb: [54.16, 19.4], ols: [53.58, 20.28], zil: [49.22, 18.74], ost: [49.82, 18.26], brn: [49.2, 16.6], kla: [55.7, 21.15], kau: [54.9, 23.9], suw: [54.1, 22.93], bia: [53.13, 23.16] };
const R = 'Rotterdam, NL', B = 'Bremerhaven, DE', G = 'Gdynia, PL', K = 'Klaipeda, LT';
const ROUTES = [
  { from: R, to: 'Warsaw', country: 'Poland', w: 2.2, via: [P.rtm, P.utr, P.arn, P.osn, P.han, P.mag, P.ber, P.poz, P.lodz, P.waw] },
  { from: R, to: 'Poznań', country: 'Poland', w: 1.6, via: [P.rtm, P.utr, P.arn, P.osn, P.han, P.mag, P.ber, P.poz] },
  { from: R, to: 'Katowice', country: 'Poland', w: 1.4, via: [P.rtm, P.utr, P.arn, P.osn, P.han, P.mag, P.lei, P.dre, P.wro, P.kat] },
  { from: R, to: 'Kraków', country: 'Poland', w: 1, via: [P.rtm, P.utr, P.arn, P.osn, P.han, P.mag, P.lei, P.dre, P.wro, P.kat, P.kra] },
  { from: R, to: 'Berlin', country: 'Germany', w: 1.2, via: [P.rtm, P.utr, P.arn, P.osn, P.han, P.mag, P.ber] },
  { from: R, to: 'Amsterdam', country: 'Netherlands', w: 0.8, via: [P.rtm, [52.12, 4.62], P.ams] },
  { from: R, to: 'Brussels', country: 'Belgium', w: 0.8, via: [P.rtm, P.ant, P.bru] },
  { from: R, to: 'Luxembourg', country: 'Luxembourg', w: 0.6, via: [P.rtm, P.ant, P.bru, P.nam, P.lux] },
  { from: R, to: 'Copenhagen', country: 'Denmark', w: 0.8, via: [P.rtm, P.utr, P.arn, P.osn, P.bre, P.ham, P.kol, P.ode, P.cph] },
  { from: R, to: 'Prague', country: 'Czechia', w: 1, via: [P.rtm, P.ein, P.col, P.fra, P.nur, P.plz, P.prg] },
  { from: R, to: 'Vienna', country: 'Austria', w: 1, via: [P.rtm, P.ein, P.col, P.fra, P.nur, P.reg, P.pas, P.lin, P.vie] },
  { from: R, to: 'Bratislava', country: 'Slovakia', w: 0.8, via: [P.rtm, P.ein, P.col, P.fra, P.nur, P.reg, P.pas, P.lin, P.vie, P.bra] },
  { from: B, to: 'Berlin', country: 'Germany', w: 0.9, via: [P.brh, P.bre, P.han, P.mag, P.ber] },
  { from: B, to: 'Warsaw', country: 'Poland', w: 1.1, via: [P.brh, P.bre, P.han, P.mag, P.ber, P.poz, P.lodz, P.waw] },
  { from: B, to: 'Copenhagen', country: 'Denmark', w: 0.6, via: [P.brh, P.ham, P.kol, P.ode, P.cph] },
  { from: B, to: 'Prague', country: 'Czechia', w: 0.6, via: [P.brh, P.bre, P.han, P.mag, P.lei, P.dre, P.prg] },
  { from: G, to: 'Warsaw', country: 'Poland', w: 1.3, via: [P.gdy, P.elb, P.ols, P.waw] },
  { from: G, to: 'Poznań', country: 'Poland', w: 0.9, via: [P.gdy, P.byd, P.poz] },
  { from: G, to: 'Katowice', country: 'Poland', w: 0.9, via: [P.gdy, P.tor, P.lodz, P.kat] },
  { from: G, to: 'Prague', country: 'Czechia', w: 0.5, via: [P.gdy, P.tor, P.lodz, P.kat, P.ost, P.brn, P.prg] },
  { from: G, to: 'Bratislava', country: 'Slovakia', w: 0.5, via: [P.gdy, P.tor, P.lodz, P.kat, P.zil, P.bra] },
  { from: K, to: 'Warsaw', country: 'Poland', w: 0.7, via: [P.kla, P.kau, P.suw, P.bia, P.waw] }
];

/* =====================================================================
   THEMES: all light. css values colour the legend and the labels.
   ===================================================================== */
const THEMES = [
  /* Every theme follows the same rule: home delivery is green, pickup countries are a clear sky blue (no violet), countries we don't serve
     are a neutral grey, and the sea is a paler, clearly different blue that runs to the horizon. */
  { id: 'mint', name: 'Classic', sea: 0xD3E4F3, home: 0x9FE5C2, eu: 0x8CC4F8, other: 0xE2E5E9, edgeHome: 0x00A868, edgeEu: 0x2196F3, glowHome: 'rgba(0,214,134,.8)', glowEu: 'rgba(33,150,243,.34)', road: 0x00935C, core: 0x00C781, port: 0x16365F, hub: 0xE79A2B, sun: 0xFFFFFF, text: '#075C3B', textEu: '#0F4C8A' },
  { id: 'deep', name: 'Deeper water', sea: 0xBFD6EC, home: 0xA3E8C6, eu: 0x6FB6F7, other: 0xE8EAED, edgeHome: 0x00A868, edgeEu: 0x1580E0, glowHome: 'rgba(0,214,134,.8)', glowEu: 'rgba(21,128,224,.34)', road: 0x00935C, core: 0x00C781, port: 0x12284A, hub: 0xE79A2B, sun: 0xFFFFFF, text: '#075C3B', textEu: '#0D4682' },
  { id: 'teal', name: 'Teal water', sea: 0xCDE9EA, home: 0x9FE5C2, eu: 0x8CC4F8, other: 0xE4E6EA, edgeHome: 0x00A868, edgeEu: 0x2196F3, glowHome: 'rgba(0,214,134,.8)', glowEu: 'rgba(33,150,243,.34)', road: 0x00935C, core: 0x00C781, port: 0x16365F, hub: 0xE79A2B, sun: 0xFFFFFF, text: '#075C3B', textEu: '#0F4C8A' },
  { id: 'arctic', name: 'Arctic', sea: 0xDCE9F4, home: 0x9DE3D4, eu: 0xA9D4F8, other: 0xE8EBEF, edgeHome: 0x00A08A, edgeEu: 0x3F9FEA, glowHome: 'rgba(0,196,170,.8)', glowEu: 'rgba(63,159,234,.32)', road: 0x008C78, core: 0x00C2A6, port: 0x1D3F7A, hub: 0xF08A3C, sun: 0xF4F8FF, text: '#065B4F', textEu: '#17538F' },
  { id: 'lavender', name: 'Violet pickup', sea: 0xC6DDF3, home: 0x9FE5C2, eu: 0xC6BBF3, other: 0xE4E5EA, edgeHome: 0x00A868, edgeEu: 0x7459D8, glowHome: 'rgba(0,214,134,.8)', glowEu: 'rgba(116,89,216,.36)', road: 0x00935C, core: 0x00C781, port: 0x2B2A6B, hub: 0xE7862B, sun: 0xFFFFFF, text: '#075C3B', textEu: '#45319A' },
  { id: 'mono', name: 'Mono + green', sea: 0xC9DAEA, home: 0x8FE3BC, eu: 0xB5C1D4, other: 0xEDEFF2, edgeHome: 0x00A868, edgeEu: 0x66748A, glowHome: 'rgba(0,214,134,.9)', glowEu: 'rgba(100,116,140,.28)', road: 0x00935C, core: 0x00C781, port: 0x1B2430, hub: 0x1B2430, sun: 0xFFFFFF, text: '#075C3B', textEu: '#39465A' },
  { id: 'glow', name: 'Daylight glow', sea: 0xCBDDEE, home: 0x86D9B2, eu: 0x86C0F6, other: 0xD3D8DF, edgeHome: 0x8CFFD0, edgeEu: 0xA8D4FF, hdr: true, glowHome: 'rgba(0,224,140,.9)', glowEu: 'rgba(70,150,255,.5)', road: 0x00A86B, core: 0xC4FFE6, port: 0x16365F, hub: 0xE79A2B, sun: 0xFFFFFF, text: '#064E33', textEu: '#1A4279' }
];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

/* settings the panel exposes: [key, label, min, max, step, default] */
const GROUPS = [
  ['Trucks', [['truck', 'Truck size', 0.15, 1, 0.01, 0.42], ['traffic', 'Number of trucks', 0.2, 2.5, 0.1, 0.2], ['speed', 'Truck speed', 0, 2.5, 0.05, 0.25]]],
  ['Roads', [['road', 'Road width', 0.3, 3, 0.05, 1], ['lineOp', 'Line brightness', 0, 2, 0.05, 1], ['bedW', 'Soft edge width', 0, 4, 0.05, 1], ['bedOp', 'Soft edge strength', 0, 1, 0.02, 0.3], ['ring', 'Destination rings', 0, 2.5, 0.05, 1]]],
  ['Light pulses', [['pulseW', 'Pulse width', 0.3, 4, 0.05, 1], ['pulseLen', 'Pulse length', 0.05, 1, 0.01, 0.45], ['pulseN', 'Pulses per road', 0.1, 2, 0.05, 0.45], ['pulseV', 'Pulse speed', 0, 3, 0.05, 1], ['pulseB', 'Pulse brightness', 0, 2.5, 0.05, 1]]],
  ['Map', [['height', 'Country height', 0.2, 3, 0.05, 0.2], ['glow', 'Glow', 0, 2, 0.05, 0.9], ['halo', 'Colour halo on water', 0, 1.5, 0.05, 0.5], ['shadow', 'Shadow strength', 0, 1.6, 0.05, 1.6]]],
  ['Camera', [['zoom', 'Zoom', 0.5, 1.8, 0.02, 1], ['tilt', 'Camera tilt', 0.15, 1.3, 0.01, 0.88], ['spin', 'Camera sway', 0, 2, 0.05, 1]]]
];
const SLIDERS = GROUPS.reduce((a, g) => a.concat(g[1]), []);
const ROADCOL = [['theme', 'Theme green'], ['blue', 'Blue'], ['white', 'White'], ['dark', 'Dark']];
const ROADHEX = { blue: [0x1976D2, 0x35A2FF], white: [0x8A97A6, 0xFFFFFF], dark: [0x1B2430, 0x26313D] };
const TOGGLES = [['labelsC', 'Country names', true], ['labelsP', 'Port and hub labels', true], ['flow', 'Light pulses on roads', true]];
const TRUCKS = [['mixed', 'Blue and white'], ['boxBlue', 'Blue only'], ['box', 'White only']];
const DEFAULTS = { theme: 'mint', truckLook: 'mixed', roadCol: 'theme' }; SLIDERS.forEach((s) => { DEFAULTS[s[0]] = s[5]; }); TOGGLES.forEach((t) => { DEFAULTS[t[0]] = t[2]; });
const KEY = 'bidcars-map-studio';
const load = () => { try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEFAULTS); } };
let canSave = false;
const save = (s) => { if (!canSave) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: settings just don't persist */ } };

function ui() {
  return '<div class="st-frame"><aside class="st-info"><h2>Delivery &amp; pickup options</h2>' +
    '<p class="st-sub"><i class="sw sw--home"></i>Home delivery to your doorstep available in:</p>' +
    '<ul class="st-list st-list--home">' + HOME.map((n) => '<li><button type="button" data-country="' + esc(n) + '">' + esc(label(n)) + '</button></li>').join('') + '</ul>' +
    '<p class="st-sub"><i class="sw sw--eu"></i>The rest of the EU: in-person pickup from:</p>' +
    '<ul class="st-list st-list--pick">' + PORTS.map((p) => '<li><button type="button" data-place="' + esc(p[0]) + '"><i class="sw sw--port"></i>' + esc(p[0]) + '</button></li>').join('') + HUBS.map((p) => '<li><button type="button" data-place="' + esc(p[0]) + '"><i class="sw sw--hub"></i>' + esc(p[0]) + ' <small>(extra charge)</small></button></li>').join('') + '</ul>' + '<p class="st-hint">Pick a country or a port to see its routes. Drag the map to turn it.</p></aside>' +
    '<div class="st-stage"><div class="fl-gl"></div><div class="fl-labels" aria-hidden="true"></div>' +
    '<div class="st-topright"><div class="fl-seg" role="group" aria-label="Camera"><button type="button" data-cam="overview" aria-pressed="true">Overview</button><button type="button" data-cam="follow" aria-pressed="false">Follow a truck</button></div><button type="button" class="st-gear" aria-expanded="true" aria-controls="st-settings">Settings</button></div>' +
    '<div class="fl-glass st-read"><div class="fl-readout" aria-live="polite"></div></div>' +
    '<section class="st-settings" id="st-settings" aria-label="Map settings"><h3>Colour theme</h3><div class="st-themes" role="group" aria-label="Colour theme">' +
    THEMES.map((t) => '<button type="button" data-theme="' + t.id + '" title="' + esc(t.name) + '"><span style="background:' + hex(t.sea) + '"><i style="background:' + hex(t.home) + ';border-color:' + hex(t.hdr ? 0x00A868 : t.edgeHome) + '"></i><i style="background:' + hex(t.eu) + ';border-color:' + hex(t.hdr ? 0x2F74E8 : t.edgeEu) + '"></i></span>' + esc(t.name) + '</button>').join('') + '</div>' +
    '<h3>Trucks</h3><div class="st-pills" role="group" aria-label="Truck type">' + TRUCKS.map((t) => '<button type="button" data-look="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
    GROUPS.map((g, i) => (i ? '<h3>' + g[0] + '</h3>' : '') + (g[0] === 'Roads' ? '<div class="st-pills" role="group" aria-label="Road colour">' + ROADCOL.map((t) => '<button type="button" data-roadcol="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' : '') + g[1].map(slider).join('')).join('') +
    '<h3>Show</h3>' + TOGGLES.map((t) => '<label class="st-check"><input type="checkbox" data-toggle="' + t[0] + '"><span>' + t[1] + '</span></label>').join('') +
    '<div class="st-actions"><button type="button" data-act="copy">Copy settings</button><button type="button" data-act="reset">Reset</button></div><p class="st-note" aria-live="polite"></p></section></div></div>';
}
const slider = (s) => '<label class="st-slider"><span>' + s[1] + '<output data-out="' + s[0] + '"></output></span><input type="range" data-key="' + s[0] + '" min="' + s[2] + '" max="' + s[3] + '" step="' + s[4] + '"></label>';

async function build(root) {
  const tune = root.hasAttribute('data-settings'); /* the playground: settings panel, remembered in this browser */
  root.innerHTML = ui();
  canSave = tune;
  const S = tune ? load() : Object.assign({}, DEFAULTS);
  root.querySelector('.st-frame').classList.toggle('st-frame--fixed', !tune);
  const host = $('.fl-gl', root), labels = $('.fl-labels', root), stageEl = $('.st-stage', root), read = $('.fl-readout', root), frame = $('.st-frame', root), note = $('.st-note', root);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { host.innerHTML = '<p class="dv-error">3D needs WebGL, which this browser has switched off.</p>'; return; }
  const DPR = Math.min(1.75, window.devicePixelRatio || 1);
  renderer.setPixelRatio(DPR); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0xffffff, 30, 54);
  const pmrem = new THREE.PMREMGenerator(renderer), envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture; pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const hemi = new THREE.HemisphereLight(0xFFFFFF, 0xC9D6E4, 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xFFFFFF, 2.7); sun.position.set(-10, 18, 9); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -14, right: 16, top: 12, bottom: -11, near: 1, far: 70 }); sun.target.position.set(2, 0, -1.5); scene.add(sun, sun.target);
  /* faint wave lines, so open water reads as water and not as empty background */
  const wc = document.createElement('canvas'); wc.width = wc.height = 256; { const x = wc.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(70,110,160,.16)'; x.lineWidth = 1.6; x.lineCap = 'round';
    for (let row = 0; row < 8; row++) for (let i = 0; i < 4; i++) { const ox = i * 64 + (row % 2 ? 32 : 0), oy = row * 32 + 14; x.beginPath(); x.moveTo(ox + 6, oy); x.quadraticCurveTo(ox + 16, oy - 7, ox + 26, oy); x.quadraticCurveTo(ox + 36, oy + 7, ox + 46, oy); x.stroke(); } }
  const waveTex = new THREE.CanvasTexture(wc); waveTex.wrapS = waveTex.wrapT = THREE.RepeatWrapping; waveTex.repeat.set(90, 90); waveTex.colorSpace = THREE.SRGBColorSpace; waveTex.anisotropy = 8;
  const seaMat = new THREE.MeshStandardMaterial({ roughness: 0.92, map: waveTex }), sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), seaMat); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);

  /* ---- countries ---- */
  const HT = { home: 0.3, eu: 0.15, other: 0.07 };
  const raw = (await fetch(new URL('data/europe.json?v=2', import.meta.url)).then((r) => r.json())).filter((c) => c.name !== 'Greenland');
  const zoneMat = { home: new THREE.MeshStandardMaterial({ roughness: 0.78 }), eu: new THREE.MeshStandardMaterial({ roughness: 0.78 }), other: new THREE.MeshStandardMaterial({ roughness: 0.78 }) };
  const edgeMat = { home: new THREE.LineBasicMaterial({ toneMapped: false }), eu: new THREE.LineBasicMaterial({ toneMapped: false }), other: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9, toneMapped: false }) };
  const slabs = {}, lookup = [], land = new THREE.Group(); scene.add(land);
  raw.forEach((ct) => {
    const zone = zoneOf(ct.name), h = HT[zone], mat = zoneMat[zone].clone();
    const group = new THREE.Group(); group.userData = { name: ct.name, zone, mat };
    ct.polys.forEach((ring) => {
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9; ring.forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); lookup.push({ ring, box: [a, b, c, d], zone });
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map((p) => new THREE.Vector2(X(p[0]), p[1] - 50))), { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = zone !== 'other'; mesh.userData.country = group; group.add(mesh);
      group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring.map((p) => at(p[1], p[0], h + 0.006))), edgeMat[zone]));
    });
    slabs[ct.name] = group; land.add(group);
  });
  /* land height under a point, so roads and trucks can step down when they leave the delivery zone */
  const zoneAt = (x, z) => { const lon = x / 0.62 + 10, lat = 50 - z; for (const q of lookup) if (lon >= q.box[0] && lon <= q.box[1] && lat >= q.box[2] && lat <= q.box[3] && inRing(lon, lat, q.ring)) return q.zone; return null; };
  /* coloured halo on the water */
  const GW = 1024, gx0 = X(-16), gx1 = X(40), gz0 = Z(63), gz1 = Z(33), GH = Math.round(GW * (gz1 - gz0) / (gx1 - gx0));
  const gc = document.createElement('canvas'); gc.width = GW; gc.height = GH; const g2 = gc.getContext('2d'), glowTex = new THREE.CanvasTexture(gc); glowTex.colorSpace = THREE.SRGBColorSpace;
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, toneMapped: false }), glow = new THREE.Mesh(new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0), glowMat);
  glow.rotation.x = -Math.PI / 2; glow.position.set((gx0 + gx1) / 2, 0.008, (gz0 + gz1) / 2); scene.add(glow);
  const paintGlow = (T) => { g2.clearRect(0, 0, GW, GH);
    /* a pale band of shallow water along every coast */
    lookup.forEach((q) => { g2.shadowColor = 'rgba(255,255,255,.95)'; g2.shadowBlur = 9; g2.fillStyle = 'rgba(255,255,255,.9)'; g2.beginPath(); q.ring.forEach((p, i) => g2[i ? 'lineTo' : 'moveTo']((X(p[0]) - gx0) / (gx1 - gx0) * GW, (Z(p[1]) - gz0) / (gz1 - gz0) * GH)); g2.closePath(); g2.fill(); });
    lookup.forEach((q) => { if (q.zone === 'other') return; const col = q.zone === 'home' ? T.glowHome : T.glowEu; g2.shadowColor = col; g2.shadowBlur = q.zone === 'home' ? 34 : 22; g2.fillStyle = col; g2.beginPath(); q.ring.forEach((p, i) => g2[i ? 'lineTo' : 'moveTo']((X(p[0]) - gx0) / (gx1 - gx0) * GW, (Z(p[1]) - gz0) / (gz1 - gz0) * GH)); g2.closePath(); g2.fill(); }); glowTex.needsUpdate = true; };

  /* ---- roads ---- */
  const flowC = document.createElement('canvas'); flowC.width = 256; flowC.height = 8;
  const drawFlow = (len) => { const x = flowC.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0), a = clamp(1 - len, 0, 0.9); x.clearRect(0, 0, 256, 8); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(a, 'rgba(255,255,255,0)'); g.addColorStop(a + (1 - a) * 0.82, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 8); };
  drawFlow(0.45);
  const flowTex = new THREE.CanvasTexture(flowC); flowTex.wrapS = THREE.RepeatWrapping; flowTex.repeat.set(0.45, 1);
  const bedMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }), coreMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }), flowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xE9FFF6).multiplyScalar(2), map: flowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const roads = new THREE.Group(); scene.add(roads);
  const routes = ROUTES.map((r, i) => {
    const flat = new THREE.CatmullRomCurve3(r.via.map((p) => at(p[0], p[1], 0)), false, 'centripetal'), len = flat.getLength(), n = Math.max(24, Math.round(len * 14));
    /* zone under each sample, softened so the road ramps between heights instead of jumping */
    const pts = [], tans = [], zh = []; const p = new THREE.Vector3(), t = new THREE.Vector3();
    for (let k = 0; k <= n; k++) { flat.getPointAt(k / n, p); flat.getTangentAt(k / n, t); pts.push(p.clone()); tans.push(t.clone()); zh.push(HT[zoneAt(p.x, p.z) || 'eu']); }
    const soft = zh.map((_, k) => { let s = 0, c = 0; for (let j = -4; j <= 4; j++) { const q = zh[clamp(k + j, 0, n)]; s += q; c++; } return s / c; });
    const mk = (mat) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat.clone()); roads.add(m); return m; };
    return Object.assign({}, r, { i, flat, len, n, pts, tans, soft, bed: mk(bedMat), core: mk(coreMat), fl: mk(flowMat), ring: null, trucks: [] });
  });
  const strip = (r, half, lift) => { const pos = [], uv = [], idx = []; for (let k = 0; k <= r.n; k++) { const p = r.pts[k], t = r.tans[k], y = r.soft[k] * S.height + lift + r.i * 0.0004; pos.push(p.x + t.z * half, y, p.z - t.x * half, p.x - t.z * half, y, p.z + t.x * half); uv.push(k / r.n * r.len, 0, k / r.n * r.len, 1); if (k < r.n) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
  const yAt = (r, u) => { const f = clamp(u, 0, 1) * r.n, k = Math.min(r.n - 1, Math.floor(f)); return (r.soft[k] + (r.soft[k + 1] - r.soft[k]) * (f - k)) * S.height; };
  const endRing = new THREE.RingGeometry(0.075, 0.105, 36); endRing.rotateX(-Math.PI / 2);
  const ends = {}; routes.forEach((r) => { if (ends[r.to]) return; const m = new THREE.Mesh(endRing, coreMat.clone()); roads.add(m); ends[r.to] = { mesh: m, r }; });
  function layRoads() {
    routes.forEach((r) => { [[r.bed, 0.02 + 0.04 * S.bedW, 0.004], [r.core, 0.02, 0.008], [r.fl, 0.028 * S.pulseW, 0.011]].forEach((q) => { q[0].geometry.dispose(); q[0].geometry = strip(r, q[1] * S.road, q[2]); }); });
    Object.values(ends).forEach((e) => { e.mesh.position.copy(e.r.pts[e.r.n]).setY(yAt(e.r, 1) + 0.014); });
  }

  /* ---- fleet ---- */
  const matCache = {};
  const mats = (look) => matCache[look] || (matCache[look] = (() => { const m = truckMaterials(look); Object.values(m).flat().forEach((x) => { if (x && x.isMeshStandardMaterial) { x.envMap = envTex; x.envMapIntensity = (x.envMapIntensity || 1) * 0.55; } }); return m; })());
  /* soft contact shadow under each truck: a blurred dark patch that travels with it, nudged away from the sun */
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 128; { const x = sc.getContext('2d'); x.filter = 'blur(5px)'; x.fillStyle = '#000'; x.beginPath(); x.roundRect(12, 14, 40, 100, 10); x.fill(); if (!x.filter || x.filter === 'none') { const g = x.createRadialGradient(32, 64, 4, 32, 64, 46); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.clearRect(0, 0, 64, 128); x.fillStyle = g; x.fillRect(0, 0, 64, 128); } }
  const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, opacity: 0.45, color: 0x0C1A26 });
  const blob = (w, l, z) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, blobMat); m.position.set(0.06, 0.012, z); m.renderOrder = 2; return m; };
  let fleet = [];
  function buildFleet() {
    fleet.forEach((k) => { scene.remove(k.tractor, k.trailer); [k.tractor, k.trailer].forEach((g) => g.traverse((o) => { if (o.geometry) o.geometry.dispose(); })); });
    fleet = []; routes.forEach((r) => { r.trucks = []; });
    const looks = S.truckLook === 'boxBlue' || S.truckLook === 'box' ? [S.truckLook] : ['boxBlue', 'box'];
    let id = 0;
    routes.forEach((r, ri) => {
      const count = Math.max(1, Math.round(r.len / 5.5 * r.w * S.traffic));
      for (let i = 0; i < count; i++) {
        const look = looks[(ri + i) % looks.length], m = buildTruck(mats(look), look, { seed: ri * 3 + i, shadows: false });
        m.shade = blob(0.62, 1.9, -0.2); m.trailer.add(m.shade); /* one soft patch under the whole truck instead of a hard cast shadow */
        scene.add(m.tractor, m.trailer);
        /* every truck starts somewhere along its own route, heading away from the port; the traffic rules below sort out the spacing */
        /* start somewhere along its own route where there is room; if the road is full, wait at the port for a slot */
        const k = Object.assign(m, { id: id++, route: r, d: 0, v: 0, wait: 0, on: false, cruise: 0.9 + Math.random() * 0.2, pos: new THREE.Vector3(), hx: 0, hz: 1, bob: Math.random() * 6 });
        const room = 1.39 * S.truck * 2.4, spot = new THREE.Vector3(), dir = new THREE.Vector3();
        for (let tries = 0; tries < 14 && !k.on; tries++) {
          const d = (0.06 + 0.88 * Math.random()) * r.len; r.flat.getPointAt(d / r.len, spot);
          if (fleet.every((o) => !o.on || Math.hypot(o.pos.x - spot.x, o.pos.z - spot.z) > room)) { r.flat.getTangentAt(d / r.len, dir); k.d = d; k.pos.copy(spot); k.hx = dir.x; k.hz = dir.z; k.on = true; }
        }
        if (!k.on) k.wait = 0.5 + Math.random() * 6;
        r.trucks.push(k); fleet.push(k);
      }
    });
    root.fleet = fleet; /* handy for inspecting the traffic from the console */
    root.probe = (lon, lat) => { const x = X(lon), z = Z(lat), down = new THREE.Raycaster(new THREE.Vector3(x, 50, z), new THREE.Vector3(0, -1, 0)); const hit = down.intersectObjects(Object.values(slabs), true).find((h) => h.object.userData.country); return [hit ? hit.object.userData.country.userData.zone : 'sea', zoneAt(x, z) || 'sea']; };
  }

  /* ---- pins and labels ---- */
  const portMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 }), hubMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 });
  const pins = [], tags = [];
  const tag = (text, pos, cls, base) => { const el = document.createElement('span'); el.className = 'fl-tag ' + cls; el.textContent = text; labels.appendChild(el); const g = { el, pos, base, y0: pos.y - base, kind: cls.indexOf('country') !== -1 ? 'C' : 'P', pri: cls.indexOf('port') !== -1 ? 0 : cls.indexOf('hub') !== -1 ? 1 : cls.indexOf('--home') !== -1 ? 2 : cls.indexOf('--eu') !== -1 ? 3 : 4, ox: 0, oy: 0, shown: true }; tags.push(g); return el; };
  const pin = (p, hub) => { const base = hub ? HT.home : HT.eu, m = hub ? hubMat : portMat; const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), m), head = new THREE.Mesh(hub ? new THREE.BoxGeometry(0.13, 0.13, 0.13) : new THREE.SphereGeometry(0.085, 24, 18), m); stem.castShadow = head.castShadow = true; if (hub) head.rotation.y = 0.78; scene.add(stem, head); pins.push({ p, base, stem, head, name: p[0] }); tag(p[0], at(p[1], p[2], base + 0.82), hub ? 'fl-tag--hub' : 'fl-tag--port', base); };
  PORTS.forEach((p) => pin(p, false)); HUBS.forEach((p) => pin(p, true));
  const NAME_AT = { Poland: [52.9, 20.4], Austria: [47.45, 14.3], Belgium: [50.45, 4.9], Czechia: [49.5, 15.4], Denmark: [56.1, 9.3], Germany: [50.4, 10.2], Luxembourg: [49.85, 6.6], Netherlands: [52.75, 6.1], Slovakia: [48.75, 19.6], France: [46.7, 2.4], Spain: [40.3, -3.6], Portugal: [39.7, -8.1], Italy: [43.0, 12.4], Ireland: [53.2, -8.0], Sweden: [59.2, 15.0], Hungary: [47.1, 19.4], Romania: [45.9, 24.9], Bulgaria: [42.7, 25.3], Greece: [39.6, 21.9], Croatia: [45.5, 16.3], Lithuania: [55.4, 24.4], Latvia: [56.9, 25.2], Estonia: [58.7, 25.6],
    Norway: [60.6, 8.6], 'United Kingdom': [52.8, -1.6], Switzerland: [46.8, 8.2], Ukraine: [49.3, 31.2], Belarus: [53.6, 27.9], Serbia: [44.1, 20.9], Finland: [62.3, 26.0] };
  const nameTags = {}; Object.keys(NAME_AT).forEach((n) => { const z = zoneOf(n); nameTags[n] = tag(label(n), at(NAME_AT[n][0], NAME_AT[n][1], HT[z] + 0.03), 'fl-tag--country fl-tag--' + z, HT[z]); });

  /* ---- post-processing ---- */
  const composer = new EffectComposer(renderer); composer.setPixelRatio(DPR); composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.55, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass());

  /* ---- applying settings ---- */
  let T = THEMES[0];
  function applyTheme() {
    T = THEMES.filter((t) => t.id === S.theme)[0] || THEMES[0];
    const k = T.hdr ? 1.9 : 1;
    /* the haze at the horizon is the colour of the sea itself, so water runs to the edge of the view instead of fading to white */
    const haze = new THREE.Color(T.sea).lerp(new THREE.Color(0xFFFFFF), 0.1); scene.background.copy(haze); scene.fog.color.copy(haze); seaMat.color.setHex(T.sea); sun.color.setHex(T.sun);
    Object.values(slabs).forEach((g) => { g.userData.base = new THREE.Color(T[g.userData.zone]); });
    edgeMat.home.color.setHex(T.edgeHome).multiplyScalar(k); edgeMat.eu.color.setHex(T.edgeEu).multiplyScalar(T.hdr ? 1.55 : 1); edgeMat.other.color.setHex(T.other).offsetHSL(0, 0.05, -0.3); edgeMat.other.opacity = 1; /* neighbours get a clearly darker outline */
    applyRoads();
    portMat.color.setHex(T.port); portMat.emissive.setHex(T.port); portMat.emissiveIntensity = 0.25; hubMat.color.setHex(T.hub); hubMat.emissive.setHex(T.hub); hubMat.emissiveIntensity = 0.25;
    paintGlow(T);
    const css = { '--z-home': hex(T.home), '--z-home-edge': hex(T.hdr ? 0x00A868 : T.edgeHome), '--z-eu': hex(T.eu), '--z-eu-edge': hex(T.hdr ? 0x2F74E8 : T.edgeEu), '--z-port': hex(T.port), '--z-hub': hex(T.hub), '--z-route': hex(T.hdr || T.core === 0xFFFFFF ? T.road : T.core), '--z-text': T.text, '--z-text-eu': T.textEu };
    Object.keys(css).forEach((n) => frame.style.setProperty(n, css[n]));
    $$('[data-theme]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-theme') === T.id)));
    applyLook(); paint();
  }
  let flowLen = 0.45, flowOff = 0, flowT = 0;
  function applyRoads() {
    const c = ROADHEX[S.roadCol], k = (T.hdr ? 2.2 : 1.12) * Math.max(0.35, S.lineOp);
    routes.forEach((r) => { r.bed.material.color.setHex(c ? c[0] : T.road); r.core.material.color.setHex(c ? c[1] : T.core).multiplyScalar(k); r.core.material.opacity = (r.dim ? 0.12 : 1) * Math.min(1, S.lineOp); r.bed.material.opacity = (r.dim ? 0.25 : 1) * S.bedOp; r.bed.visible = S.bedOp > 0.005 && S.bedW > 0.01; r.fl.material.color.setHex(S.roadCol === 'dark' ? 0x9FB4C8 : 0xE9FFF6).multiplyScalar(2 * S.pulseB); r.fl.visible = S.flow && !r.dim && S.pulseB > 0.01; });
    Object.values(ends).forEach((e) => { e.mesh.material.color.setHex(c ? c[1] : T.core).multiplyScalar(k); e.mesh.visible = S.ring > 0.02 && routes.some((r) => r.to === e.r.to && !r.dim); });
    flowTex.repeat.x = S.pulseN; if (flowLen !== S.pulseLen) { flowLen = S.pulseLen; drawFlow(flowLen); flowTex.needsUpdate = true; }
    $$('[data-roadcol]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-roadcol') === S.roadCol)));
  }
  function applyLook() {
    bloom.strength = (T.hdr ? 0.75 : 0.32) * S.glow; bloom.radius = T.hdr ? 0.7 : 0.55; bloom.threshold = T.hdr ? 0.98 : 1.0;
    glowMat.opacity = Math.min(1, S.halo); glow.visible = S.halo > 0.01;
    sun.intensity = 2.7 * (0.55 + 0.45 * Math.min(1, S.shadow)); hemi.intensity = 1.15 + 0.5 * (1 - Math.min(1, S.shadow)); sun.castShadow = S.shadow > 0.02; sun.shadow.intensity = Math.min(1, S.shadow);
    applyRoads();
    blobMat.opacity = Math.min(0.9, 0.56 * S.shadow);
    labels.classList.toggle('no-c', !S.labelsC); labels.classList.toggle('no-p', !S.labelsP);
  }
  function applyHeight() {
    land.scale.y = S.height;
    pins.forEach((q) => { const y = q.base * S.height; q.stem.position.copy(at(q.p[1], q.p[2], y + 0.25)); q.head.position.copy(at(q.p[1], q.p[2], y + 0.55)); });
    tags.forEach((g) => { g.pos.y = g.base * S.height + g.y0; });
    layRoads();
  }
  function syncControls() {
    $$('[data-key]', root).forEach((i) => { const k = i.getAttribute('data-key'); i.value = S[k]; i.style.setProperty('--p', ((S[k] - i.min) / (i.max - i.min) * 100) + '%'); $('[data-out="' + k + '"]', root).textContent = (+S[k]).toFixed(2).replace(/\.?0+$/, '') || '0'; });
    $$('[data-toggle]', root).forEach((i) => { i.checked = !!S[i.getAttribute('data-toggle')]; });
    $$('[data-look]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-look') === S.truckLook)));
  }

  /* ---- camera and picking ---- */
  const HOMEVIEW = new THREE.Vector3(2.6, 0, -1.5);
  const cam = { az: -0.3, dist: 27, baseDist: 27, target: HOMEVIEW.clone(), goal: HOMEVIEW.clone(), goalDist: 27, userAz: 0, follow: null, since: 0 };
  let focus = null, hover = null, drag = null, clock = 0, loop = null, W = 1, Hh = 1;
  const kick = () => { if (loop) loop.kick(); };
  const size = () => { W = host.clientWidth; Hh = host.clientHeight; if (!W || !Hh) return; renderer.setSize(W, Hh, false); composer.setSize(W, Hh); camera.aspect = W / Hh; camera.updateProjectionMatrix(); cam.baseDist = clamp(27 * (1.55 / Math.max(0.55, W / Hh)), 23, W < 520 ? 36 : 50); /* on a phone stay close to the delivery area and let the far countries run off the sides */ kick(); };
  const dom = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const countryAt = (e) => { const r = dom.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(Object.values(slabs), true).find((h) => h.object.userData.country); return hit ? hit.object.userData.country.userData.name : null; };
  dom.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: cam.userAz, tilt: S.tilt, moved: false }; dom.setPointerCapture(e.pointerId); stageEl.classList.add('is-dragging'); });
  dom.addEventListener('pointermove', (e) => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; cam.userAz = drag.az - dx * 0.006; S.tilt = clamp(drag.tilt - dy * 0.004, 0.15, 1.3); syncControls(); kick(); }
    else setHover(countryAt(e));
  });
  dom.addEventListener('pointerup', (e) => { const click = drag && !drag.moved; if (drag && drag.moved) save(S); drag = null; stageEl.classList.remove('is-dragging'); if (click && !cam.follow) { const n = countryAt(e); setFocus(n && zoneOf(n) === 'home' ? { country: n } : null); } });
  dom.addEventListener('pointercancel', () => { drag = null; stageEl.classList.remove('is-dragging'); });
  dom.addEventListener('pointerleave', () => setHover(null));
  dom.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); S.zoom = clamp(S.zoom * (e.deltaY > 0 ? 0.95 : 1.05), 0.5, 1.8); syncControls(); save(S); kick(); }, { passive: false });
  const portsFor = (country) => Array.from(new Set(routes.filter((r) => r.country === country).map((r) => r.from.replace(/, [A-Z]{2}$/, ''))));
  const describe = (name) => { const z = zoneOf(name); return z === 'home' ? '<i class="sw sw--home"></i><b>' + esc(label(name)) + '</b><span>Home delivery · trucks from ' + esc(portsFor(name).join(', ')) + '</span>' : z === 'eu' ? '<i class="sw sw--eu"></i><b>' + esc(label(name)) + '</b><span>Pickup · collect at one of 4 ports or 2 hubs</span>' : '<i class="sw sw--none"></i><b>' + esc(name) + '</b><span>Not in our delivery area yet</span>'; };
  const matches = (r) => !focus || (focus.country ? r.country === focus.country : r.from === focus.place || r.to === focus.place.replace(/, [A-Z]{2}$/, ''));
  function paint() {
    Object.values(slabs).forEach((g) => { const u = g.userData, hot = u.name === hover || (focus && focus.country === u.name); u.mat.color.copy(u.base); if (hot && u.zone !== 'other') u.mat.color.offsetHSL(0, 0.12, -0.07); });
    routes.forEach((r) => { r.dim = !matches(r); }); applyRoads();
    Object.values(ends).forEach((e) => { e.mesh.visible = routes.some((r) => r.to === e.r.to && !r.dim); });
    Object.keys(nameTags).forEach((n) => nameTags[n].classList.toggle('is-hot', n === hover || (focus && focus.country === n)));
    $$('button[data-country]', root).forEach((b) => b.setAttribute('aria-pressed', String(!!focus && focus.country === b.getAttribute('data-country'))));
    $$('button[data-place]', root).forEach((b) => b.setAttribute('aria-pressed', String(!!focus && focus.place === b.getAttribute('data-place'))));
    if (!cam.follow) { const n = hover || (focus && focus.country); read.innerHTML = n ? describe(n) : focus && focus.place ? '<i class="sw sw--port"></i><b>' + esc(focus.place) + '</b><span>' + routes.filter(matches).length + ' truck routes use this location</span>' : '<span class="fl-readout__idle">Point at a country to see how your car gets there</span>'; }
  }
  function setHover(name) { if (name === hover) return; hover = name; dom.style.cursor = name && zoneOf(name) === 'home' ? 'pointer' : ''; paint(); kick(); }
  function setFocus(f) {
    focus = f && focus && f.country === focus.country && f.place === focus.place ? null : f;
    if (focus) { const box = new THREE.Box3(); routes.filter(matches).forEach((r) => r.pts.forEach((p) => box.expandByPoint(p))); if (!box.isEmpty()) { box.getCenter(cam.goal).setY(0); cam.goalDist = clamp(box.getSize(new THREE.Vector3()).length() * 1.25 + 7, 11, cam.baseDist); } }
    else { cam.goal.copy(HOMEVIEW); cam.goalDist = cam.baseDist; }
    paint(); kick();
  }
  const lead = (r) => r.trucks.filter((t) => t.on && !t.wait).sort((a, b) => a.d - b.d)[0] || r.trucks[0];
  function setFollow(truck) { cam.follow = truck; cam.since = clock; if (truck) focus = null; $$('[data-cam]', root).forEach((b) => b.setAttribute('aria-pressed', String((b.getAttribute('data-cam') === 'follow') === !!truck))); if (!truck) { cam.goal.copy(HOMEVIEW); cam.goalDist = cam.baseDist; } paint(); kick(); }

  /* ---- controls ---- */
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-country')) { if (cam.follow) setFollow(null); setFocus({ country: b.getAttribute('data-country') }); }
    else if (b.hasAttribute('data-place')) { if (cam.follow) setFollow(null); setFocus({ place: b.getAttribute('data-place') }); }
    else if (b.hasAttribute('data-cam')) setFollow(b.getAttribute('data-cam') === 'follow' ? lead(routes[0]) : null);
    else if (b.hasAttribute('data-theme')) { S.theme = b.getAttribute('data-theme'); applyTheme(); save(S); kick(); }
    else if (b.hasAttribute('data-roadcol')) { S.roadCol = b.getAttribute('data-roadcol'); applyRoads(); save(S); kick(); }
    else if (b.hasAttribute('data-look')) { S.truckLook = b.getAttribute('data-look'); buildFleet(); syncControls(); save(S); kick(); }
    else if (b.classList.contains('st-gear')) { const open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); $('.st-settings', root).hidden = !open; }
    else if (b.getAttribute('data-act') === 'reset') { Object.assign(S, DEFAULTS); cam.userAz = 0; syncControls(); applyTheme(); applyHeight(); buildFleet(); save(S); note.textContent = 'Back to the defaults.'; kick(); }
    else if (b.getAttribute('data-act') === 'copy') { const text = JSON.stringify(S, null, 1); (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { note.textContent = 'Copied. Paste it into the chat and I will make it the default.'; }, () => { note.textContent = text; }); }
  });
  let fleetTimer = 0;
  root.addEventListener('input', (e) => {
    const i = e.target;
    if (i.hasAttribute('data-key')) { const k = i.getAttribute('data-key'); S[k] = +i.value; syncControls(); if (k === 'height' || k === 'road' || k === 'bedW' || k === 'pulseW') applyHeight(); if (k === 'traffic') { clearTimeout(fleetTimer); fleetTimer = setTimeout(() => { buildFleet(); kick(); }, 180); } applyLook(); }
    else if (i.hasAttribute('data-toggle')) { S[i.getAttribute('data-toggle')] = i.checked; applyLook(); }
    else return;
    save(S); kick();
  });

  /* ---- frame loop ---- */
  const p = new THREE.Vector3(), tan = new THREE.Vector3(), q = new THREE.Vector3(), v = new THREE.Vector3();
  const drive = (s) => { const a = 0.07; if (s < a) return [s * s / (2 * a) / (1 - a), s / a, false]; if (s > 1 - a) { const r = 1 - s; return [1 - r * r / (2 * a) / (1 - a), r / a, true]; } return [(s - a / 2) / (1 - a), 1, false]; };
  loop = animate(host, (t, dt) => {
    clock = t; flowOff += (t - flowT) * 0.55 * S.pulseV; flowT = t; flowTex.offset.x = -flowOff;
    const SC = S.truck, LEN = 1.39 * SC, GAP = LEN * 1.15, SOFT = LEN * 1.7, step = Math.min(dt, 0.05);
    /* Traffic. All trucks drive one way, from a port to their destination. Each looks at the trucks close ahead of it,
       on its own road or one merging into it, and eases off so there is always a gap; at a merge the one behind gives way. */
    for (const k of fleet) {
      const r = k.route;
      if (k.wait > 0) { /* parked out of sight at the port until its departure time and the exit is clear */
        k.wait -= step * Math.max(0.2, S.speed); k.tractor.visible = k.trailer.visible = false; k.on = false;
        if (k.wait <= 0) { const sx = r.pts[0].x, sz = r.pts[0].z; if (fleet.some((o) => o !== k && o.on && Math.hypot(o.pos.x - sx, o.pos.z - sz) < GAP + SOFT * 0.45)) k.wait = 0.4; else { k.d = 0; k.v = 0; k.pos.set(sx, 0, sz); k.on = true; } }
        if (!k.on) continue;
      }
      let limit = 1;
      for (const o of fleet) {
        if (o === k || !o.on) continue;
        const dx = o.pos.x - k.pos.x, dz = o.pos.z - k.pos.z, dist = Math.hypot(dx, dz); if (dist > GAP + SOFT || dist < 1e-6) continue;
        const ahead = (dx * k.hx + dz * k.hz) / dist, same = o.hx * k.hx + o.hz * k.hz; if ((ahead < 0.35 && dist > LEN * 0.5) || same < 0.2) continue;
        const mutual = (-dx * o.hx - dz * o.hz) / dist > 0.35; if ((mutual || dist < LEN * 0.5) && k.id < o.id) continue; /* side by side at a merge: the lower number goes first */
        limit = Math.min(limit, clamp((dist - GAP) / SOFT, 0, 1));
      }
      const toEnd = r.len - k.d, target = 0.62 * S.speed * k.cruise * limit * clamp(toEnd / (LEN * 1.6) + 0.12, 0.12, 1);
      const braking = target < k.v - 0.002;
      k.v += clamp(target - k.v, -1.6 * step, 0.5 * step); k.v = Math.max(0, k.v); k.d += k.v * step;
      if (k.d >= r.len) { k.wait = 1.5 + Math.random() * 5; k.on = false; k.tractor.visible = k.trailer.visible = false; continue; }
      const u = k.d / r.len, show = !r.dim; k.tractor.visible = k.trailer.visible = show;
      r.flat.getPointAt(u, p); r.flat.getTangentAt(u, tan); k.hx = tan.x; k.hz = tan.z;
      const pop = clamp(Math.min(k.d, toEnd) / (LEN * 0.6), 0, 1) * SC; k.tractor.scale.setScalar(pop); k.trailer.scale.setScalar(pop);
      p.y = yAt(r, u) + 0.012 + Math.sin(t * 11 + k.bob) * 0.003 * SC * Math.min(1, k.v * 2);
      const ub = clamp(u - (k.trailerLen * SC) / r.len, 0, 1); r.flat.getPointAt(ub, q); q.y = yAt(r, ub) + 0.012;
      k.tractor.position.copy(p); k.tractor.lookAt(p.x + tan.x, p.y + (p.y - q.y) * 0.5, p.z + tan.z);
      k.trailer.position.copy(p); k.trailer.lookAt(p.x + (p.x - q.x), p.y + (p.y - q.y), p.z + (p.z - q.z));
      /* slide the patch away from the sun: the offset is fixed on the ground, so turn it into the trailer's own axes */
      const fx = p.x - q.x, fz = p.z - q.z, fl = Math.hypot(fx, fz) || 1, ox = 0.17, oz = -0.13; k.shade.position.x = (ox * (-fz) + oz * fx) / fl * -1; k.shade.position.z = -0.2 + (ox * fx + oz * fz) / fl;
      k.tail.color.setRGB(braking ? 3.2 : 1.1, braking ? 0.25 : 0.12, 0.08); k.pos.copy(p);
    }
    let ei = 0; Object.values(ends).forEach((e) => { e.mesh.scale.setScalar((1 + 0.25 * Math.sin(t * 2.4 + ei++)) * Math.max(0.6, S.road) * S.ring); });
    if (cam.follow) {
      if (!cam.follow.on || cam.follow.route.dim || t - cam.since > 14) { cam.follow = lead(routes[(routes.indexOf(cam.follow.route) + 1) % routes.length]); cam.since = t; }
      cam.goal.copy(cam.follow.pos).setY(0); cam.goalDist = 4.6 * Math.max(0.6, S.truck / 0.4);
      read.innerHTML = '<i class="sw sw--route"></i><b>' + esc(cam.follow.route.from.replace(/, [A-Z]{2}$/, '')) + ' → ' + esc(cam.follow.route.to) + '</b><span>Home delivery in ' + esc(label(cam.follow.route.country)) + '</span>';
    } else if (!focus) cam.goalDist = cam.baseDist;
    const kk = 1 - Math.pow(0.0015, dt || 0.016); cam.target.lerp(cam.goal, kk); cam.dist += (cam.goalDist - cam.dist) * kk;
    const dist = cam.dist / (cam.follow ? 1 : S.zoom), az = cam.az + cam.userAz + (loop.still ? 0 : Math.sin(t * 0.11) * 0.16 * S.spin + (cam.follow ? t * 0.06 : 0)), pol = clamp(S.tilt + (cam.follow ? 0.28 : 0), 0.15, 1.33);
    camera.position.set(cam.target.x + dist * Math.sin(pol) * Math.sin(az), dist * Math.cos(pol), cam.target.z + dist * Math.sin(pol) * Math.cos(az)); camera.lookAt(cam.target.x, 0.15, cam.target.z);
    scene.fog.near = dist * 1.5; scene.fog.far = dist * 3.4; /* haze starts well behind the map at any zoom */
    composer.render();
    /* labels: pins first, then countries; a pill that would sit on another pill steps aside, a country name that would sit under anything fades out */
    if (!tags.sorted) { tags.sorted = tags.slice().sort((a, b) => a.pri - b.pri); }
    const placed = [], hit = (x, y, w, h, pad) => placed.some((b) => Math.abs(x - b.x) < (w + b.w) / 2 + pad && Math.abs(y - b.y) < (h + b.h) / 2 + pad);
    tags.sorted.forEach((g) => {
      v.copy(g.pos).project(camera); const on = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02; g.el.style.display = on ? '' : 'none'; if (!on) return;
      if (!g.w) { g.w = g.el.offsetWidth; g.h = g.el.offsetHeight; } if (!g.w) return;
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * Hh; let tx = 0, ty = 0, show = true;
      if (g.kind === 'P') { const c = [[0, 0], [0, -g.h - 4], [g.w * 0.6, -g.h * 0.6], [-g.w * 0.6, -g.h * 0.6], [0, -2 * g.h - 8], [g.w * 0.7, 0], [-g.w * 0.7, 0], [0, g.h + 4]]; const k = c.find((o) => !hit(x + o[0], y + o[1], g.w, g.h, 3)) || c[0]; tx = k[0]; ty = k[1]; }
      else show = !hit(x, y, g.w, g.h, g.shown ? 2 : 8) || g.el.classList.contains('is-hot');
      g.ox += (tx - g.ox) * 0.18; g.oy += (ty - g.oy) * 0.18; g.shown = show; g.el.style.opacity = show ? '' : '0';
      if (show) placed.push({ x: x + tx, y: y + ty, w: g.w, h: g.h });
      g.el.style.transform = 'translate(-50%,-50%) translate(' + (x + g.ox).toFixed(1) + 'px,' + (y + g.oy).toFixed(1) + 'px)';
    });
    labels.classList.toggle('is-near', dist < 12);
  });

  syncControls(); applyTheme(); applyHeight(); buildFleet();
  new ResizeObserver(size).observe(host); size();
}

export function mount(el) {
  if (!el || el.dataset.mapReady) return; el.dataset.mapReady = '1';
  build(el).catch((err) => { el.innerHTML = '<p class="dv-error">The map could not load: ' + esc(err.message) + '</p>'; console.error(err); });
}
document.querySelectorAll('[data-delivery-map][data-settings]').forEach(mount);
