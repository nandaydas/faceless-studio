// The main object of a designed place: its shapes, real size and where the camera looks for a close-up of one part. No canvas here: the framing checks run it too.
import * as THREE from 'three';
import type {V3} from '../../hotel-tv/src/engine/core/clock';
import {at, rb, merge, ball, HP, type Geo} from './geo';
import {P, OBJ, objTop, ownAt, type Part, type Place} from './project';
const DEG = Math.PI / 180, O3: V3 = [0, 0, 0];
const vase = new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.27, 0.05], [0.4, 0.25], [0.5, 0.52], [0.44, 0.74], [0.25, 0.88], [0.24, 0.93], [0.33, 1], [0.27, 1], [0.19, 0.93]].map(([x, y]) => new THREE.Vector2(x, y - 0.5)), 40);
const horn = (h: number, r: number) => new THREE.ConeGeometry(r, h, 10);
/** any geometry squeezed into a 1 x 1 x 1 box around its middle */
const unit = (g: Geo) => { g.computeBoundingBox(); const b = g.boundingBox!, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); return g.scale(1 / s.x, 1 / s.y, 1 / s.z); };
/** a dragon's head and neck looking to +z with its jaws wide open */
const dragon = unit(merge([
  ...Array.from({length: 7}, (_, i) => { const u = i / 6; return at(ball, [0, 0.62 - 0.5 * Math.cos(u * 1.5) + 0.12 * u, -1.15 + 1.0 * u], [0.5 - u * 0.5, 0, 0], [0.3 - 0.07 * u, 0.3 - 0.06 * u, 0.24]); }),   // neck
  ...Array.from({length: 6}, (_, i) => { const u = i / 5; return at(horn(0.24, 0.05), [0, 0.98 - 0.5 * Math.cos(u * 1.5) + 0.12 * u, -1.15 + 0.95 * u], [-0.75, 0, 0], [0.5, 1, 1.4]); }),   // spines
  at(ball, [0, 0.72, 0.0], O3, [0.29, 0.25, 0.33]), at(rb(0.36, 0.2, 0.62, 0.08), [0, 0.68, 0.42], [0.1, 0, 0]), at(ball, [0, 0.72, 0.72], O3, [0.2, 0.13, 0.14]), at(rb(0.3, 0.1, 0.6, 0.045), [0, 0.36, 0.3], [0.62, 0, 0]),   // skull, snout, jaw
  ...[-1, 1].flatMap((s) => [at(ball, [s * 0.18, 0.88, 0.14], O3, [0.09, 0.09, 0.11]), at(rb(0.1, 0.05, 0.26, 0.02), [s * 0.18, 0.97, 0.16], [0.35, 0, s * 0.3]), at(ball, [s * 0.09, 0.83, 0.78], O3, [0.055, 0.05, 0.06]), at(horn(0.62, 0.065), [s * 0.2, 1.05, -0.28], [-1.05, 0, s * -0.3]), at(horn(0.32, 0.05), [s * 0.34, 0.72, -0.14], [-0.9, 0, s * -1.1]),
    ...[0.3, 0.45, 0.6, 0.72].flatMap((z, i) => [at(horn(0.13, 0.026), [s * 0.15, 0.54 - 0.02 * i, z], [Math.PI, 0, 0]), at(horn(0.1, 0.022), [s * 0.12, 0.5 - (z - 0.02) * 0.62 + 0.1, z * 0.82], [0.3, 0, 0])])]),
]));
/** a frog sitting up with its mouth open to the sky */
const frog = unit(merge([at(ball, [0, 0.34, -0.06], [-0.5, 0, 0], [0.3, 0.38, 0.3]), at(ball, [0, 0.66, 0.1], [-0.45, 0, 0], [0.31, 0.13, 0.29]), at(new THREE.TorusGeometry(0.24, 0.055, 10, 28).rotateX(HP), [0, 0.8, 0.1], [0.25, 0, 0], [1.1, 1, 1]), at(ball, [0, 0.8, -0.2], [-0.9, 0, 0], [0.27, 0.08, 0.2]),
  ...[-1, 1].flatMap((s) => [at(ball, [s * 0.18, 0.95, -0.2], O3, [0.09, 0.1, 0.09]), at(ball, [s * 0.32, 0.17, -0.16], [0, s * 0.4, 0], [0.15, 0.18, 0.28]), at(ball, [s * 0.36, 0.04, 0.14], [0, s * 0.3, 0], [0.12, 0.04, 0.2]), at(new THREE.CylinderGeometry(0.055, 0.07, 0.46, 12), [s * 0.23, 0.24, 0.24], [-0.2, 0, s * 0.16]), at(ball, [s * 0.27, 0.03, 0.34], O3, [0.12, 0.035, 0.12])])]));
const sized = (g: Geo) => (w: number, h: number, d: number) => at(g, O3, O3, [w, h, d]);
const SHAPE: Record<Part['shape'], (w: number, h: number, d: number) => Geo> = {
  box: (w, h, d) => rb(w, h, d, Math.min(w, h, d) * 0.12), ball: (w, h, d) => at(ball, O3, O3, [w / 2, h / 2, d / 2]), cylinder: sized(new THREE.CylinderGeometry(0.5, 0.5, 1, 32)), cone: sized(new THREE.ConeGeometry(0.5, 1, 32)),
  dome: (w, h, d) => at(new THREE.SphereGeometry(0.5, 32, 14, 0, Math.PI * 2, 0, HP), [0, -h / 2, 0], O3, [w, h * 2, d]), vase: sized(vase), ring: (w, h, d) => at(new THREE.TorusGeometry(0.42, 0.08, 12, 40).rotateX(HP), O3, O3, [w, h / 0.16, d]), dragon: sized(dragon), frog: sized(frog),
};
export type Obj = {geos: Geo[]; k: number; p: V3; w: number; h: number; base: number; x: number; focus: [V3, number]};
const MADE = new Map<number, Obj | null>();
export const objOf = (i: number): Obj | null => { if (!MADE.has(i)) MADE.set(i, make(P.places[i])); return MADE.get(i)!; };
const make = (pl: Place): Obj | null => {
  const o = pl?.object; if (!o) return null;
  const one = o.parts.map((q) => at(SHAPE[q.shape](q.w, q.h, q.d), [q.x, q.y, q.z], [q.rx * DEG, q.ry * DEG, q.rz * DEG])), geos = one.map((g, n) => merge(Array.from({length: o.parts[n].copies}, (_, j) => at(g, O3, [0, (j / o.parts[n].copies) * Math.PI * 2, 0]))));
  const b = new THREE.Box3(); geos.forEach((g) => { g.computeBoundingBox(); b.union(g.boundingBox!); }); const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.min(o.height / Math.max(0.01, s.y), OBJ.w / Math.max(0.01, s.x, s.z)), h = s.y * k, w = Math.max(s.x, s.z) * k, base = o.stand ? objTop(h) : 0, p: V3 = [-c.x * k, -b.min.y * k, -c.z * k], x = w > 1.2 ? 0.3 : 0.02;
  const g = one[Math.min(o.focus, one.length - 1)]; g.computeBoundingBox(); const fs = g.boundingBox!.getSize(new THREE.Vector3()), fc = g.boundingBox!.getCenter(new THREE.Vector3());
  return {geos, k, p, w, h, base, x, focus: [[x + p[0] + fc.x * k, base + p[1] + fc.y * k, OBJ.z + p[2] + fc.z * k], Math.max(0.2, (Math.max(fs.x, fs.y, fs.z) * k) / 2)]};
};
export const objAt = (i: number, q: V3): V3 => [ownAt(i)[0] + q[0], q[1], q[2]];
