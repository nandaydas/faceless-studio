// Real railway track: ballast stones, wooden ties, steel plates and spikes, rails with joints. It runs along z at x = 0.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {at, rb, merge, Me, HP, std, L as LAYER, type Geo} from './geo';
import {skinned} from './skins';
import {hash, n2} from './noise';
import {boxUV} from './obj';
/** heat bends the track sideways between these two z; k = how far, 0 straight to 1 */
export const BEND: [number, number] = [-27, -5];
export const snake = (z: number, k: number) => { const u = (z - BEND[0]) / (BEND[1] - BEND[0]); return u <= 0 || u >= 1 ? 0 : k * 1.15 * Math.sin(Math.PI * u) ** 1.3 * Math.sin(u * Math.PI * 4.2); };
/** half the gauge, height of the rail head, length of one rail, in metres */
export const GAUGE = 0.76, TOP = 0.39, RAIL = 11.9;
const RH = 0.18, RY = TOP - RH, PROF: [number, number][] = [[-0.085, 0], [0.085, 0], [0.085, 0.016], [0.016, 0.04], [0.013, 0.12], [0.042, 0.132], [0.044, 0.166], [0.034, RH], [-0.034, RH], [-0.044, 0.166], [-0.042, 0.132], [-0.013, 0.12], [-0.016, 0.04], [-0.085, 0.016]];
const RUST = new THREE.Color('#7a4a34'), DARK = new THREE.Color('#5a3a30'), SHINE = new THREE.Color('#aab4c0');
/** the rail profile pulled along a path of [x, z] points */
const sweep = (path: [number, number][], g = new THREE.BufferGeometry()) => {
  const n = path.length, m = PROF.length, pos: number[] = [], col: number[] = [], nor: number[] = [], P = (i: number, k: number) => { const [x, z] = path[i], a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d; return [x + PROF[k][0] * nx, PROF[k][1], z + PROF[k][0] * nz, nx, nz]; };
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < m; k++) { const q = (k + 1) % m, a = P(i, k), b = P(i + 1, k), c = P(i + 1, q), d = P(i, q), ex = PROF[q][0] - PROF[k][0], ey = PROF[q][1] - PROF[k][1], l = Math.hypot(ex, ey), ox = ey / l, oy = -ex / l, cc = k === 7 ? SHINE : k === 6 || k === 8 ? SHINE : k > 4 && k < 10 ? RUST : DARK;
    for (const v of [a, c, b, a, d, c]) { pos.push(v[0], v[1], v[2]); nor.push(ox * v[3], oy, ox * v[4]); col.push(cc.r, cc.g, cc.b); } }
  for (const e of [0, n - 1]) { const s = e ? 1 : -1, c0 = P(e, 0); void c0; for (let k = 0; k < m; k++) { const a = P(e, k), b = P(e, (k + 1) % m), [x, z] = path[e]; for (const v of e ? [a, b] : [b, a]) { pos.push(v[0], v[1], v[2]); nor.push(0, 0, s); col.push(0.2, 0.17, 0.17); } pos.push(x, 0.09, z); nor.push(0, 0, s); col.push(0.2, 0.17, 0.17); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
export const railMat = () => { const m = std({vertexColors: true, roughness: 0.42, metalness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.7, emissive: '#ff7a30', emissiveIntensity: 0}); return m; };
let S: {seg: Geo; tie: THREE.Material; iron: THREE.Material; fish: Geo; plate: Geo; tieG: Geo} | null = null;
const shared = () => (S ??= {seg: sweep([[0, -0.5], [0, 0.5]]), tie: skinned('#8a6244', 'wood'), iron: skinned('#5e4640', 'metal', {metalness: 0.4}),
  tieG: boxUV(at(rb(2.5, 0.19, 0.25, 0.025), [0, 0, 0])),
  plate: merge([-1, 1].flatMap((s) => [at(rb(0.34, 0.025, 0.2, 0.008), [s * GAUGE, 0.1, 0]), ...[-1, 1].flatMap((u) => [at(rb(0.035, 0.05, 0.035, 0.008), [s * GAUGE + u * 0.105, 0.13, u * 0.055]), at(rb(0.055, 0.02, 0.045, 0.008), [s * GAUGE + u * 0.095, 0.155, u * 0.055])])]).map((g) => boxUV(g))),
  fish: merge([-1, 1].flatMap((s) => [-1, 1].flatMap((u) => [at(rb(0.026, 0.085, 0.86, 0.01), [s * GAUGE + u * 0.034, 0.082, 0]), ...[-0.33, -0.16, 0.16, 0.33].flatMap((z) => [at(new THREE.CylinderGeometry(0.027, 0.027, 0.03, 6), [s * GAUGE + u * 0.06, 0.082, z], [0, 0, HP]), at(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 10), [s * GAUGE + u * 0.075, 0.082, z], [0, 0, HP])])])).map((g) => boxUV(g)))});
const inst = (g: Geo, m: THREE.Material, n: number, cast = false) => { const o = new THREE.InstancedMesh(g, m, n); o.layers.set(LAYER); o.receiveShadow = true; o.castShadow = cast; o.frustumCulled = false; return o; };
const Q = new THREE.Object3D(), C = new THREE.Color();
/** stones lie in a flat-topped bank: half width w at the top, falling to the ground outside it */
export const bank = (x: number, w = 1.55) => { const a = Math.abs(x); return a < w ? 0.17 : Math.max(-0.05, 0.17 - (a - w) * 0.42); };
const STONE = ['#9a8a86', '#b8a69c', '#7c7484', '#c4b0a0', '#8a6a5c', '#a88a78', '#6e6878'].map((c) => new THREE.Color(c));
let RG: Geo | null = null; const stoneGeo = () => { if (RG) return RG; const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.78 + 0.42 * hash(Math.round(x * 9), Math.round(y * 9), Math.round(z * 9)); p.setXYZ(i, x * k, y * k * 0.8, z * k); } g.computeVertexNormals(); return (RG = g); };
export const Stones: React.FC<{z0: number; z1: number; n: number; seed?: number; big?: number}> = ({z0, z1, n, seed = 1, big = 1}) => { const o = useMemo(() => { const m = inst(stoneGeo(), std({roughness: 0.92, flatShading: true}), n, true); for (let i = 0; i < n; i++) { const x = (hash(i, seed) - 0.5) * 4.7, z = z0 + (z1 - z0) * hash(i, seed + 1), r = (0.024 + 0.042 * hash(i, seed + 2) ** 1.8) * big; Q.position.set(x, bank(x) + r * 0.2, z); Q.rotation.set(hash(i, 5) * 6, hash(i, 6) * 6, hash(i, 7) * 6); Q.scale.setScalar(r); Q.updateMatrix(); m.setMatrixAt(i, Q.matrix); m.setColorAt(i, C.copy(STONE[Math.floor(hash(i, seed + 9) * STONE.length)]).multiplyScalar(0.5 + 0.42 * hash(i, 11))); } return m; }, [z0, z1, n, seed]); return <primitive object={o} />; };
/** the bank under the stones */
export const Bank: React.FC<{z0: number; z1: number; m: THREE.Material}> = ({z0, z1, m}) => { const g = useMemo(() => { const xs = [-2.2, -1.9, -1.55, -0.8, 0, 0.8, 1.55, 1.9, 2.2], n = Math.ceil((z1 - z0) / 2), pos: number[] = [], uv: number[] = [], ix: number[] = []; for (let j = 0; j <= n; j++) xs.forEach((x) => { const z = z0 + ((z1 - z0) * j) / n; pos.push(x, bank(x) - 0.01 + 0.02 * n2(x * 3, z), z); uv.push(x / 1.6, z / 1.6); }); for (let j = 0; j < n; j++) for (let i = 0; i + 1 < xs.length; i++) { const a = j * xs.length + i, b = a + xs.length; ix.push(a, b, a + 1, a + 1, b, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q; }, [z0, z1]); return <Me g={g} m={m} cast={false} />; };
const DZ = 0.62;
export const Ties: React.FC<{z0: number; z1: number; bend?: number}> = ({z0, z1, bend = 0}) => { const s = shared(), n = Math.floor((z1 - z0) / DZ), o = useMemo(() => [inst(s.tieG, s.tie, n, true), inst(s.plate, s.iron, n)], [n]);
  useMemo(() => { for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * DZ, x = snake(z, bend); Q.position.set(x + 0.05 * (hash(i, 3) - 0.5), 0.115 + 0.05 * Math.abs(x) * hash(i, 8), z); Q.rotation.set(0, Math.atan2(snake(z + 0.1, bend) - x, 0.1) * 0.7 + 0.03 * (hash(i, 4) - 0.5), 0.05 * x * (hash(i, 9) - 0.5)); Q.scale.set(1, 1, 1); Q.updateMatrix(); o[0].setMatrixAt(i, Q.matrix); o[0].setColorAt(i, C.setScalar(0.66 + 0.5 * hash(i, 5))); o[1].setMatrixAt(i, Q.matrix); } for (const q of o) q.instanceMatrix.needsUpdate = true; }, [o, bend, z0]);
  return <>{o.map((q, i) => <primitive key={i} object={q} />)}</>; };
/** one unbroken pair of rails for a track that bends in this video; hot rails glow a little */
export const BentRails: React.FC<{z0: number; z1: number; bend: number; heat: number}> = ({z0, z1, bend, heat}) => { const m = useMemo(railMat, []), g = useMemo(() => [new THREE.BufferGeometry(), new THREE.BufferGeometry()], []); m.emissiveIntensity = heat * 0.3;
  useMemo(() => { for (const i of [0, 1]) { const q = (i * 2 - 1) * GAUGE, a: [number, number][] = [[q, z0], [q, BEND[0] - 0.01]]; for (let k = 0; k <= 120; k++) { const z = BEND[0] + ((BEND[1] - BEND[0]) * k) / 120; a.push([q + snake(z, bend) * (i ? 1 : 0.93), z]); } a.push([q, z1]); sweep(a, g[i]); g[i].computeBoundingSphere(); } }, [bend, z0, z1]);
  return <>{g.map((q, i) => <Me key={i} g={q} m={m} p={[0, RY, 0]} />)}</>; };
/** rails of 39 feet each, bolted together at every multiple of RAIL */
export const Rails: React.FC<{n0: number; n1: number}> = ({n0, n1}) => { const s = shared(), m = useMemo(railMat, []); return <>{Array.from({length: n1 - n0}, (_, i) => n0 + i).flatMap((i) => [-1, 1].map((q) => <Me key={i + ' ' + q} g={s.seg} m={m} p={[q * GAUGE, RY, (i + 0.5) * RAIL]} s={[1, 1, RAIL - 0.02]} />))}{Array.from({length: Math.min(6, n1 - n0)}, (_, i) => n1 - i).map((i) => <Me key={'f' + i} g={s.fish} m={s.iron} p={[0, RY, i * RAIL]} />)}</>; };
