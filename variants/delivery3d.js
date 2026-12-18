/* Delivery map previews, versions 5-6 (3D, three.js). Preview only: not loaded by the home page. */
import * as THREE from '../map/vendor/three.module.min.js';
import { HOME, PORTS, HUBS, ROTTERDAM, DEST, zoneOf, label, loadEurope, animate, esc, clamp, infoPanel } from './delivery-common.js';

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

/* map space: 1 unit is about one degree; x east, z south, y up */
const X = (lon) => (lon - 10) * 0.62, Z = (lat) => -(lat - 50);
const at = (lat, lon, y) => new THREE.Vector3(X(lon), y || 0, Z(lat));

const THEMES = {
  day: {
    bg: 0xE9F0F7, sea: 0xD5E3F0, fog: [0xE9F0F7, 30, 50],
    zone: { home: 0x33C98A, eu: 0x6FB2F2, other: 0xC3CEDA }, height: { home: 0.5, eu: 0.26, other: 0.12 },
    edge: 0xFFFFFF, edgeOpacity: 0.55, route: 0x1F9A68, routeEmissive: 0x000000, pinPort: 0x1C6FD1, pinHub: 0xE79A2B,
    hemi: [0xFFFFFF, 0x9FB4C8, 1.25], sun: [0xFFFFFF, 2.2], shadows: true
  },
  night: {
    bg: 0x0B121B, sea: 0x0E1722, fog: [0x0B121B, 28, 50],
    zone: { home: 0x12382F, eu: 0x15293F, other: 0x141C27 }, height: { home: 0.42, eu: 0.22, other: 0.1 },
    edge: { home: 0x3DDC97, eu: 0x4FA8F5, other: 0x2C3A4C }, edgeOpacity: 0.95, route: 0x3DDC97, routeEmissive: 0x3DDC97, pinPort: 0x6FC0FA, pinHub: 0xF0BE5A,
    hemi: [0x8FB4E0, 0x0B121B, 0.9], sun: [0x9CC4FF, 1.1], shadows: false
  }
};

/* A car carrier built from boxes: cab, two decks, four cars. Length about 1.25 units, nose towards +z. */
function makeTruck(theme, night) {
  const g = new THREE.Group();
  const mat = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.1 }, extra || {}));
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
  const white = mat(0xF4F7FA, night ? { emissive: 0x39424D } : {}), blue = mat(0x249AF3, night ? { emissive: 0x0E4A7A } : {}), dark = mat(0x1C232C), frame = mat(0xC9372C, night ? { emissive: 0x4A1410 } : {}), glass = mat(0x24384D, { roughness: 0.2, metalness: 0.4 });
  box(0.3, 0.3, 0.26, white, 0, 0.27, 0.5);            // cab
  box(0.31, 0.1, 0.27, blue, 0, 0.17, 0.5);            // BidCars blue band
  box(0.27, 0.12, 0.02, glass, 0, 0.32, 0.635);        // windshield
  box(0.26, 0.04, 0.95, frame, 0, 0.12, -0.12);        // lower deck
  box(0.26, 0.03, 0.9, frame, 0, 0.36, -0.1);          // upper deck
  [[-0.5, 0.24], [0.3, 0.24]].forEach((p) => { box(0.02, 0.26, 0.02, frame, -0.12, p[1], p[0]); box(0.02, 0.26, 0.02, frame, 0.12, p[1], p[0]); });
  const CAR = [0xD8DEE6, 0x2C3540, 0xB7272B, 0x1F5FA8, 0xE2B13C, 0x4C5A68];
  const car = (y, z, i) => {
    const m = mat(CAR[i % CAR.length], { roughness: 0.35, metalness: 0.35 });
    box(0.2, 0.07, 0.38, m, 0, y + 0.055, z); box(0.18, 0.06, 0.2, glass, 0, y + 0.115, z - 0.02);
  };
  const seed = Math.floor(Math.random() * 6);
  car(0.14, -0.36, seed); car(0.14, 0.08, seed + 1); car(0.375, -0.34, seed + 2); car(0.375, 0.1, seed + 3);
  const wheel = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12); wheel.rotateZ(Math.PI / 2);
  [-0.5, -0.38, 0.1, 0.52].forEach((z) => [-0.14, 0.14].forEach((x) => { const w = new THREE.Mesh(wheel, dark); w.position.set(x, 0.06, z); g.add(w); }));
  if (night) {
    const lamp = new THREE.MeshBasicMaterial({ color: 0xFFF3C4 });
    [-0.1, 0.1].forEach((x) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), lamp); l.position.set(x, 0.17, 0.645); g.add(l); });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.1, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xFFF1B8, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.x = -Math.PI / 2; beam.position.set(0, 0.12, 1.2); beam.scale.set(1, 1, 0.28); g.add(beam);
    const tail = new THREE.MeshBasicMaterial({ color: 0xFF4433 });
    [-0.1, 0.1].forEach((x) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), tail); l.position.set(x, 0.14, -0.6); g.add(l); });
  }
  return g;
}

async function map3d(root, mode) {
  const T = THEMES[mode], night = mode === 'night';
  root.innerHTML = night
    ? '<div class="dv-stage dv-stage--night dv-stage--tall"><div class="dv3"></div><div class="dv3-labels" aria-hidden="true"></div>' +
      '<div class="dv-overlay dv-overlay--top"><div><h2>Delivery &amp; pickup options</h2><p>Live view: our car carriers leaving Rotterdam for the nine home-delivery countries.</p></div>' +
      '<div class="dv-seg" role="group" aria-label="Camera"><button type="button" data-cam="overview" aria-pressed="true">Overview</button><button type="button" data-cam="follow" aria-pressed="false">Follow a truck</button></div></div>' +
      '<div class="dv-readout" aria-live="polite"></div><p class="dv-hint">Drag to look around</p></div>'
    : '<div class="dv-split">' + infoPanel() + '<div class="dv-stage dv-stage--day"><div class="dv3"></div><div class="dv3-labels" aria-hidden="true"></div><p class="dv-hint dv-hint--ink">Drag to look around · pick a country on the left</p></div></div>';
  const host = $('.dv3', root), labels = $('.dv3-labels', root), stage = $('.dv-stage', root);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { host.innerHTML = '<p class="dv-error">3D needs WebGL, which this browser has switched off.</p>'; return; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = T.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(T.bg); scene.fog = new THREE.Fog(T.fog[0], T.fog[1], T.fog[2]);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2]));
  const sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]); sun.position.set(-9, 16, 8);
  if (T.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const s = sun.shadow.camera; s.left = -16; s.right = 16; s.top = 16; s.bottom = -16; s.far = 60; sun.shadow.bias = -0.0005; }
  scene.add(sun);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: T.sea, roughness: night ? 0.35 : 0.9, metalness: night ? 0.3 : 0 }));
  sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  if (night) { const grid = new THREE.GridHelper(120, 120, 0x1D2B3C, 0x152030); grid.position.y = 0.005; scene.add(grid); }

  /* countries as extruded slabs; home-delivery countries stand tallest */
  const europe = await loadEurope();
  const slabs = {};
  europe.forEach((ct) => {
    if (ct.name === 'Greenland') return;
    const zone = zoneOf(ct.name), h = T.height[zone];
    const mat = new THREE.MeshStandardMaterial({ color: T.zone[zone], roughness: night ? 0.6 : 0.8, metalness: night ? 0.2 : 0 });
    const edgeColor = typeof T.edge === 'number' ? T.edge : T.edge[zone];
    const group = new THREE.Group(); group.userData = { name: ct.name, zone, mat, base: new THREE.Color(T.zone[zone]) };
    ct.polys.forEach((ring) => {
      if (ring.every((p) => p[1] >= 71)) return; /* Arctic islands cut off by the data's northern edge */
      const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(X(p[0]), p[1] - 50)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = zone === 'home' && T.shadows; mesh.userData.country = group; group.add(mesh);
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring.map((p) => at(p[1], p[0], h + 0.012))), new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: zone === 'other' && night ? 0.5 : T.edgeOpacity }));
      group.add(line);
    });
    slabs[ct.name] = group; scene.add(group);
  });
  const TOP = T.height.home + 0.02;

  /* routes from Rotterdam and one carrier on each */
  const start = at(ROTTERDAM[1], ROTTERDAM[2], TOP);
  const routes = HOME.map((name, i) => {
    const end = at(DEST[name][1], DEST[name][2], TOP), mid = start.clone().lerp(end, 0.5), dir = end.clone().sub(start), side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(i % 2 ? 0.16 : -0.14);
    const curve = new THREE.QuadraticBezierCurve3(start, mid.add(side), end);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, night ? 0.035 : 0.045, 6, false), new THREE.MeshStandardMaterial({ color: T.route, emissive: T.routeEmissive, emissiveIntensity: night ? 1.4 : 0, roughness: 0.6, transparent: true, opacity: night ? 0.85 : 0.9 }));
    scene.add(tube);
    const truck = makeTruck(T, night); truck.scale.setScalar(night ? 1.2 : 1.3); scene.add(truck);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: T.route, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(end).setY(TOP + 0.02); scene.add(ring);
    return { name, curve, tube, truck, ring, end, phase: i * 0.137, len: curve.getLength() };
  });

  /* pins for ports and hubs, and HTML labels that follow them */
  const tags = [];
  const tag = (text, pos, cls) => { const el = document.createElement('span'); el.className = 'dv3-tag ' + cls; el.textContent = text; labels.appendChild(el); tags.push({ el, pos }); return el; };
  const pinAt = (p, color, hub) => {
    const y = hub ? TOP : 0.3;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), new THREE.MeshStandardMaterial({ color, emissive: night ? color : 0, emissiveIntensity: night ? 0.8 : 0 })); stem.position.copy(at(p[1], p[2], y + 0.35)); stem.castShadow = true; scene.add(stem);
    const head = new THREE.Mesh(hub ? new THREE.BoxGeometry(0.2, 0.2, 0.2) : new THREE.SphereGeometry(0.13, 20, 16), new THREE.MeshStandardMaterial({ color, emissive: night ? color : 0, emissiveIntensity: night ? 1.2 : 0, roughness: 0.4 })); head.position.copy(at(p[1], p[2], y + 0.78)); head.castShadow = true; scene.add(head);
    tag(p[0], at(p[1], p[2], y + 1.05), hub ? 'dv3-tag--hub' : 'dv3-tag--port');
  };
  PORTS.forEach((p) => pinAt(p, T.pinPort, false)); HUBS.forEach((p) => pinAt(p, T.pinHub, true));
  const NAME_AT = { Poland: [52.1, 19.3], Austria: [47.5, 14.2], Belgium: [50.6, 4.7], Czechia: [49.8, 15.4], Denmark: [56.1, 9.4], Germany: [51.2, 10.2], Luxembourg: [49.75, 6.1], Netherlands: [52.5, 5.9], Slovakia: [48.7, 19.5] };
  const nameTags = {};
  HOME.forEach((n) => { nameTags[n] = tag(label(n), at(NAME_AT[n][0], NAME_AT[n][1], TOP + 0.05), 'dv3-tag--country'); });

  /* camera: orbit around a target; drag turns it, a slow sway keeps it alive */
  const cam = { az: -0.32, pol: 0.86, dist: 30, target: new THREE.Vector3(1.6, 0, -1.2), goal: new THREE.Vector3(1.6, 0, -1.2), goalDist: 30, follow: -1, userAz: 0, userPol: 0 };
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    cam.baseDist = clamp(30 * (1.5 / Math.max(0.6, w / h)), 26, 52); if (cam.follow < 0 && !focus) cam.goalDist = cam.baseDist;
    loop.kick();
  };
  let focus = null, drag = null;
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: cam.userAz, pol: cam.userPol, moved: false }; dom.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); });
  dom.addEventListener('pointermove', (e) => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; cam.userAz = drag.az - dx * 0.006; cam.userPol = clamp(drag.pol - dy * 0.004, -0.5, 0.42); loop.kick(); }
    else hoverAt(e);
  });
  const up = (e) => { const wasClick = drag && !drag.moved; drag = null; stage.classList.remove('is-dragging'); if (wasClick) clickAt(e); };
  dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', () => { drag = null; stage.classList.remove('is-dragging'); });
  dom.addEventListener('pointerleave', () => setHover(null));

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const countryAt = (e) => {
    const r = dom.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(Object.values(slabs), true).find((h) => h.object.userData.country);
    return hit ? hit.object.userData.country.userData.name : null;
  };
  const readout = $('.dv-readout', root);
  let hover = null;
  const paint = () => {
    Object.values(slabs).forEach((g) => { const u = g.userData, hot = u.name === hover || u.name === focus; u.mat.color.copy(u.base); if (hot) u.mat.color.offsetHSL(0, night ? 0.1 : 0.05, night ? 0.16 : 0.1); u.mat.emissive.setHex(hot && night ? 0x0E3A2C : 0); });
    routes.forEach((r) => { const dim = focus && r.name !== focus; r.tube.material.opacity = dim ? 0.18 : (night ? 0.85 : 0.9); r.truck.visible = !dim; });
    HOME.forEach((n) => nameTags[n].classList.toggle('is-hot', n === focus || n === hover));
    $$('button[data-country]', root).forEach((b) => b.classList.toggle('is-hot', b.getAttribute('data-country') === focus));
  };
  const setHover = (name) => { if (name === hover) return; hover = name; paint(); if (readout) { const z = name && zoneOf(name); readout.innerHTML = name && z !== 'other' ? '<b>' + esc(label(name)) + '</b>' + (z === 'home' ? 'Home delivery to your door' : 'Pickup at a port or hub') : ''; } dom.style.cursor = name && zoneOf(name) === 'home' ? 'pointer' : ''; loop.kick(); };
  const hoverAt = (e) => setHover(countryAt(e));
  const setFocus = (name) => {
    focus = name && zoneOf(name) === 'home' && name !== focus ? name : null;
    if (focus) { const r = routes[HOME.indexOf(focus)]; cam.goal.copy(start).lerp(r.end, 0.55).setY(0); cam.goalDist = clamp(r.len * 1.5 + 6, 12, 26); }
    else { cam.goal.set(1.6, 0, -1.2); cam.goalDist = cam.baseDist || 30; }
    paint(); loop.kick();
  };
  const clickAt = (e) => { if (cam.follow >= 0) return; setFocus(countryAt(e)); };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-country]'); if (b) { setFocus(b.getAttribute('data-country')); return; }
    const c = e.target.closest('[data-cam]'); if (!c) return;
    $$('[data-cam]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    if (c.getAttribute('data-cam') === 'follow') { focus = null; paint(); cam.follow = 0; cam.followSince = clock; } else { cam.follow = -1; cam.goal.set(1.6, 0, -1.2); cam.goalDist = cam.baseDist || 30; }
    loop.kick();
  });

  const v = new THREE.Vector3(), ahead = new THREE.Vector3();
  let clock = 0;
  const loop = animate(host, (t, dt) => {
    clock = t;
    /* carriers: out along the route, a ripple where they arrive, then the next one leaves */
    routes.forEach((r) => {
      const cyc = (t * (1.15 / (r.len + 4)) + r.phase) % 1, s = clamp(cyc / 0.86, 0, 1), e = s * s * (3 - 2 * s);
      r.curve.getPoint(e, v); r.truck.position.copy(v);
      r.curve.getPoint(Math.min(1, e + 0.01), ahead); if (e < 0.99) r.truck.lookAt(ahead);
      const fade = Math.min(1, cyc * 14, (1 - cyc) * 9);
      r.truck.scale.setScalar((night ? 1.2 : 1.3) * (0.25 + 0.75 * fade));
      const k = clamp((cyc - 0.84) / 0.16, 0, 1); r.ring.scale.setScalar(1 + k * 4); r.ring.material.opacity = k > 0 ? 0.8 * (1 - k) : 0;
      r.s = e;
    });
    /* camera */
    if (cam.follow >= 0) {
      if (t - cam.followSince > 9) { cam.follow = (cam.follow + 1) % routes.length; cam.followSince = t; }
      const r = routes[cam.follow]; cam.goal.copy(r.truck.position).setY(0); cam.goalDist = 9;
      if (readout) readout.innerHTML = '<b>Rotterdam → ' + esc(DEST[r.name][0]) + '</b>Home delivery in ' + esc(label(r.name));
    }
    const k = 1 - Math.pow(0.001, dt || 0.016);
    cam.target.lerp(cam.goal, k * 0.9); cam.dist += (cam.goalDist - cam.dist) * k * 0.9;
    const az = cam.az + cam.userAz + (loop.still ? 0 : Math.sin(t * 0.13) * 0.22 + (cam.follow >= 0 ? t * 0.05 : 0)), pol = clamp(cam.pol + cam.userPol + (cam.follow >= 0 ? 0.2 : 0), 0.25, 1.32);
    camera.position.set(cam.target.x + cam.dist * Math.sin(pol) * Math.sin(az), cam.dist * Math.cos(pol), cam.target.z + cam.dist * Math.sin(pol) * Math.cos(az));
    camera.lookAt(cam.target.x, 0.2, cam.target.z);
    renderer.render(scene, camera);
    /* labels */
    const w = host.clientWidth, h = host.clientHeight;
    tags.forEach((g) => { v.copy(g.pos).project(camera); const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; g.el.style.display = on ? '' : 'none'; if (on) g.el.style.transform = 'translate(-50%,-50%) translate(' + ((v.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v.y) / 2 * h).toFixed(1) + 'px)'; });
  });
  new ResizeObserver(size).observe(host); size();
}

$$('[data-variant3d]').forEach((el) => { map3d(el, el.getAttribute('data-variant3d')).catch((err) => { el.innerHTML = '<p class="dv-error">This map could not load: ' + esc(err.message) + '</p>'; }); });
