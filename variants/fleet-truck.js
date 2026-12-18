/* Procedural car-carrier models for the 3D delivery map previews. Preview only.
   Units: one truck is about 1.35 long before scaling; nose towards +z, wheels on y = 0.
   A truck is two bodies, tractor and trailer, so the trailer can swing behind in bends. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../map/vendor/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '../map/vendor/jsm/utils/BufferGeometryUtils.js';

const PAINTS = [0xE9EDF2, 0x20262E, 0xA8141C, 0x1D4E9E, 0x7A8794, 0xC9A227, 0x0F6B4F, 0xF4F5F7];

/* Shared materials per look, created once per scene. */
export function truckMaterials(look) {
  const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0.05 }, o || {}));
  const paint = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  if (look === 'clay') {
    const clay = std(0xF3F4F6, { roughness: 0.85 }), accent = std(0x12B886, { roughness: 0.6 });
    return { cab: clay, cabAccent: accent, glass: std(0xC9CED6, { roughness: 0.4 }), dark: std(0xD4D8DE, { roughness: 0.9 }), frame: clay, tyre: std(0xBFC5CD, { roughness: 0.9 }), rim: clay, box: clay, paints: [clay, clay, clay], glassCar: std(0xC9CED6, { roughness: 0.4 }), lamp: new THREE.MeshBasicMaterial({ color: 0xFFFFFF }), clay: true };
  }
  const dark = look === 'graphite';
  return {
    cab: paint(dark ? 0x232A33 : look === 'box' ? 0x1F86DB : 0xF2F5F8), cabAccent: paint(look === 'box' ? 0xF2F5F8 : 0x249AF3),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x08121C, roughness: 0.25, metalness: 0.1, envMapIntensity: 0.35 }),
    dark: std(0x161B21, { roughness: 0.75 }), frame: std(dark ? 0x3A4452 : 0xB3202A, { roughness: 0.45, metalness: 0.4 }),
    tyre: std(0x0E1114, { roughness: 0.95 }), rim: std(0xC8CFD8, { roughness: 0.3, metalness: 0.8 }),
    box: paint(look === 'boxBlue' ? 0x1F86DB : 0xF3F6F9),
    paints: PAINTS.map(paint), glassCar: new THREE.MeshPhysicalMaterial({ color: 0x0B141D, roughness: 0.1, metalness: 0.5, envMapIntensity: 1.4 }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xFFF1C2).multiplyScalar(2.2) })
  };
}

/* Collects geometry per material and merges it, so a whole body costs a handful of draw calls. */
class Body {
  constructor() { this.parts = new Map(); }
  add(geo, mat, x, y, z, rx, ry, rz) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)));
    g.translate(x || 0, y || 0, z || 0);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  box(w, h, d, mat, x, y, z, r) { return this.add(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
  build(shadows) {
    const group = new THREE.Group();
    this.parts.forEach((list, mat) => {
      list.forEach((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); Object.keys(g.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); }); });
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat); mesh.castShadow = !!shadows; mesh.receiveShadow = !!shadows; group.add(mesh);
    });
    return group;
  }
}

/* A side profile (length along x, height along y) extruded across the width, then turned so length runs along z. */
function profile(points, width, bevel) {
  const shape = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], p[1])));
  const b = bevel || 0;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
  geo.translate(0, 0, -(width - 2 * b) / 2); geo.rotateY(-Math.PI / 2);
  return geo;
}
const wheelGeo = (r, w) => { const g = new THREE.CylinderGeometry(r, r, w, 18); g.rotateZ(Math.PI / 2); return g; };

const CAR = {
  sedan: { len: 0.36, body: [[-0.18, 0.022], [-0.18, 0.058], [-0.165, 0.066], [-0.1, 0.07], [0.07, 0.068], [0.168, 0.06], [0.18, 0.05], [0.18, 0.022]], cabin: [[-0.115, 0.066], [-0.07, 0.108], [0.03, 0.108], [0.085, 0.066]] },
  suv: { len: 0.37, body: [[-0.185, 0.026], [-0.185, 0.07], [-0.17, 0.08], [0.09, 0.08], [0.172, 0.07], [0.185, 0.058], [0.185, 0.026]], cabin: [[-0.17, 0.078], [-0.15, 0.128], [0.035, 0.128], [0.085, 0.078]] },
  hatch: { len: 0.32, body: [[-0.16, 0.022], [-0.16, 0.06], [-0.148, 0.068], [0.07, 0.066], [0.15, 0.058], [0.16, 0.048], [0.16, 0.022]], cabin: [[-0.148, 0.066], [-0.118, 0.106], [0.02, 0.106], [0.07, 0.066]] }
};
function addCar(body, M, kind, paint, y, z, pitch) {
  const c = CAR[kind], w = 0.155, car = new Body();
  car.add(profile(c.body, w, 0.008), paint).add(profile(c.cabin, w * 0.86, 0.006), M.glassCar);
  const top = c.cabin[1][1];
  car.box(w * 0.8, 0.008, (c.cabin[2][0] - c.cabin[1][0]) * 0.96, paint, 0, top + 0.003, (c.cabin[1][0] + c.cabin[2][0]) / 2);
  [-c.len * 0.3, c.len * 0.3].forEach((wz) => [-1, 1].forEach((s) => car.add(wheelGeo(0.027, 0.022), M.tyre, s * (w / 2 - 0.008), 0.027, wz)));
  car.parts.forEach((list, mat) => list.forEach((g) => { if (pitch) g.rotateX(pitch); g.translate(0, y, z); if (!body.parts.has(mat)) body.parts.set(mat, []); body.parts.get(mat).push(g); }));
}

/* trailer side texture with the BidCars wordmark, for the enclosed transporter */
let sideTex = null;
function sideTexture(blue) {
  if (sideTex && sideTex.userData.blue === blue) return sideTex;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = blue ? '#1F86DB' : '#F3F6F9'; x.fillRect(0, 0, 1024, 256);
  x.fillStyle = blue ? '#166BB3' : '#249AF3'; x.fillRect(0, 196, 1024, 60);
  x.fillStyle = blue ? '#FFFFFF' : '#1B2430'; x.font = 'italic 900 120px "Plus Jakarta Sans", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('BIDCARS', 330, 104);
  x.save(); x.translate(190, 100); x.fillStyle = blue ? '#FFFFFF' : '#249AF3'; x.beginPath(); x.roundRect(-70, -70, 140, 140, 34); x.fill();
  x.fillStyle = blue ? '#1F86DB' : '#FFFFFF'; x.font = 'italic 900 112px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('B', 0, 6); x.restore();
  sideTex = new THREE.CanvasTexture(c); sideTex.colorSpace = THREE.SRGBColorSpace; sideTex.anisotropy = 8; sideTex.userData.blue = blue;
  return sideTex;
}

/**
 * look: 'carrier' (white and blue cab, red frame), 'graphite' (dark cab), 'clay' (all matte white), 'box' or 'boxBlue' (enclosed transporter)
 * loaded: an open carrier going home empty has no cars on its decks
 */
export function buildTruck(M, look, opts) {
  const o = Object.assign({ loaded: true, lights: false, shadows: true, seed: 0 }, opts || {});
  const enclosed = look === 'box' || look === 'boxBlue';

  /* ---- tractor: origin under the fifth wheel (the hitch), cab ahead of it ---- */
  const t = new Body();
  /* cab-over tractor: flat nose, a big raked windshield you can see from above, roof deflector behind it */
  const cabSide = [[0.12, 0.085], [0.12, 0.4], [0.25, 0.4], [0.268, 0.394], [0.392, 0.256], [0.402, 0.236], [0.402, 0.085]];
  t.add(profile(cabSide, 0.27, 0.012), M.cab);
  t.box(0.275, 0.055, 0.288, M.cabAccent, 0, 0.16, 0.26);                       // colour band around the cab
  t.add(new THREE.BoxGeometry(0.24, 0.178, 0.01), M.glass, 0, 0.329, 0.336, -0.733);                // windshield: wide, dark, raked so far back that it shows from above
  t.add(new THREE.BoxGeometry(0.05, 0.006, 0.012), M.dark, 0.05, 0.288, 0.382, -0.733);              // wiper
  [-1, 1].forEach((s) => { t.box(0.006, 0.095, 0.1, M.glass, s * 0.137, 0.32, 0.2); t.box(0.02, 0.06, 0.014, M.dark, s * 0.163, 0.3, 0.345); });   // side windows, mirrors
  t.box(0.25, 0.05, 0.02, M.dark, 0, 0.11, 0.402); t.box(0.2, 0.05, 0.008, M.dark, 0, 0.225, 0.406);                                            // bumper, grille
  t.add(profile([[0.13, 0.4], [0.13, 0.462], [0.19, 0.455], [0.245, 0.4]], 0.25, 0.008), M.cab);                                                              // roof fairing
  t.box(0.2, 0.045, 0.5, M.dark, 0, 0.1, 0.12);                                                                                              // chassis
  [[0.3, 0.022], [-0.02, 0.05], [0.07, 0.05]].forEach((a) => [-1, 1].forEach((s) => { t.add(wheelGeo(0.055, a[1]), M.tyre, s * (0.135 - a[1] / 2 + 0.01), 0.055, a[0]); t.add(wheelGeo(0.03, a[1] + 0.004), M.rim, s * (0.135 - a[1] / 2 + 0.01), 0.055, a[0]); }));
  [-1, 1].forEach((s) => t.box(0.045, 0.024, 0.006, M.lamp, s * 0.097, 0.17, 0.407));                                                       // headlights
  const tractor = t.build(o.shadows);

  /* ---- trailer: origin at the hitch, body runs back towards -z ---- */
  const r = new Body(), L = 0.98, back = -L + 0.06;
  const tail = new THREE.MeshBasicMaterial({ color: 0xFF2A1A });
  if (enclosed) {
    const side = M.side || (M.side = new THREE.MeshPhysicalMaterial({ map: sideTexture(look === 'boxBlue'), roughness: 0.35, metalness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
    r.box(0.262, 0.31, L, M.box, 0, 0.3, -L / 2 + 0.07, 0.018);
    [-1, 1].forEach((s) => { const p = new THREE.PlaneGeometry(L - 0.06, 0.25); p.rotateY(s * Math.PI / 2); r.add(p, side, s * 0.1325, 0.3, -L / 2 + 0.07); });
    r.box(0.2, 0.03, L - 0.12, M.dark, 0, 0.125, -L / 2 + 0.05);
    r.box(0.005, 0.26, 0.004, M.dark, 0, 0.3, back - 0.026);
  } else {
    [-1, 1].forEach((s) => {
      r.box(0.014, 0.02, L, M.frame, s * 0.118, 0.125, -L / 2 + 0.07); r.box(0.014, 0.018, L * 0.98, M.frame, s * 0.118, 0.33, -L / 2 + 0.09);
      [0.02, -0.3, -0.6, back + 0.01].forEach((z) => r.box(0.014, 0.21, 0.014, M.frame, s * 0.118, 0.23, z));
      r.add(new THREE.BoxGeometry(0.012, 0.012, 0.3), M.frame, s * 0.118, 0.225, -0.16, 0.62);                                  // diagonal brace
    });
    for (let i = 0; i < 9; i++) { const z = 0.03 - i * (L - 0.06) / 8; r.box(0.23, 0.008, 0.035, M.frame, 0, 0.118, z); r.box(0.23, 0.008, 0.035, M.frame, 0, 0.322, z); }
    r.box(0.18, 0.03, L * 0.7, M.dark, 0, 0.09, -L / 2 - 0.02);
    if (o.loaded) {
      const kinds = ['sedan', 'suv', 'hatch'], paints = M.paints, k = (i) => kinds[(o.seed + i) % 3], p = (i) => paints[(o.seed * 3 + i * 5) % paints.length];
      addCar(r, M, k(0), p(0), 0.124, -0.14); addCar(r, M, k(1), p(1), 0.124, -0.6);
      addCar(r, M, k(2), p(2), 0.328, -0.12, 0.03); addCar(r, M, k(3), p(3), 0.328, -0.56);
    }
  }
  [-0.62, -0.76, -0.9].forEach((z) => [-1, 1].forEach((s) => { r.add(wheelGeo(0.05, 0.05), M.tyre, s * 0.1, 0.05, z); r.add(wheelGeo(0.027, 0.054), M.rim, s * 0.1, 0.05, z); }));
  [-1, 1].forEach((s) => r.box(0.035, 0.02, 0.006, tail, s * 0.095, 0.15, back - 0.03));
  const trailer = r.build(o.shadows);

  if (o.lights) { /* soft headlight pool on the road, night scenes only */
const pool = new THREE.CircleGeometry(0.55, 24, Math.PI / 2 - 0.42, 0.84); pool.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(pool, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xFFE9A8).multiplyScalar(1.5), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(0, 0.012, 0.41); tractor.add(beam);
  }
  return { tractor, trailer, tail, hitchToFront: 0.41, trailerLen: 0.72, length: 1.39 };
}
