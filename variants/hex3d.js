/* Delivery map, third round: Europe as a field of hexagonal columns (three.js). Preview only. */
import * as THREE from 'three';
import { HOME, PORTS, HUBS, DEST, zoneOf, label, loadEurope, animate, esc, clamp } from './delivery-common.js';
import { ROADS } from './fleet3d.js';
import { truckMaterials, buildTruck } from './fleet-truck.js';

const $ = (s, r) => (r || document).querySelector(s);
const X = (lon) => (lon - 10) * 0.62, Z = (lat) => -(lat - 50);
const at = (lat, lon, y) => new THREE.Vector3(X(lon), y || 0, Z(lat));
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

async function build(root) {
  root.innerHTML = '<div class="nw-frame"><div class="nw-stage nw-stage--hex"><div class="fl-gl"></div><div class="fl-labels" aria-hidden="true"></div>' +
    '<div class="nw-top nw-top--ink"><div><h2>Delivery &amp; pickup options</h2><p class="nw-lead">Home delivery from Rotterdam to your doorstep, or pickup at a port or hub.</p></div>' +
    '<ul class="nw-legend nw-legend--ink"><li><i class="sw sw--home"></i>Home delivery</li><li><i class="sw sw--eu"></i>Pickup</li><li><i class="sw sw--port"></i>Port</li><li><i class="sw sw--hub"></i>Hub · extra charge</li></ul></div>' +
    '<div class="nw-read nw-read--ink" aria-live="polite"><span>Point at the map to see how your car gets there</span></div><p class="fl-hint">Drag to look around</p></div></div>';
  const host = $('.fl-gl', root), labels = $('.fl-labels', root), read = $('.nw-read', root), stageEl = $('.nw-stage', root);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { host.innerHTML = '<p class="dv-error">3D needs WebGL, which this browser has switched off.</p>'; return; }
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xEEF2F7); scene.fog = new THREE.Fog(0xEEF2F7, 30, 54);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xFFFFFF, 0xC5D2E0, 1.2));
  const sun = new THREE.DirectionalLight(0xFFFFFF, 2.5); sun.position.set(-11, 17, 8); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 15, bottom: -15, near: 1, far: 70 }); sun.target.position.set(1, 0, -1); scene.add(sun, sun.target);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xE3EAF2, roughness: 0.95 })); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);

  /* ---- hex field ---- */
  const europe = (await loadEurope()).filter((c) => c.name !== 'Greenland').map((c) => ({ name: c.name, zone: zoneOf(c.name), polys: c.polys.map((r) => { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; r.forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); d = Math.min(d, p[1]); e = Math.max(e, p[1]); }); return { r, box: [a, b, d, e] }; }) }));
  const countryAt = (lon, lat) => { for (const c of europe) for (const p of c.polys) if (lon >= p.box[0] && lon <= p.box[1] && lat >= p.box[2] && lat <= p.box[3] && inRing(lon, lat, p.r)) return c; return null; };
  const RAD = 0.25, H = { home: 0.46, eu: 0.26, other: 0.13 }, BASE = { home: new THREE.Color(0xA4E7C8), eu: new THREE.Color(0xB2D1F6), other: new THREE.Color(0xD6DDE6) }, HOT = { home: new THREE.Color(0x45D69A), eu: new THREE.Color(0x6FAEF2), other: new THREE.Color(0xBCC6D2) };
  const rot = at(PORTS[0][1], PORTS[0][2]);
  const cells = [];
  for (let col = 0, x = -14.5; x < 15.5; col++, x += RAD * 1.5) for (let z = -13 + (col % 2 ? RAD * 0.866 : 0); z < 15.5; z += RAD * 1.732) {
    const c = countryAt(x / 0.62 + 10, 50 - z); if (!c) continue;
    const jit = c.zone === 'home' ? 0 : (Math.sin(x * 3.1 + z * 1.7) * 0.5 + 0.5) * (c.zone === 'eu' ? 0.07 : 0.05);
    cells.push({ x, z, name: c.name, zone: c.zone, h: H[c.zone] + jit, d: Math.hypot(x - rot.x, z - rot.z) });
  }
  const geo = new THREE.CylinderGeometry(RAD * 0.93, RAD * 0.93, 1, 6); geo.translate(0, 0.5, 0);
  const field = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.02 }), cells.length);
  field.castShadow = true; field.receiveShadow = true; field.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(field);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  cells.forEach((c, i) => field.setColorAt(i, BASE[c.zone]));

  /* ---- roads, trucks, pins, labels ---- */
  const TOP = H.home + 0.012;
  const mats = truckMaterials('carrier'), SCALE = 0.36, LANE = 0.04;
  const strip = (curve, half, y) => { const n = Math.round(curve.getLength() * 12), pos = [], idx = [], p = new THREE.Vector3(), t = new THREE.Vector3(); for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, p); curve.getTangentAt(i / n, t); pos.push(p.x + t.z * half, y, p.z - t.x * half, p.x - t.z * half, y, p.z + t.x * half); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const fleet = [];
  HOME.forEach((name, ri) => {
    const curve = new THREE.CatmullRomCurve3(ROADS[name].map((p) => at(p[0], p[1], TOP)), false, 'centripetal'), len = curve.getLength();
    scene.add(new THREE.Mesh(strip(curve, 0.06, TOP + 0.002), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.75 })), new THREE.Mesh(strip(curve, 0.018, TOP + 0.005), new THREE.MeshBasicMaterial({ color: 0x00B873 })));
    const n = Math.max(1, Math.round(len / 6));
    for (let i = 0; i < n * 2; i++) { const out = i < n, m = buildTruck(mats, 'carrier', { loaded: out, seed: ri + i }); m.tractor.scale.setScalar(SCALE); m.trailer.scale.setScalar(SCALE); scene.add(m.tractor, m.trailer); fleet.push(Object.assign(m, { curve, len, dir: out ? 1 : -1, span: len + 2, off: (i % n) / n * (len + 2) + (out ? 0 : 1.7) + ri })); }
  });
  const tags = [];
  const tag = (text, pos, cls) => { const el = document.createElement('span'); el.className = 'fl-tag ' + cls; el.textContent = text; labels.appendChild(el); tags.push({ el, pos }); return el; };
  const pin = (p, color, hub) => { const y = hub ? H.home : H.eu, m = new THREE.MeshStandardMaterial({ color, roughness: 0.4 }); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 8), m); stem.position.copy(at(p[1], p[2], y + 0.3)); stem.castShadow = true; const head = new THREE.Mesh(hub ? new THREE.BoxGeometry(0.15, 0.15, 0.15) : new THREE.SphereGeometry(0.095, 24, 18), m); head.position.copy(at(p[1], p[2], y + 0.66)); head.castShadow = true; scene.add(stem, head); tag(p[0], at(p[1], p[2], y + 0.95), hub ? 'fl-tag--hub' : 'fl-tag--port'); };
  PORTS.forEach((p) => pin(p, 0x1C6FD1, false)); HUBS.forEach((p) => pin(p, 0xE79A2B, true));
  const NAME_AT = { Poland: [52.0, 19.6], Austria: [47.45, 14.3], Belgium: [50.55, 4.6], Czechia: [49.75, 15.6], Denmark: [56.1, 9.3], Germany: [51.0, 10.2], Luxembourg: [49.75, 6.1], Netherlands: [52.6, 5.9], Slovakia: [48.75, 19.6], France: [46.7, 2.4], Spain: [40.3, -3.6], Italy: [43.0, 12.4], Sweden: [59.2, 15.0], Hungary: [47.1, 19.4], Romania: [45.9, 24.9], Lithuania: [55.3, 23.9] };
  Object.keys(NAME_AT).forEach((n) => { const z = zoneOf(n); tag(label(n), at(NAME_AT[n][0], NAME_AT[n][1], H[z] + 0.1), 'fl-tag--country fl-tag--' + z); });

  /* ---- interaction ---- */
  const cam = { az: -0.3, pol: 0.82, dist: 28, userAz: 0, userPol: 0 }, target = new THREE.Vector3(2.2, 0, -1.3);
  let W = 1, Hh = 1, drag = null, hover = null, loop = null, born = -1;
  const size = () => { W = host.clientWidth; Hh = host.clientHeight; if (!W || !Hh) return; renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix(); cam.dist = clamp(28 * (1.55 / Math.max(0.55, W / Hh)), 24, 50); if (loop) loop.kick(); };
  const dom = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  dom.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: cam.userAz, pol: cam.userPol }; dom.setPointerCapture(e.pointerId); stageEl.classList.add('is-dragging'); });
  dom.addEventListener('pointermove', (e) => {
    if (drag) { cam.userAz = drag.az - (e.clientX - drag.x) * 0.006; cam.userPol = clamp(drag.pol - (e.clientY - drag.y) * 0.004, -0.5, 0.42); if (loop) loop.kick(); return; }
    const r = dom.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(field)[0], name = hit ? cells[hit.instanceId].name : null;
    if (name === hover) return; hover = name;
    const z = name && zoneOf(name);
    read.innerHTML = !name ? '<span>Point at the map to see how your car gets there</span>' : '<b>' + esc(label(name)) + '</b><span>' + (z === 'home' ? 'Home delivery · truck route Rotterdam → ' + esc(DEST[name][0]) : z === 'eu' ? 'Pickup · collect at one of 4 ports or 2 hubs' : 'Not in our delivery area yet') + '</span>';
    if (loop) loop.kick();
  });
  const end = () => { drag = null; stageEl.classList.remove('is-dragging'); };
  dom.addEventListener('pointerup', end); dom.addEventListener('pointercancel', end); dom.addEventListener('pointerleave', () => { hover = null; });

  const p = new THREE.Vector3(), tan = new THREE.Vector3(), q = new THREE.Vector3(), v = new THREE.Vector3();
  loop = animate(host, (t) => {
    if (born < 0) born = t;
    const age = loop.still ? 99 : t - born, wave = ((t * 2.2) % 26);
    /* columns rise outwards from Rotterdam once, then a soft pulse keeps travelling over them */
    cells.forEach((c, i) => {
      const grow = clamp((age - c.d * 0.11) / 0.7, 0, 1), e = 1 - Math.pow(1 - grow, 3), pulse = Math.exp(-Math.pow((c.d - wave) / 1.1, 2));
      m4.makeScale(1, Math.max(0.001, c.h * e + (c.zone === 'home' ? 0 : pulse * 0.05)), 1).setPosition(c.x, 0, c.z); field.setMatrixAt(i, m4);
      col.copy(BASE[c.zone]); if (c.name === hover) col.copy(HOT[c.zone]); else if (c.zone !== 'other') col.lerp(HOT[c.zone], pulse * 0.55); field.setColorAt(i, col);
    });
    field.instanceMatrix.needsUpdate = true; field.instanceColor.needsUpdate = true;
    for (const k of fleet) {
      const d = (t * 0.6 + k.off) % k.span, s = d / k.len, on = s <= 1 && age > 3; k.tractor.visible = k.trailer.visible = on; if (!on) continue;
      const u = k.dir > 0 ? s : 1 - s; k.curve.getPointAt(u, p); k.curve.getTangentAt(u, tan).multiplyScalar(k.dir); p.x += -tan.z * LANE; p.z += tan.x * LANE; p.y = TOP + 0.01;
      const pop = clamp(Math.min(s, 1 - s) / 0.015, 0, 1) * SCALE; k.tractor.scale.setScalar(pop); k.trailer.scale.setScalar(pop);
      k.tractor.position.copy(p); k.tractor.lookAt(p.x + tan.x, p.y, p.z + tan.z);
      const ub = clamp(u - k.dir * (k.trailerLen * SCALE) / k.len, 0, 1); k.curve.getPointAt(ub, q); k.curve.getTangentAt(ub, tan).multiplyScalar(k.dir); q.x += -tan.z * LANE; q.z += tan.x * LANE;
      k.trailer.position.copy(p); k.trailer.lookAt(p.x + (p.x - q.x), p.y, p.z + (p.z - q.z));
    }
    const az = cam.az + cam.userAz + (loop.still ? 0 : Math.sin(t * 0.1) * 0.18), pol = clamp(cam.pol + cam.userPol, 0.25, 1.3);
    camera.position.set(target.x + cam.dist * Math.sin(pol) * Math.sin(az), cam.dist * Math.cos(pol), target.z + cam.dist * Math.sin(pol) * Math.cos(az)); camera.lookAt(target.x, 0.2, target.z);
    renderer.render(scene, camera);
    tags.forEach((g) => { v.copy(g.pos).project(camera); const on = age > 2.5 && v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02; g.el.style.display = on ? '' : 'none'; if (on) g.el.style.transform = 'translate(-50%,-50%) translate(' + ((v.x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - v.y) / 2 * Hh).toFixed(1) + 'px)'; });
  });
  new ResizeObserver(size).observe(host); size();
}

document.querySelectorAll('[data-hex]').forEach((el) => {
  const io = new IntersectionObserver((es) => { if (!es[0].isIntersecting) return; io.disconnect(); build(el).catch((err) => { el.innerHTML = '<p class="dv-error">This map could not load: ' + esc(err.message) + '</p>'; console.error(err); }); }, { rootMargin: '300px' });
  io.observe(el);
});
