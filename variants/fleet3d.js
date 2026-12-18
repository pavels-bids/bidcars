/* 3D delivery map, second round: six layouts built on the night version. Preview only. */
import * as THREE from 'three';
import { EffectComposer } from '../map/vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../map/vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../map/vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../map/vendor/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from '../map/vendor/jsm/environments/RoomEnvironment.js';
import { HOME, PORTS, HUBS, DEST, zoneOf, label, loadEurope, animate, esc, clamp } from './delivery-common.js';
import { truckMaterials, buildTruck } from './fleet-truck.js';

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const X = (lon) => (lon - 10) * 0.62, Z = (lat) => -(lat - 50);
const at = (lat, lon, y) => new THREE.Vector3(X(lon), y || 0, Z(lat));
const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

/* Road corridors from Rotterdam, as [lat, lon] waypoints along the main motorways. Illustrative, not turn-by-turn. */
const C = { rtm: [51.92, 4.3], utr: [52.09, 5.12], arn: [51.98, 5.91], osn: [52.28, 8.05], han: [52.37, 9.73], mag: [52.13, 11.63], ber: [52.52, 13.4], poz: [52.41, 16.93], lodz: [51.76, 19.46],
  ant: [51.22, 4.4], bru: [50.85, 4.35], nam: [50.47, 4.87], ein: [51.44, 5.47], col: [50.94, 6.96], fra: [50.11, 8.68], nur: [49.45, 11.08], plz: [49.75, 13.38], reg: [49.01, 12.1], pas: [48.57, 13.43], lin: [48.31, 14.29], vie: [48.21, 16.37],
  bre: [53.08, 8.8], ham: [53.55, 9.99], kol: [55.49, 9.47], ode: [55.4, 10.39] };
export const ROADS = {
  Netherlands: [C.rtm, [52.12, 4.62], DEST.Netherlands.slice(1)],
  Belgium: [C.rtm, C.ant, C.bru],
  Luxembourg: [C.rtm, C.ant, C.bru, C.nam, DEST.Luxembourg.slice(1)],
  Germany: [C.rtm, C.utr, C.arn, C.osn, C.han, C.mag, C.ber],
  Poland: [C.rtm, C.utr, C.arn, C.osn, C.han, C.mag, C.ber, C.poz, C.lodz, DEST.Poland.slice(1)],
  Denmark: [C.rtm, C.utr, C.arn, C.osn, C.bre, C.ham, C.kol, C.ode, DEST.Denmark.slice(1)],
  Czechia: [C.rtm, C.ein, C.col, C.fra, C.nur, C.plz, DEST.Czechia.slice(1)],
  Austria: [C.rtm, C.ein, C.col, C.fra, C.nur, C.reg, C.pas, C.lin, C.vie],
  Slovakia: [C.rtm, C.ein, C.col, C.fra, C.nur, C.reg, C.pas, C.lin, C.vie, DEST.Slovakia.slice(1)]
};
const NAME_AT = { Poland: [52.0, 19.6], Austria: [47.45, 14.3], Belgium: [50.55, 4.6], Czechia: [49.75, 15.6], Denmark: [56.1, 9.3], Germany: [51.0, 10.2], Luxembourg: [49.75, 6.1], Netherlands: [52.6, 5.9], Slovakia: [48.75, 19.6],
  France: [46.7, 2.4], Spain: [40.3, -3.6], Portugal: [39.7, -8.1], Italy: [43.0, 12.4], Ireland: [53.2, -8.0], Sweden: [59.2, 15.0], Hungary: [47.1, 19.4], Romania: [45.9, 24.9], Bulgaria: [42.7, 25.3], Greece: [39.6, 21.9], Croatia: [45.5, 16.3], Lithuania: [55.3, 23.9], Latvia: [56.9, 25.2], Estonia: [58.7, 25.6] };

const THEMES = {
  light: { dark: false, bg: 0xEDF1F6, sea: 0xE4EAF2, fog: [0xEDF1F6, 30, 52], tone: THREE.NoToneMapping, exposure: 1, bloom: [0.32, 0.55, 1.0],
    zone: { home: 0xA6E8CA, eu: 0xB4D2F6, other: 0xD9DFE7 }, height: { home: 0.3, eu: 0.15, other: 0.07 },
    edge: { home: new THREE.Color(0x00A868), eu: new THREE.Color(0x2F8CFF), other: new THREE.Color(0xFFFFFF) }, glow: { home: 'rgba(0,214,134,.85)', eu: 'rgba(58,140,255,.42)' }, glowBlend: THREE.NormalBlending,
    road: 0x00935C, core: hdr(0x00C781, 1.12), flow: hdr(0xE9FFF6, 2.0), port: 0x1C6FD1, hub: 0xE79A2B, hemi: [0xFFFFFF, 0xC9D6E4, 1.15], sun: [0xFFFFFF, 2.7, [-10, 18, 9]], env: 0.55 },
  /* daylight, but tuned so glow still shows: mid-tone land and water, over-bright outlines and thin routes */
  day: { dark: false, bg: 0xD9E3EE, sea: 0xCFDBE8, fog: [0xD9E3EE, 30, 52], tone: THREE.NoToneMapping, exposure: 1, bloom: [0.75, 0.7, 0.98], roadW: [0.034, 0.0085, 0.016],
    zone: { home: 0x86D9B2, eu: 0x97BFEE, other: 0xC4CEDA }, height: { home: 0.3, eu: 0.15, other: 0.07 },
    edge: { home: hdr(0x8CFFD0, 1.9), eu: hdr(0xA8D4FF, 1.55), other: new THREE.Color(0xE9EEF4) }, glow: { home: 'rgba(0,224,140,.9)', eu: 'rgba(70,150,255,.5)' }, glowBlend: THREE.NormalBlending,
    road: 0x00A86B, core: hdr(0xC4FFE6, 2.2), flow: hdr(0xFFFFFF, 2.6), port: 0x1C6FD1, hub: 0xE79A2B, hemi: [0xFFFFFF, 0xB9C8D9, 1.1], sun: [0xFFFFFF, 2.5, [-10, 18, 9]], env: 0.55 },
  blueprint: { dark: false, bg: 0xF7F9FC, sea: 0xF7F9FC, grid: [0xDCE4EE, 0xEAEFF5], fog: [0xF7F9FC, 34, 60], tone: THREE.NoToneMapping, exposure: 1, bloom: [0.22, 0.5, 1.0],
    zone: { home: 0xE2F9EE, eu: 0xE6F0FE, other: 0xFFFFFF }, height: { home: 0.26, eu: 0.13, other: 0.05 },
    edge: { home: new THREE.Color(0x00A868), eu: new THREE.Color(0x2F7FEA), other: new THREE.Color(0xBAC5D2) }, glow: { home: 'rgba(0,190,120,.38)', eu: 'rgba(58,130,240,.22)' }, glowBlend: THREE.NormalBlending,
    road: 0x12B886, core: hdr(0x00B873, 1.1), flow: hdr(0xFFFFFF, 1.8), port: 0x2F7FEA, hub: 0xE79A2B, hemi: [0xFFFFFF, 0xDDE5EE, 1.35], sun: [0xFFFFFF, 2.0, [-8, 20, 6]], env: 0.4 },
  golden: { dark: false, bg: 0xF3F1EE, sea: 0xEEF2F6, fog: [0xF3F1EE, 30, 52], tone: THREE.NoToneMapping, exposure: 1, bloom: [0.36, 0.6, 1.0],
    zone: { home: 0xA4E6C6, eu: 0xA9CBF6, other: 0xE9DCC8 }, height: { home: 0.32, eu: 0.16, other: 0.08 },
    edge: { home: new THREE.Color(0x00A868), eu: new THREE.Color(0x2F8CFF), other: new THREE.Color(0xFFF7EA) }, glow: { home: 'rgba(0,205,125,.75)', eu: 'rgba(58,140,255,.4)' }, glowBlend: THREE.NormalBlending,
    road: 0x00935C, core: hdr(0x00C781, 1.12), flow: hdr(0xFFF6D8, 2.1), port: 0x1C6FD1, hub: 0xD9822B, hemi: [0xFFFFFF, 0xD3DAE4, 1.9], sun: [0xFFDDB8, 2.2, [-16, 8.5, 6]], env: 0.5 },
  night: { dark: true, bg: 0x0A1119, sea: 0x0C1520, grid: [0x1D2B3C, 0x131E2C], fog: [0x0A1119, 28, 50], tone: THREE.ACESFilmicToneMapping, exposure: 1.1, bloom: [0.42, 0.5, 0.62],
    zone: { home: 0x103A2F, eu: 0x14283E, other: 0x131B26 }, height: { home: 0.3, eu: 0.15, other: 0.07 },
    edge: { home: hdr(0x3DDC97, 1.5), eu: hdr(0x4FA8F5, 1.25), other: new THREE.Color(0x2C3A4C) }, glow: { home: 'rgba(40,230,150,.4)', eu: 'rgba(70,150,255,.3)' }, glowBlend: THREE.AdditiveBlending,
    road: 0x1E8F68, core: hdr(0x3DDC97, 1.5), flow: hdr(0xCFFFE9, 1.9), port: 0x6FC0FA, hub: 0xF0BE5A, hemi: [0x8FB4E0, 0x0A1119, 0.8], sun: [0x9CC4FF, 1.2, [-9, 16, 8]], env: 0.35 }
};

const VARIANTS = {
  a: { theme: 'light', layout: 'left', truck: ['carrier'] },
  b: { theme: 'light', layout: 'hud', truck: ['boxBlue'] },
  c: { theme: 'blueprint', layout: 'right', truck: ['clay'], ortho: true },
  d: { theme: 'night', layout: 'night', truck: ['graphite'], lights: true },
  e: { theme: 'golden', layout: 'top', truck: ['box'] },
  f: { theme: 'light', layout: 'board', truck: ['carrier', 'boxBlue', 'box'] },
  g: { theme: 'day', layout: 'night', truck: ['carrier'] }
};

/* ---------- the explanatory pieces every layout places differently ---------- */
const legend = (compact) => '<ul class="fl-legend' + (compact ? ' fl-legend--row' : '') + '">' +
  '<li><i class="sw sw--home"></i><span><b>Home delivery</b>' + (compact ? '' : '<small>Our truck brings the car to your door</small>') + '</span></li>' +
  '<li><i class="sw sw--eu"></i><span><b>Pickup</b>' + (compact ? '' : '<small>Rest of the EU: collect at a port or hub</small>') + '</span></li>' +
  '<li><i class="sw sw--port"></i><span><b>Port</b>' + (compact ? '' : '<small>Rotterdam, Bremerhaven, Gdynia, Klaipeda</small>') + '</span></li>' +
  '<li><i class="sw sw--hub"></i><span><b>Hub</b>' + (compact ? '' : '<small>Poznań, Katowice · extra charge</small>') + '</span></li>' +
  '<li><i class="sw sw--route"></i><span><b>Truck route</b>' + (compact ? '' : '<small>From Rotterdam to each delivery country</small>') + '</span></li></ul>';
const countryButtons = () => '<ul class="fl-countries">' + HOME.map((n) => '<li><button type="button" data-country="' + esc(n) + '"><i></i>' + esc(label(n)) + '<small>' + esc(DEST[n][0]) + '</small></button></li>').join('') + '</ul>';
const pickupList = () => '<ul class="fl-pickups">' + PORTS.map((p) => '<li><i class="sw sw--port"></i>' + esc(p[0]) + '</li>').join('') + HUBS.map((p) => '<li><i class="sw sw--hub"></i>' + esc(p[0]) + ' <small>extra charge</small></li>').join('') + '</ul>';
const stage = (cls) => '<div class="fl-stage ' + cls + '"><div class="fl-gl"></div><div class="fl-labels" aria-hidden="true"></div>';
const TITLE = '<h2>Delivery &amp; pickup options</h2>';
const readout = '<div class="fl-readout" aria-live="polite"><span class="fl-readout__idle">Point at a country to see how your car gets there</span></div>';
const camToggle = '<div class="fl-seg" role="group" aria-label="Camera"><button type="button" data-cam="overview" aria-pressed="true">Overview</button><button type="button" data-cam="follow" aria-pressed="false">Follow a truck</button></div>';

const LAYOUTS = {
  left: (th) => '<div class="fl-frame fl-frame--split"><aside class="fl-panel">' + TITLE + '<p class="fl-lead">Home delivery from Rotterdam to your doorstep, or pickup at a port or hub.</p>' + legend() + '<h3>Home delivery countries</h3>' + countryButtons() + '</aside>' + stage(th) + readout + '<p class="fl-hint">Drag to look around</p></div></div>',
  hud: (th) => '<div class="fl-frame">' + stage(th) + '<div class="fl-top"><div>' + TITLE + '<p class="fl-lead">Home delivery from Rotterdam to your doorstep, or pickup at a port or hub.</p></div>' + camToggle + '</div><div class="fl-glass fl-glass--bl">' + legend() + '</div>' + '<div class="fl-glass fl-glass--br">' + readout + '</div><div class="fl-chips">' + HOME.map((n) => '<button type="button" data-country="' + esc(n) + '">' + esc(label(n)) + '</button>').join('') + '</div></div></div>',
  right: (th) => '<div class="fl-frame fl-frame--split fl-frame--right">' + stage(th) + readout + '<p class="fl-hint">Drag to look around</p></div><aside class="fl-panel">' + TITLE + legend() + '<h3>Home delivery countries</h3>' + countryButtons() + '<h3>Pickup locations</h3>' + pickupList() + '</aside></div>',
  night: (th) => '<div class="fl-frame">' + stage(th) + '<div class="fl-top"><div>' + TITLE + '<p class="fl-lead">Live view: our car carriers leaving Rotterdam for the nine home-delivery countries.</p></div>' + camToggle + '</div><div class="fl-glass fl-glass--bl">' + legend() + '</div><div class="fl-glass fl-glass--br">' + readout + '</div></div></div>',
  top: (th) => '<div class="fl-frame fl-frame--stack"><header class="fl-bar">' + TITLE + legend(true) + '</header>' + stage(th) + '<div class="fl-glass fl-glass--bl">' + readout + '</div><div class="fl-chips">' + HOME.map((n) => '<button type="button" data-country="' + esc(n) + '">' + esc(label(n)) + '</button>').join('') + '</div><p class="fl-hint">Drag to look around</p></div></div>',
  board: (th) => '<div class="fl-frame fl-frame--split fl-frame--right">' + stage(th) + '<div class="fl-glass fl-glass--bl">' + legend(true) + '</div><p class="fl-hint">Drag to look around</p></div><aside class="fl-panel fl-panel--board">' + TITLE + '<p class="fl-lead">Live departures from Rotterdam. Pick one to ride along.</p><ol class="fl-board">' + HOME.map((n) => '<li><button type="button" data-follow="' + esc(n) + '"><span class="fl-board__city">' + esc(DEST[n][0]) + '<small>' + esc(label(n)) + '</small></span><span class="fl-board__state">On the road</span><span class="fl-board__bar"><i></i></span></button></li>').join('') + '</ol><h3>Rest of the EU: pickup</h3>' + pickupList() + '</aside></div>'
};

/* flat strip that follows a curve; u runs along its length so a texture can flow down it */
function ribbon(curve, half, y, n) {
  const pos = [], uv = [], idx = [], len = curve.getLength(), p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = i / n; curve.getPointAt(s, p); curve.getTangentAt(s, t);
    const nx = -t.z, nz = t.x, k = half / (Math.hypot(nx, nz) || 1);
    pos.push(p.x - nx * k, y, p.z - nz * k, p.x + nx * k, y, p.z + nz * k); uv.push(s * len, 0, s * len, 1);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function flowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(0.92, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 8);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(0.45, 1); return t;
}
/* trapezoid speed profile: pull away, cruise, brake. Returns [position 0..1, speed factor, braking?] */
function drive(s) {
  const a = 0.07;
  if (s < a) return [s * s / (2 * a) / (1 - a), s / a, false];
  if (s > 1 - a) { const r = 1 - s; return [1 - r * r / (2 * a) / (1 - a), r / a, true]; }
  return [(s - a / 2) / (1 - a), 1, false];
}

async function build(root, id) {
  const V = VARIANTS[id], T = THEMES[V.theme];
  root.innerHTML = LAYOUTS[V.layout]('fl-stage--' + (T.dark ? 'dark' : 'light') + ' fl-theme--' + V.theme);
  root.classList.add('fl--' + (T.dark ? 'dark' : 'light'));
  const host = $('.fl-gl', root), labels = $('.fl-labels', root), stageEl = $('.fl-stage', root), read = $('.fl-readout', root);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { host.innerHTML = '<p class="dv-error">3D needs WebGL, which this browser has switched off.</p>'; return; }
  const DPR = Math.min(1.75, window.devicePixelRatio || 1);
  renderer.setPixelRatio(DPR); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = T.tone; renderer.toneMappingExposure = T.exposure;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene(); scene.background = new THREE.Color(T.bg);
  if (!V.ortho) scene.fog = new THREE.Fog(T.fog[0], T.fog[1], T.fog[2]); /* a flat camera sits far away, so distance fog would hide everything */
  /* reflections for the trucks only: lighting the whole map from the environment washes a light theme out */
  const pmrem = new THREE.PMREMGenerator(renderer), envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture; pmrem.dispose();
  const camera = V.ortho ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200) : new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2]));
  const sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]); sun.position.set(T.sun[2][0], T.sun[2][1], T.sun[2][2]);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 70 }); sun.target.position.set(2, 0, -1.5); scene.add(sun, sun.target);

  const sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ color: T.sea, roughness: T.dark ? 0.4 : 0.92, metalness: T.dark ? 0.35 : 0}));
  sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  if (T.grid) { const grid = new THREE.GridHelper(120, 120, T.grid[0], T.grid[1]); grid.position.y = 0.004; scene.add(grid); }

  /* ---- countries ---- */
  const europe = await loadEurope();
  const slabs = {};
  /* coloured halo on the water around the delivery zones: the "neon" that still reads on a light theme */
  const GW = 1024, gx0 = X(-16), gx1 = X(40), gz0 = Z(63), gz1 = Z(33), GH = Math.round(GW * (gz1 - gz0) / (gx1 - gx0));
  const gc = document.createElement('canvas'); gc.width = GW; gc.height = GH; const g2 = gc.getContext('2d');
  europe.forEach((ct) => {
    if (ct.name === 'Greenland') return;
    const zone = zoneOf(ct.name), h = T.height[zone];
    const mat = new THREE.MeshStandardMaterial({ color: T.zone[zone], roughness: T.dark ? 0.55 : 0.78, metalness: T.dark ? 0.25 : 0 });
    const group = new THREE.Group(); group.userData = { name: ct.name, zone, mat, base: new THREE.Color(T.zone[zone]) };
    ct.polys.forEach((ring) => {
      if (ring.every((p) => p[1] >= 71)) return;
      const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(X(p[0]), p[1] - 50)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = zone !== 'other'; mesh.userData.country = group; group.add(mesh);
      group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring.map((p) => at(p[1], p[0], h + 0.006))), new THREE.LineBasicMaterial({ color: T.edge[zone], transparent: zone === 'other', opacity: zone === 'other' ? (T.dark ? 0.5 : 0.9) : 1, toneMapped: false })));
      if (zone !== 'other') { g2.shadowColor = T.glow[zone]; g2.shadowBlur = zone === 'home' ? 34 : 22; g2.fillStyle = T.glow[zone]; g2.beginPath(); ring.forEach((p, i) => g2[i ? 'lineTo' : 'moveTo']((X(p[0]) - gx0) / (gx1 - gx0) * GW, (Z(p[1]) - gz0) / (gz1 - gz0) * GH)); g2.closePath(); g2.fill(); }
    });
    slabs[ct.name] = group; scene.add(group);
  });
  const glowTex = new THREE.CanvasTexture(gc); glowTex.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.glowBlend, toneMapped: false, opacity: T.dark ? 0.5 : 1 }));
  glow.rotation.x = -Math.PI / 2; glow.position.set((gx0 + gx1) / 2, 0.008, (gz0 + gz1) / 2); scene.add(glow);
  const TOP = T.height.home;

  /* ---- roads ---- */
  const flow = flowTexture();
  const routes = HOME.map((name) => {
    const curve = new THREE.CatmullRomCurve3(ROADS[name].map((p) => at(p[0], p[1], TOP)), false, 'centripetal');
    const len = curve.getLength(), n = Math.round(len * 14), RW = T.roadW || [0.075, T.dark ? 0.016 : 0.022, 0.03];
    const bed = new THREE.Mesh(ribbon(curve, RW[0], TOP + 0.004, n), new THREE.MeshBasicMaterial({ color: T.road, transparent: true, opacity: T.dark ? 0.35 : 0.42, depthWrite: false }));
    const core = new THREE.Mesh(ribbon(curve, RW[1], TOP + 0.008, n), new THREE.MeshBasicMaterial({ color: T.core, toneMapped: false, transparent: true }));
    const fl = new THREE.Mesh(ribbon(curve, RW[2], TOP + 0.011, n), new THREE.MeshBasicMaterial({ color: T.flow, map: flow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    scene.add(bed, core, fl);
    const end = curve.getPointAt(1), ring = new THREE.Mesh(new THREE.RingGeometry(T.roadW ? 0.07 : 0.09, T.roadW ? 0.09 : 0.13, 40), new THREE.MeshBasicMaterial({ color: T.core, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(end).setY(TOP + 0.014); scene.add(ring);
    return { name, curve, len, bed, core, fl, ring, end, trucks: [] };
  });

  /* ---- fleet: loaded carriers go out on the right-hand lane, empty ones come back on the other ---- */
  const SCALE = 0.4, LANE = 0.042, SPEED = 0.62;
  const mats = {}; V.truck.forEach((k) => { mats[k] = truckMaterials(k); Object.values(mats[k]).flat().forEach((m) => { if (m && m.isMeshStandardMaterial) { m.envMap = envTex; m.envMapIntensity = (m.envMapIntensity || 1) * T.env; } }); });
  const fleet = [];
  routes.forEach((r, ri) => {
    const out = Math.max(1, Math.round(r.len / 5.5)), back = Math.max(1, Math.round(r.len / 8));
    for (let i = 0; i < out + back; i++) {
      const outbound = i < out, look = V.truck[(ri + i) % V.truck.length];
      const model = buildTruck(mats[look], look, { loaded: outbound, lights: !!V.lights, shadows: true, seed: ri * 3 + i });
      model.tractor.scale.setScalar(SCALE); model.trailer.scale.setScalar(SCALE); scene.add(model.tractor, model.trailer);
      const gap = 2.2, span = r.len + gap, slot = outbound ? i / out : (i - out) / back;
      const truck = Object.assign(model, { route: r, dir: outbound ? 1 : -1, off: slot * span + (outbound ? 0 : span * 0.37) + ri * 0.9, span, s: 0, pos: new THREE.Vector3(), bob: Math.random() * 6 });
      r.trucks.push(truck); fleet.push(truck);
    }
  });

  /* ---- port of Rotterdam and the pins ---- */
  const quay = new THREE.Group(), boxG = new THREE.BoxGeometry(0.16, 0.07, 0.07);
  [0x249AF3, 0xE0582B, 0x2BB673, 0xE8B33A, 0x7C8794, 0xF2F5F8].forEach((c, i) => { const m = new THREE.Mesh(boxG, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); m.position.set((i % 3) * 0.18 - 0.18, TOP + 0.035 + Math.floor(i / 3) * 0.072, (i % 2) * 0.09); m.castShadow = true; quay.add(m); });
  quay.position.copy(at(51.95, 4.02, 0)); quay.rotation.y = 0.5; scene.add(quay);
  const tags = [];
  const tag = (text, pos, cls) => { const el = document.createElement('span'); el.className = 'fl-tag ' + cls; el.textContent = text; labels.appendChild(el); tags.push({ el, pos }); return el; };
  const pin = (p, color, hub) => {
    const y = hub ? TOP : T.height.eu, m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: T.dark ? 0.55 : 0.25, roughness: 0.35, metalness: 0.2 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), m); stem.position.copy(at(p[1], p[2], y + 0.25)); stem.castShadow = true;
    const head = new THREE.Mesh(hub ? new THREE.BoxGeometry(0.13, 0.13, 0.13) : new THREE.SphereGeometry(0.085, 24, 18), m); head.position.copy(at(p[1], p[2], y + 0.55)); head.castShadow = true; if (hub) head.rotation.y = 0.78;
    scene.add(stem, head); tag(p[0], at(p[1], p[2], y + 0.82), hub ? 'fl-tag--hub' : 'fl-tag--port');
  };
  PORTS.forEach((p) => pin(p, T.port, false)); HUBS.forEach((p) => pin(p, T.hub, true));
  const nameTags = {};
  Object.keys(NAME_AT).forEach((n) => { const z = zoneOf(n); nameTags[n] = tag(label(n), at(NAME_AT[n][0], NAME_AT[n][1], T.height[z] + 0.03), 'fl-tag--country fl-tag--' + z); });

  /* ---- post-processing: bloom picks up only the over-bright "neon" colours ---- */
  const composer = new EffectComposer(renderer); composer.setPixelRatio(DPR);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), T.bloom[0], T.bloom[1], T.bloom[2]); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---- camera ---- */
  const HOMEVIEW = new THREE.Vector3(2.2, 0, -1.3);
  const cam = { az: -0.3, pol: V.ortho ? 0.95 : 0.84, dist: 27, baseDist: 27, target: HOMEVIEW.clone(), goal: HOMEVIEW.clone(), goalDist: 27, userAz: 0, userPol: 0, follow: null, since: 0 };
  let focus = null, hover = null, drag = null, clock = 0, loop = null, W = 1, H = 1;
  const kick = () => { if (loop) loop.kick(); };
  const size = () => {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H, false); composer.setSize(W, H);
    cam.baseDist = clamp(27 * (1.55 / Math.max(0.55, W / H)), 23, 50); if (!cam.follow && !focus) cam.goalDist = cam.baseDist;
    kick();
  };
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: cam.userAz, pol: cam.userPol, moved: false }; dom.setPointerCapture(e.pointerId); stageEl.classList.add('is-dragging'); });
  dom.addEventListener('pointermove', (e) => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; cam.userAz = drag.az - dx * 0.006; cam.userPol = clamp(drag.pol - dy * 0.004, -0.5, 0.42); kick(); }
    else setHover(countryAt(e));
  });
  dom.addEventListener('pointerup', (e) => { const click = drag && !drag.moved; drag = null; stageEl.classList.remove('is-dragging'); if (click && !cam.follow) setFocus(countryAt(e)); });
  dom.addEventListener('pointercancel', () => { drag = null; stageEl.classList.remove('is-dragging'); });
  dom.addEventListener('pointerleave', () => setHover(null));
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function countryAt(e) {
    const r = dom.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(Object.values(slabs), true).find((h) => h.object.userData.country);
    return hit ? hit.object.userData.country.userData.name : null;
  }
  const describe = (name) => {
    const z = zoneOf(name);
    if (z === 'home') return '<i class="sw sw--home"></i><b>' + esc(label(name)) + '</b><span>Home delivery · truck route Rotterdam → ' + esc(DEST[name][0]) + '</span>';
    if (z === 'eu') return '<i class="sw sw--eu"></i><b>' + esc(label(name)) + '</b><span>Pickup · collect at one of 4 ports or 2 hubs</span>';
    return '<i class="sw sw--none"></i><b>' + esc(name) + '</b><span>Not in our delivery area yet</span>';
  };
  function paint() {
    Object.values(slabs).forEach((g) => { const u = g.userData, hot = u.name === hover || u.name === focus; u.mat.color.copy(u.base); if (hot && u.zone !== 'other') u.mat.color.offsetHSL(0, 0.12, T.dark ? 0.14 : -0.07); });
    routes.forEach((r) => { const dim = focus && r.name !== focus; r.core.material.opacity = dim ? 0.15 : 1; r.bed.material.opacity = (T.dark ? 0.35 : 0.42) * (dim ? 0.3 : 1); r.fl.visible = !dim; r.ring.visible = !dim; r.trucks.forEach((t) => { t.hidden = !!dim; }); });
    Object.keys(nameTags).forEach((n) => nameTags[n].classList.toggle('is-hot', n === focus || n === hover));
    $$('button[data-country]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-country') === focus)));
    const shown = hover || focus;
    if (read && !cam.follow) read.innerHTML = shown ? describe(shown) : '<span class="fl-readout__idle">Point at a country to see how your car gets there</span>';
  }
  function setHover(name) { if (name === hover) return; hover = name; dom.style.cursor = name && zoneOf(name) === 'home' ? 'pointer' : ''; paint(); kick(); }
  function setFocus(name) {
    focus = name && zoneOf(name) === 'home' && name !== focus ? name : null;
    if (focus) { const r = routes[HOME.indexOf(focus)]; cam.goal.copy(r.curve.getPointAt(0.55)).setY(0); cam.goalDist = clamp(r.len * 1.35 + 7, 10, cam.baseDist); }
    else { cam.goal.copy(HOMEVIEW); cam.goalDist = cam.baseDist; }
    paint(); kick();
  }
  function setFollow(truck) {
    cam.follow = truck; cam.since = clock; focus = null;
    $$('[data-cam]', root).forEach((b) => b.setAttribute('aria-pressed', String((b.getAttribute('data-cam') === 'follow') === !!truck)));
    $$('[data-follow]', root).forEach((b) => b.setAttribute('aria-pressed', String(!!truck && b.getAttribute('data-follow') === truck.route.name)));
    if (!truck) { cam.goal.copy(HOMEVIEW); cam.goalDist = cam.baseDist; }
    paint(); kick();
  }
  const lead = (r) => r.trucks.filter((t) => t.dir > 0 && t.on).sort((a, b) => a.s - b.s)[0] || r.trucks[0];
  root.addEventListener('click', (e) => {
    const c = e.target.closest('button[data-country]'); if (c) { if (cam.follow) setFollow(null); setFocus(c.getAttribute('data-country')); return; }
    const m = e.target.closest('[data-cam]'); if (m) { setFollow(m.getAttribute('data-cam') === 'follow' ? lead(routes[4]) : null); return; }
    const f = e.target.closest('[data-follow]'); if (f) { const r = routes[HOME.indexOf(f.getAttribute('data-follow'))]; setFollow(cam.follow && cam.follow.route === r ? null : lead(r)); }
  });

  /* ---- frame loop ---- */
  const p = new THREE.Vector3(), tan = new THREE.Vector3(), q = new THREE.Vector3(), tq = new THREE.Vector3(), v = new THREE.Vector3();
  const boardRows = $$('.fl-board li', root);
  let frame = 0;
  loop = animate(host, (t, dt) => {
    clock = t; frame++;
    flow.offset.x = -t * 0.55;
    for (const k of fleet) {
      const r = k.route, d = (t * SPEED + k.off) % k.span, s = d / r.len;
      k.on = s <= 1 && !k.hidden; k.tractor.visible = k.trailer.visible = k.on; k.s = s;
      if (!k.on) continue;
      const [e, speed, braking] = drive(s), u = k.dir > 0 ? e : 1 - e;
      r.curve.getPointAt(u, p); r.curve.getTangentAt(u, tan).multiplyScalar(k.dir);
      p.x += -tan.z * LANE; p.z += tan.x * LANE;
      const pop = clamp(Math.min(s, 1 - s) / 0.012, 0, 1) * SCALE; k.tractor.scale.setScalar(pop); k.trailer.scale.setScalar(pop);
      p.y = TOP + 0.012 + Math.sin(t * 11 + k.bob) * 0.0012 * speed;
      k.tractor.position.copy(p); k.tractor.lookAt(p.x + tan.x, p.y, p.z + tan.z);
      k.tractor.rotateX((braking ? 0.02 : s < 0.07 ? -0.015 : 0) * (1 - speed));
      /* the trailer is dragged by its hitch: its tail trails behind on the road, so it swings through bends */
      const ub = clamp(u - k.dir * (k.trailerLen * SCALE) / r.len, 0, 1);
      r.curve.getPointAt(ub, q); r.curve.getTangentAt(ub, tq).multiplyScalar(k.dir); q.x += -tq.z * LANE; q.z += tq.x * LANE;
      k.trailer.position.copy(p); k.trailer.lookAt(p.x + (p.x - q.x), p.y, p.z + (p.z - q.z));
      k.tail.color.setRGB(braking ? 3.2 : 1.1, braking ? 0.25 : 0.12, 0.08);
      k.pos.copy(p);
    }
    routes.forEach((r, i) => { const k = 1 + 0.25 * Math.sin(t * 2.4 + i); r.ring.scale.setScalar(k); });
    if (boardRows.length && frame % 6 === 0) routes.forEach((r, i) => {
      const k = lead(r), row = boardRows[i]; if (!row) return;
      const on = k && k.on, pct = on ? Math.round(drive(k.s)[0] * 100) : 100;
      $('.fl-board__bar i', row).style.width = pct + '%';
      $('.fl-board__state', row).textContent = !on ? 'Delivered' : k.s < 0.07 ? 'Leaving the port' : k.s > 0.93 ? 'Arriving' : 'On the road · ' + pct + '%';
    });

    if (cam.follow) {
      if (!cam.follow.on || t - cam.since > 14) { const r = cam.follow.route, next = $('.fl-board', root) ? r : routes[(routes.indexOf(r) + 1) % routes.length]; cam.follow = lead(next); cam.since = t; }
      cam.goal.copy(cam.follow.pos).setY(0); cam.goalDist = 4.6;
      if (read) read.innerHTML = '<i class="sw sw--route"></i><b>Rotterdam → ' + esc(DEST[cam.follow.route.name][0]) + '</b><span>Home delivery in ' + esc(label(cam.follow.route.name)) + '</span>';
    }
    const k = 1 - Math.pow(0.0015, dt || 0.016);
    cam.target.lerp(cam.goal, k); cam.dist += (cam.goalDist - cam.dist) * k;
    const az = cam.az + cam.userAz + (loop.still ? 0 : Math.sin(t * 0.11) * 0.16 + (cam.follow ? t * 0.06 : 0)), pol = clamp(cam.pol + cam.userPol + (cam.follow ? 0.28 : 0), 0.22, 1.33);
    camera.position.set(cam.target.x + cam.dist * Math.sin(pol) * Math.sin(az), cam.dist * Math.cos(pol), cam.target.z + cam.dist * Math.sin(pol) * Math.cos(az));
    if (V.ortho) { const half = cam.dist * 0.27; camera.left = -half * W / H; camera.right = half * W / H; camera.top = half; camera.bottom = -half; camera.updateProjectionMatrix(); camera.position.sub(cam.target).normalize().multiplyScalar(60).add(cam.target); }
    else if (camera.aspect !== W / H) { camera.aspect = W / H; camera.updateProjectionMatrix(); }
    camera.lookAt(cam.target.x, 0.15, cam.target.z);
    composer.render();
    const near = cam.dist < 12;
    tags.forEach((g) => { v.copy(g.pos).project(camera); const on = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02; g.el.style.display = on ? '' : 'none'; if (on) g.el.style.transform = 'translate(-50%,-50%) translate(' + ((v.x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - v.y) / 2 * H).toFixed(1) + 'px)'; });
    labels.classList.toggle('is-near', near);
  });
  new ResizeObserver(size).observe(host); size(); paint();
}

/* each scene is built only when it is about to scroll into view */
$$('[data-fleet]').forEach((el) => {
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    build(el, el.getAttribute('data-fleet')).catch((err) => { el.innerHTML = '<p class="dv-error">This map could not load: ' + esc(err.message) + '</p>'; console.error(err); });
  }, { rootMargin: '500px' });
  io.observe(el);
});
