// bastion: modelling helpers (rounded boxes, merged geometry, cloth, glows, lamps). The sets skip the ink pass (layer 3).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {now, lampCol} from './light';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {V3} from '../../engine/src/engine/core/clock';
import {cv, tx, rnd} from './kit';
export const L = 3, HP = Math.PI / 2;
export type Geo = THREE.BufferGeometry;
export const at = (g: Geo, p: V3, r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
export const rb = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const merge = (a: Geo[]) => mergeGeometries(a)!;
export const cyl = (r: number, h: number, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 20);
export const Me: React.FC<{g: Geo; m: THREE.Material; p?: V3; r?: V3; s?: V3 | number; cast?: boolean; order?: number}> = ({g, m, p, r, s = 1, cast = true, order = 0}) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s} layers={L} castShadow={cast} receiveShadow renderOrder={order} />;

/** folds of heavy cloth: a wavy sheet, deeper folds toward the hem */
export const drape = (w: number, h: number, folds: number, depth: number, seed: number) => { const g = new THREE.PlaneGeometry(w, h, folds * 10, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = 0.75 + 0.35 * (0.5 - y / h), u = (x / w + 0.5) * folds * Math.PI * 2; p.setZ(i, (Math.sin(u + 0.5 * Math.sin(u * 0.37 + seed)) * 0.7 + 0.3 * Math.sin(u * 2 + seed)) * depth * k); p.setX(i, x + Math.cos(u) * depth * 0.35); } g.computeVertexNormals(); return g; };

let TX: ReturnType<typeof mkCanvases> | null = null;
export const canvases = () => (TX ??= mkCanvases());
const mkCanvases = () => {
  const noise = (g: CanvasRenderingContext2D, w: number, h: number, a: number, r: () => number, n = 26000) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,235,220,${a * r()})` : `rgba(10,0,20,${a * 1.6 * r()})`; g.fillRect(r() * w, r() * h, 1.6, 1.6 + r() * 2); } };
  const [c, g] = cv(1024, 1024), r = rnd(11); g.fillStyle = '#3a1626'; g.fillRect(0, 0, 1024, 1024);   // carpet: overlapping scales in plum, wine and old gold
  for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) { const x = i * 128 + (j % 2 ? 64 : 0), y = j * 128; for (const [q, col] of [[62, '#6b1f36'], [47, '#2a1230'], [33, '#a8743a'], [25, '#4a1830'], [11, '#c89a55']] as [number, string][]) { g.beginPath(); g.moveTo(x, y - q * 1.25); g.quadraticCurveTo(x + q * 1.05, y - q * 0.2, x, y + q * 1.25); g.quadraticCurveTo(x - q * 1.05, y - q * 0.2, x, y - q * 1.25); g.fillStyle = col; g.fill(); } }
  noise(g, 1024, 1024, 0.2, r, 60000); const carpet = tx(c); carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.anisotropy = 12;
  const [c2, g2] = cv(512, 512), r2 = rnd(5); g2.fillStyle = '#808080'; g2.fillRect(0, 0, 512, 512); noise(g2, 512, 512, 0.5, r2, 50000); const fuzz = new THREE.CanvasTexture(c2); fuzz.wrapS = fuzz.wrapT = THREE.RepeatWrapping;
  const [c3, g3] = cv(256, 256), rg = g3.createRadialGradient(128, 128, 0, 128, 128, 128); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,255,255,.5)'); rg.addColorStop(0.6, 'rgba(255,255,255,.12)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g3.fillStyle = rg; g3.fillRect(0, 0, 256, 256); const glow = tx(c3);
  const [c4, g4] = cv(1024, 512), r4 = rnd(3); g4.fillStyle = '#4a2416'; g4.fillRect(0, 0, 1024, 512); for (let i = 0; i < 900; i++) { const y = r4() * 512; g4.strokeStyle = r4() > 0.5 ? `rgba(150,84,46,${0.25 * r4()})` : `rgba(20,6,4,${0.4 * r4()})`; g4.lineWidth = 0.6 + r4() * 2; g4.beginPath(); g4.moveTo(0, y); g4.bezierCurveTo(300, y + 14 * (r4() - 0.5), 700, y + 20 * (r4() - 0.5), 1024, y); g4.stroke(); } const wood = tx(c4); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  return {carpet, fuzz, glow, wood};
};
const plane = new THREE.PlaneGeometry(1, 1), ball = new THREE.SphereGeometry(1, 28, 18);
const std = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o), lit = (color: string) => new THREE.MeshBasicMaterial({color, toneMapped: false});
const cloth = (color: string, sheen: string) => std({color, roughness: 0.82, sheen: 1, sheenRoughness: 0.42, sheenColor: new THREE.Color(sheen), bumpMap: canvases().fuzz, bumpScale: 0.6});
const glows = new Map<string, THREE.MeshBasicMaterial>();
const Glow: React.FC<{p: V3; s: [number, number]; c: string; o: number; r?: V3}> = ({p, s, c, o, r}) => { const k = c + p.join() + s.join(); let m = glows.get(k); if (!m) glows.set(k, m = new THREE.MeshBasicMaterial({color: c, map: canvases().glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false})); m.opacity = o * now.glow; return <Me g={plane} m={m} p={p} r={r} s={[s[0], s[1], 1]} cast={false} order={4} />; };
const Live: React.FC<{w: number; h: number; p: V3; s: [number, number]; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void}> = ({w, h, p, s, draw}) => { const o = useMemo(() => { const [c, g] = cv(w, h), t = tx(c); return {g, t, m: new THREE.MeshBasicMaterial({map: t, toneMapped: false})}; }, [w, h]); draw(o.g, w, h); o.t.needsUpdate = true; return <Me g={plane} m={o.m} p={p} s={[s[0], s[1], 1]} cast={false} />; };
const Point: React.FC<{p: V3; i: number; c: string; d?: number}> = ({p, i, c, d = 8}) => <pointLight position={p} intensity={i * now.pt} color={c} distance={d} decay={1.6} />;
/** the one shadow-casting lamp of a room */
const Key: React.FC<{p: V3; to: V3; i: number; c: string; a?: number; d?: number}> = ({p, to, i, c, a = 0.85, d = 22}) => { const t = useMemo(() => { const o = new THREE.Object3D(); o.position.set(...to); return o; }, []); return <><primitive object={t} /><spotLight position={p} target={t} angle={a} penumbra={0.9} intensity={i * now.key[0]} decay={1.3} distance={d} color={lampCol(c)} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.02} shadow-radius={7} shadow-camera-near={0.5} shadow-camera-far={22} /></>; };
const quilt = (w: number, h: number, nx: number, ny: number, x = 0, y = 0, z = 0) => { const o: Geo[] = [], a = w / nx, b = h / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) o.push(at(rb(a - 0.05, b - 0.05, 0.14, 0.065), [x + (i + 0.5) * a - w / 2, y + (j + 0.5) * b, z])); return merge(o); };

export {plane, ball, std, lit, cloth, Glow, Live, Point, Key, quilt};
export const Box: React.FC<{m: THREE.Material; p: V3; s: V3; r?: V3; cast?: boolean}> = ({m, p, s, r, cast = true}) => <mesh material={m} position={p} scale={s} rotation={r} layers={L} castShadow={cast} receiveShadow><boxGeometry /></mesh>;
/** drifting specks: dust, embers, rain sparks. up = metres per second */
export const Motes: React.FC<{p: V3; s: V3; n: number; c: string; size: number; f: number; up?: number; o?: number; seed?: number}> = ({p, s, n, c, size, f, up = 0.08, o = 0.7, seed = 3}) => {
  const q = useMemo(() => { const r = rnd(seed + 7), a = Array.from({length: n}, () => [r(), r(), r(), r()]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return {a, g, m: new THREE.PointsMaterial({map: canvases().glow, color: c, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false})}; }, []);
  const t = f / 30, P = q.g.attributes.position as THREE.BufferAttribute; q.a.forEach(([a, b, d, e], i) => { const y = (((b + t * up * (0.5 + e) / s[1]) % 1) + 1) % 1; P.setXYZ(i, (a - 0.5) * s[0] + 0.12 * Math.sin(t * (0.6 + e) + i), y * s[1], (d - 0.5) * s[2]); }); P.needsUpdate = true; q.m.opacity = o;
  return <points geometry={q.g} material={q.m} position={p} layers={L} frustumCulled={false} renderOrder={5} />; };
