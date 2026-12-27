// The main object of a designed place: its shapes, real size and where the camera looks for a close-up of one part. No canvas here: the framing checks run it too.
import * as THREE from 'three';
import type {V3} from '../../hotel-tv/src/engine/core/clock';
import {at, rb, merge, ball, HP, type Geo} from './geo';
import {P, OBJ, objTop, ownAt, type Part, type Place} from './project';
const DEG = Math.PI / 180, O3: V3 = [0, 0, 0];
const vase = new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.27, 0.05], [0.4, 0.25], [0.5, 0.52], [0.44, 0.74], [0.25, 0.88], [0.24, 0.93], [0.33, 1], [0.27, 1], [0.19, 0.93]].map(([x, y]) => new THREE.Vector2(x, y - 0.5)), 40);
const TILE = 0.5, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** flat faces: the surface runs at its real size on every side */
export const boxUV = (g: Geo) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (x > y && x > z) u.setXY(i, p.getZ(i) / TILE, p.getY(i) / TILE); else if (y > z) u.setXY(i, p.getZ(i) / TILE, p.getX(i) / TILE); else u.setXY(i, p.getX(i) / TILE, p.getY(i) / TILE); } return g; };
/** round things: whole tiles around, real size upward; flat ends as seen from above */
const wrapUV = (g: Geo, around: number, up: number) => { const u = g.attributes.uv, N = g.attributes.normal, p = g.attributes.position, a = Math.max(1, Math.round(around / TILE)), b = Math.max(0.12, up / TILE); for (let i = 0; i < u.count; i++) if (Math.abs(N.getY(i)) > 0.96) u.setXY(i, p.getX(i) / TILE, p.getZ(i) / TILE); else u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; };
/** a smooth body drawn through rings: [x, y, z, half width, half height]; the rings stand across the path */
const loft = (rings: number[][], seg = 26, tile = 0.42): Geo => {
  const P = new THREE.CatmullRomCurve3(rings.map(([x, y, z]) => V(x, y, z))), n = rings.length * 5, pos: number[] = [], uv: number[] = [], idx: number[] = [], len = P.getLength(), R = Math.max(...rings.map((q) => q[3] + q[4]));
  const sz = (t: number, k: number) => { const u = t * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(u)), a = u - i, g = (j: number) => rings[Math.min(rings.length - 1, Math.max(0, j))][k], [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return Math.max(0.002, 0.5 * (2 * p1 + (p2 - p0) * a + (2 * p0 - 5 * p1 + 4 * p2 - p3) * a * a + (3 * p1 - p0 - 3 * p2 + p3) * a * a * a)); };
  for (let i = 0; i <= n; i++) { const t = i / n, c = P.getPoint(t), d = P.getTangent(t), side = Math.abs(d.x) > 0.95 ? V(0, 0, 1) : V(1, 0, 0).addScaledVector(d, -d.x).normalize(), up = d.clone().cross(side).normalize(), w = sz(t, 3), h = sz(t, 4); for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, q = c.clone().addScaledVector(side, Math.cos(a) * w).addScaledVector(up, Math.sin(a) * h); pos.push(q.x, q.y, q.z); uv.push((j / seg) * Math.max(1, Math.round((R * Math.PI) / tile)), (t * len) / tile); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (seg + 1), b = a + seg, q = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, q.x, q.y, q.z); N.setXYZ(b, q.x, q.y, q.z); }
  return at(g, O3); };
/** a horn, tooth or claw: tapers along a bent line */
const spike = (a: V3, b: V3, c: V3, r: number, seg = 10) => loft([[...a, r, r], [...b, r * 0.62, r * 0.62], [...c, 0.003, 0.003]], seg, 0.3);
const orb = (x: number, y: number, z: number, a: number, b = a, c = a, r: V3 = O3) => at(ball, [x, y, z], r, [a, b, c]);
/** animals come in layers with their own surfaces: body, ivory (teeth, horns), eye, dark (pupils, mouth) */
export type Layer = 'body' | 'ivory' | 'eye' | 'dark' | 'core';
type Beast = Partial<Record<Layer, Geo>>;
const unitAll = (o: Record<string, Geo[]>): Beast => { const m = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, merge(v)])), b = new THREE.Box3(); Object.values(m).forEach((g) => { g.computeBoundingBox(); b.union(g.boundingBox!); }); const s = b.getSize(V(0, 0, 0)), c = b.getCenter(V(0, 0, 0)); Object.values(m).forEach((g) => { g.translate(-c.x, -c.y, -c.z); g.scale(1 / s.x, 1 / s.y, 1 / s.z); }); return m; };
const LR = [-1, 1], BEAD = new THREE.SphereGeometry(1, 8, 6);
/** a dragon's head and neck looking to +z with its jaws wide open */
const dragon = () => { const neck: [number, number, number][] = [[-1.2, 0.02, 0.3], [-1.0, 0.1, 0.285], [-0.8, 0.27, 0.25], [-0.6, 0.45, 0.22], [-0.42, 0.57, 0.205], [-0.22, 0.65, 0.2]];
  const body = [loft(neck.map(([z, y, r]) => [0, y, z, r * 0.92, r])), loft([[0, 0.62, -0.38, 0.15, 0.15], [0, 0.68, -0.22, 0.235, 0.2], [0, 0.735, -0.02, 0.262, 0.2], [0, 0.755, 0.14, 0.215, 0.155], [0, 0.725, 0.3, 0.158, 0.108], [0, 0.71, 0.48, 0.138, 0.085], [0, 0.725, 0.64, 0.165, 0.095], [0, 0.715, 0.78, 0.152, 0.085], [0, 0.685, 0.86, 0.09, 0.05], [0, 0.675, 0.88, 0.01, 0.01]], 30),
    loft([[0, 0.55, -0.2, 0.16, 0.1], [0, 0.49, -0.04, 0.2, 0.08], [0, 0.38, 0.14, 0.165, 0.056], [0, 0.26, 0.34, 0.13, 0.044], [0, 0.17, 0.52, 0.115, 0.044], [0, 0.13, 0.62, 0.07, 0.034], [0, 0.125, 0.65, 0.01, 0.01]]), spike([0, 0.15, 0.5], [0, 0.04, 0.5], [0, -0.06, 0.4], 0.045)];
  const ivory: Geo[] = [], eye: Geo[] = [], dark: Geo[] = [loft([[0, 0.55, -0.12, 0.12, 0.05], [0, 0.47, 0.12, 0.1, 0.03], [0, 0.36, 0.34, 0.085, 0.024], [0, 0.34, 0.5, 0.06, 0.018], [0, 0.39, 0.6, 0.01, 0.006]], 14)];
  for (let i = 0; i < 11; i++) { const u = i / 10, k = u * (neck.length - 1), j = Math.min(neck.length - 2, Math.floor(k)), a = k - j, f = (n: number) => neck[j][n] + (neck[j + 1][n] - neck[j][n]) * a, y = f(1) + f(2) * 0.86, z = f(0) - 0.05 * (1 - u), h = 0.13 + 0.09 * Math.sin(u * 3.1); body.push(at(spike([0, 0, 0], [0, h * 0.6, -h * 0.3], [0, h, -h * 0.95], 0.07), [0, y, z], O3, [0.35, 1, 1])); }
  for (const s of LR) {
    body.push(loft([[s * 0.1, 0.8, 0.27, 0.02, 0.015], [s * 0.18, 0.88, 0.17, 0.045, 0.032], [s * 0.235, 0.9, 0.03, 0.05, 0.036], [s * 0.26, 0.86, -0.12, 0.02, 0.02]], 12), orb(s * 0.2, 0.6, 0.0, 0.085, 0.1, 0.13), new THREE.TorusGeometry(0.036, 0.017, 8, 18) as Geo);
    body[body.length - 1] = at(body[body.length - 1], [s * 0.088, 0.785, 0.72], [-0.9, s * 0.5, 0]); dark.push(orb(s * 0.088, 0.783, 0.722, 0.026, 0.014, 0.026)); eye.push(orb(s * 0.196, 0.835, 0.14, 0.062, 0.058, 0.062)); dark.push(orb(s * 0.228, 0.842, 0.182, 0.014, 0.04, 0.026, [0, s * 0.6, 0]));
    ivory.push(spike([s * 0.13, 0.88, -0.14], [s * 0.21, 1.1, -0.42], [s * 0.25, 1.12, -0.82], 0.062, 14)); for (const [dy, dz, l] of [[0, 0, 0.36], [-0.12, 0.02, 0.29], [-0.22, 0.05, 0.22]]) body.push(at(spike([s * 0.22, 0.72 + dy, -0.16 + dz], [s * 0.34, 0.76 + dy, -0.32 + dz], [s * (0.36 + l * 0.3), 0.8 + dy * 1.3, -0.3 - l], 0.05, 10), O3));
    body.push(loft([[s * 0.13, 0.72, 0.74, 0.014, 0.014], [s * 0.26, 0.74, 0.84, 0.012, 0.012], [s * 0.36, 0.66, 0.74, 0.01, 0.01], [s * 0.42, 0.7, 0.56, 0.007, 0.007], [s * 0.5, 0.78, 0.46, 0.003, 0.003]], 8));
    [0.26, 0.36, 0.46, 0.56, 0.65, 0.74, 0.8].forEach((z, i) => { const l = i === 5 ? 0.17 : 0.075 + 0.03 * (i % 2), x = s * (z > 0.6 ? 0.125 : 0.115 + 0.03 * (0.5 - z)); ivory.push(spike([x, 0.665, z], [x, 0.665 - l * 0.6, z + 0.004], [x * 0.96, 0.665 - l, z - 0.02], 0.02)); });
    [0.16, 0.26, 0.36, 0.45, 0.53, 0.59].forEach((z, i) => { const y = 0.42 - (z - 0.14) * 0.6, l = i === 4 ? 0.14 : 0.07; ivory.push(spike([s * (0.135 - 0.05 * z), y - 0.01, z], [s * (0.135 - 0.05 * z), y + l * 0.6, z + 0.02], [s * (0.13 - 0.05 * z), y + l, z + 0.01], 0.017)); });
  } return unitAll({body, ivory, eye, dark}); };
/** a sitting frog with its mouth open to the sky */
const frog = () => { const bowl = new THREE.LatheGeometry([[0.02, -0.2], [0.17, -0.16], [0.27, -0.04], [0.305, 0.06], [0.31, 0.1], [0.295, 0.125], [0.27, 0.115], [0.255, 0.08], [0.2, -0.02], [0.02, -0.06]].map(([x, y]) => new THREE.Vector2(x, y)), 40), r = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const body = [loft([[0, 0.08, -0.44, 0.03, 0.03], [0, 0.17, -0.38, 0.2, 0.13], [0, 0.3, -0.24, 0.3, 0.22], [0, 0.44, -0.08, 0.315, 0.25], [0, 0.56, 0.02, 0.28, 0.24], [0, 0.68, 0.07, 0.2, 0.18]], 30), at(wrapUV(bowl.clone(), 1.9, 0.6), [0, 0.7, 0.13], [0.22, 0, 0], [1.02, 1, 0.95]), loft([[0, 0.72, -0.12, 0.2, 0.05], [0, 0.84, -0.17, 0.285, 0.055], [0, 0.98, -0.2, 0.255, 0.05], [0, 1.1, -0.19, 0.15, 0.036], [0, 1.15, -0.18, 0.02, 0.01]], 26)];
  const eye: Geo[] = [], dark: Geo[] = [at(ball, [0, 0.7, 0.13], [0.22, 0, 0], [0.24, 0.03, 0.225])];
  for (let i = 0; i < 46; i++) { const u = 0.1 + 0.75 * r(), a = Math.PI * (0.1 + 0.8 * r()), z = -0.4 + 0.42 * u, y = 0.12 + 0.46 * u, R = 0.12 + 0.2 * Math.sin(u * 2.6), q = 0.008 + 0.018 * r(); body.push(at(BEAD, [Math.cos(a) * R * 1.02, y + Math.sin(a) * R * 0.66, z - Math.sin(a) * R * 0.66], O3, [q, q, q])); }
  for (const s of LR) { eye.push(orb(s * 0.17, 0.99, -0.27, 0.078)); dark.push(orb(s * 0.185, 1.015, -0.208, 0.042, 0.018, 0.02)); body.push(orb(s * 0.17, 0.985, -0.295, 0.095, 0.098, 0.08), loft([[s * 0.08, 1.04, -0.23, 0.012, 0.012], [s * 0.17, 1.075, -0.235, 0.02, 0.014], [s * 0.255, 1.03, -0.25, 0.012, 0.012]], 8),
      loft([[s * 0.2, 0.3, -0.3, 0.1, 0.1], [s * 0.32, 0.27, -0.16, 0.135, 0.15], [s * 0.4, 0.2, 0.02, 0.1, 0.11], [s * 0.42, 0.13, 0.13, 0.04, 0.05]], 20), loft([[s * 0.41, 0.15, 0.12, 0.045, 0.05], [s * 0.38, 0.07, -0.02, 0.05, 0.045], [s * 0.36, 0.035, -0.14, 0.04, 0.03]], 14),
      loft([[s * 0.24, 0.5, 0.06, 0.075, 0.08], [s * 0.33, 0.36, 0.13, 0.062, 0.066], [s * 0.34, 0.24, 0.24, 0.045, 0.048], [s * 0.27, 0.1, 0.33, 0.038, 0.04], [s * 0.26, 0.04, 0.35, 0.045, 0.03]], 16));
    for (let i = 0; i < 4; i++) { const a = s * (-0.5 + i * 0.42), x = s * 0.26, z = 0.35, l = 0.17; body.push(loft([[x, 0.035, z, 0.022, 0.018], [x + Math.sin(a) * l * 0.55, 0.03, z + Math.cos(a) * l * 0.55, 0.014, 0.012], [x + Math.sin(a) * l, 0.02, z + Math.cos(a) * l, 0.023, 0.014], [x + Math.sin(a) * l * 1.1, 0.018, z + Math.cos(a) * l * 1.1, 0.004, 0.004]], 8)); const b = s * (0.1 + i * 0.33), X = s * 0.37, Z = -0.08; body.push(loft([[X, 0.035, Z, 0.03, 0.022], [X + Math.sin(b) * 0.16, 0.028, Z + Math.cos(b) * 0.2, 0.015, 0.012], [X + Math.sin(b) * 0.28, 0.02, Z + Math.cos(b) * 0.34, 0.024, 0.013], [X + Math.sin(b) * 0.3, 0.018, Z + Math.cos(b) * 0.36, 0.004, 0.004]], 8)); } }
  return unitAll({body, eye, dark}); };
/** a broken stone: a ball cut by random flat faces, a little uneven */
const rock = () => { const g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position; let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cut = Array.from({length: 15}, () => ({n: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: 0.68 + 0.26 * r()})); const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const {n, d} of cut) { const q = v.dot(n) - d; if (q > 0) v.addScaledVector(n, -q * 0.93); } v.multiplyScalar(1 + 0.025 * Math.sin(v.x * 9 + v.y * 7) * Math.sin(v.z * 11)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return unitAll({body: [boxUV(at(g, O3))]}); };
/** a fire: twisting tongues, an outer flame around a hot core */
const flame = () => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, tongue = (R: number, h: number, w: number, a: number) => { const x = Math.cos(a) * R, z = Math.sin(a) * R, b = 0.09 * (r() - 0.5), c = 0.2 * (r() - 0.5); return loft([[x, 0, z, w * 0.5, w * 0.5], [x * 1.12, h * 0.17, z * 1.12, w, w], [x * 0.95 + b, h * 0.4, z * 0.95, w * 0.78, w * 0.78], [x * 0.6 + c, h * 0.64, z * 0.6 + b, w * 0.42, w * 0.42], [x * 0.45 - b, h * 0.85, z * 0.45 - c * 0.5, w * 0.17, w * 0.17], [x * 0.4 + c * 0.7, h, z * 0.4, 0.003, 0.003]], 14); };
  return unitAll({body: [...Array.from({length: 9}, (_, i) => tongue(0.2, 0.42 + 0.4 * r(), 0.1, i * 0.7)), tongue(0.03, 1, 0.16, 0.4), tongue(0.1, 0.8, 0.13, 2.6)], core: [tongue(0.02, 0.62, 0.115, 1), ...[0.3, 1.7, 3.1, 4.6].map((a) => tongue(0.17, 0.36, 0.07, a))].map((g) => at(g, [0, 0.02, 0.09]))}); };
const MAKE = {dragon, frog, rock, flame}, BEAST = new Map<string, Beast>(), isBeast = (k: string): k is keyof typeof MAKE => k in MAKE, beast = (k: keyof typeof MAKE) => { let b = BEAST.get(k); if (!b) BEAST.set(k, b = MAKE[k]()); return b; };
const sized = (g: Geo) => (w: number, h: number, d: number) => at(g, O3, O3, [w, h, d]);
const SHAPE: Record<Exclude<Part['shape'], keyof typeof MAKE>, (w: number, h: number, d: number) => Geo> = {
  box: (w, h, d) => boxUV(at(rb(w, h, d, Math.min(0.03, Math.min(w, h, d) * 0.12)), O3)), ball: (w, h, d) => at(ball, O3, O3, [w / 2, h / 2, d / 2]), cylinder: sized(new THREE.CylinderGeometry(0.5, 0.5, 1, 32)), cone: sized(new THREE.ConeGeometry(0.5, 1, 32)),
  dome: (w, h, d) => at(new THREE.SphereGeometry(0.5, 32, 14, 0, Math.PI * 2, 0, HP), [0, -h / 2, 0], O3, [w, h * 2, d]), vase: sized(vase), ring: (w, h, d) => at(new THREE.TorusGeometry(0.42, 0.08, 12, 40).rotateX(HP), O3, O3, [w, h / 0.16, d]),
};
/** all layers of a part at its real size */
const layers = (q: Part): [Layer, Geo][] => isBeast(q.shape) ? (Object.entries(beast(q.shape)) as [Layer, Geo][]).map(([k, g]) => [k, at(g, O3, O3, [q.w, q.h, q.d])]) : [['body', q.shape === 'box' ? SHAPE.box(q.w, q.h, q.d) : wrapUV(SHAPE[q.shape](q.w, q.h, q.d), (Math.PI * (q.w + q.d)) / 2, q.shape === 'ring' ? q.h * 3 : q.h)]];
export type Obj = {geos: {g: Geo; part: number; layer: Layer; turns: number[]}[]; k: number; p: V3; w: number; h: number; base: number; x: number; focus: [V3, number]; fall: V3; drop: V3};
const MADE = new Map<number, Obj | null>();
export const objOf = (i: number): Obj | null => { if (!MADE.has(i)) MADE.set(i, make(P.places[i])); return MADE.get(i)!; };
const make = (pl: Place): Obj | null => {
  const o = pl?.object; if (!o) return null;
  const one = o.parts.map((q) => layers(q).map(([layer, g]) => ({layer, g: at(g, [q.x, q.y, q.z], [q.rx * DEG, q.ry * DEG, q.rz * DEG])})));
  // copies are the same geometry placed again: eight detailed frogs baked together ran the graphics memory out
  const geos = one.flatMap((l, n) => l.map((q) => ({part: n, ...q, turns: Array.from({length: o.parts[n].copies}, (_, j) => (j / o.parts[n].copies) * Math.PI * 2)})));
  const b = new THREE.Box3(), v = V(0, 0, 0); geos.forEach(({g, turns}) => { const p = g.attributes.position; for (const t of turns) { const C = Math.cos(t), S = Math.sin(t); for (let i = 0; i < p.count; i += 3) b.expandByPoint(v.set(p.getX(i) * C + p.getZ(i) * S, p.getY(i), p.getZ(i) * C - p.getX(i) * S)); } }); const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.min(o.height / Math.max(0.01, s.y), OBJ.w / Math.max(0.01, s.x, s.z)), h = s.y * k, w = Math.max(s.x, s.z) * k, base = o.stand ? objTop(h) : 0, p: V3 = [-c.x * k, -b.min.y * k, -c.z * k], x = w > 1.2 ? 0.3 : 0.02;
  const g = one[Math.min(o.focus, one.length - 1)][0].g; g.computeBoundingBox(); const fs = g.boundingBox!.getSize(new THREE.Vector3()), fc = g.boundingBox!.getCenter(new THREE.Vector3());
  // where the loose part lands: in the open mouth (or on top) of a part right under it, else on the floor. fall = that spot, drop = the way there
  const size = (n: number) => { const q = new THREE.Box3(); one[n].forEach(({g}) => { g.computeBoundingBox(); q.union(g.boundingBox!); }); return q; }, L = Math.min(o.loose ?? o.focus, one.length - 1), A = size(L), m = A.getCenter(new THREE.Vector3()), r = (A.max.y - A.min.y) / 2;
  const under = one.map((_, n) => n).filter((n) => n !== L).map((n) => ({q: size(n), beast: isBeast(o.parts[n].shape)})).filter(({q}) => q.max.y < A.min.y + r * 0.5 && Math.abs(m.x - (q.min.x + q.max.x) / 2) < (q.max.x - q.min.x) / 2 && m.z > q.min.z - 0.1 && m.z < q.max.z + 0.1).sort((a, b) => b.q.max.y - a.q.max.y)[0];
  const to: V3 = under ? [m.x, under.q.max.y + r * (under.beast ? 0.1 : 1), under.beast ? (under.q.min.z + under.q.max.z) / 2 : m.z] : [m.x, (-base - p[1]) / k + r, m.z + r];
  return {geos, k, p, w, h, base, x, fall: [to[0], to[1] - r, to[2]], drop: [0, to[1] - m.y, to[2] - m.z], focus: [[x + p[0] + fc.x * k, base + p[1] + fc.y * k, OBJ.z + p[2] + fc.z * k], Math.max(0.2, (Math.max(fs.x, fs.y, fs.z) * k) / 2)]};
};
export const objAt = (i: number, q: V3): V3 => [ownAt(i)[0] + q[0], q[1], q[2]];
