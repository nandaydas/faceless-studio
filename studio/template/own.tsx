// Places designed for one video (project.json "places"): a room or an open spot, its surfaces, back, lamps, furniture and one main object made of simple shapes.
import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {delayRender, continueRender, cancelRender, staticFile} from 'remotion';
import type {V3} from '../../engine/src/engine/core/clock';
import {now} from './light';
import {rnd} from './kit';
import {avgOf, convertScene, groundCenter} from './ph';
import {farSky} from './art';
import {at, rb, merge, cyl, drape, Me, HP, plane, ball, std, lit, cloth, Glow, Point, Key, Box, Motes, type Geo} from './geo';
import {Env, Flare, Glass, Mirror} from './shine';
import {P, ownAt, placeNo, roomK, type Place, type Part} from './project';
import {objOf, boxUV, type Layer} from './obj';
import {skinned, type Skin} from './skins';
import {moveAt, shiftAt} from './alive';
import {Land, landTex, landMod} from './land';
import ITEMS from './items.json';

type Tx = {map: THREE.Texture; nor: THREE.Texture; avg: THREE.Color};
type Kit = {tex: Record<string, Tx>; mod: Record<string, THREE.Object3D>};
const load = async (): Promise<Kit> => {   // only what this video's places use
  const tl = new THREE.TextureLoader(), gl = new GLTFLoader(), names = <T,>(a: T[]) => [...new Set(a)];
  const tex = await Promise.all(names(P.places.flatMap((p) => [p.wall, p.floor, ...landTex(p), ...(p.back === 'houses' || p.back === 'hall' ? ['clay_roof_tiles_02'] : [])])).map(async (n) => { const [map, nor] = await Promise.all(['diff', 'nor'].map((k) => tl.loadAsync(staticFile(`polyhaven/tex/${n}_${k}.jpg`)))); map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, nor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } return [n, {map, nor, avg: avgOf(map.image as CanvasImageSource)}] as const; }));
  const mod = await Promise.all(names(P.places.flatMap((p) => [...p.items.map((i) => i.what), ...landMod(p)])).map(async (n) => { const g = await gl.loadAsync(staticFile(`polyhaven/models/${n}/${n}.gltf`)); g.scene.traverse((o) => { const q = (o as THREE.Mesh).material as THREE.Material | undefined; if (!q || !/glass|flame|bulb/.test(q.name)) return; if (/lamp|lantern|Chandelier/.test(n)) o.name += '_glass'; else o.visible = false; });   // lamps glow; a clock or stove shows what is behind its glass
    convertScene(g.scene, 0.17, 1.8);
    g.scene.traverse((o) => { const q = (o as THREE.Mesh).material as THREE.MeshToonMaterial | undefined; if (!q?.map?.image || !q.color) return; const a = avgOf(q.map.image as CanvasImageSource), y = 0.2126 * a.r + 0.7152 * a.g + 0.0722 * a.b; if (y > 0.3) q.color.multiplyScalar(0.3 / y); });   // white paint and paper
    return [n, groundCenter(g.scene)] as const; }));
  return {tex: Object.fromEntries(tex), mod: Object.fromEntries(mod)};
};
let W: Promise<Kit> | null = null, READY: Kit | null = null;
export const useOwn = () => {
  const [a, setA] = useState<Kit | null>(READY), [h] = useState(() => (READY || !P.places.length ? null : delayRender('places of this video')));
  useEffect(() => { if (h !== null) (W ??= load()).then(setA, (e) => cancelRender(e)); }, [h]);
  useEffect(() => { if (a && h !== null) requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h))); }, [a, h]);
  if (a) READY = a;
  return a;
};

/** a photo surface whose average lands on the chosen colour; metres = size of one tile; max = brightest it may be, so lamps never burn it out */
const skin = (t: Tx, col: string, w: number, h: number, metres: number, max: number, o: THREE.MeshPhysicalMaterialParameters = {}) => {
  const map = t.map.clone(), nor = t.nor.clone(); for (const q of [map, nor]) { q.repeat.set(w / metres, h / metres); q.needsUpdate = true; }
  const c = new THREE.Color(col), Y = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; if (Y > max) c.multiplyScalar(max / Y); const m = std({map, normalMap: nor, roughness: 1, specularIntensity: 0.25, envMapIntensity: 0.12, ...o}), k = (a: number, b: number) => Math.min(2.6, a / Math.max(0.05, b)); m.color.setRGB(k(c.r, t.avg.r), k(c.g, t.avg.g), k(c.b, t.avg.b)); return m; };
const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---- the main object: shapes live in obj.ts
/** no paint is brighter than this, or lamps burn it out */
const dim = (c: string, max = 0.42) => { const q = new THREE.Color(c), y = 0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b; return y > max ? '#' + q.multiplyScalar(max / y).getHexString() : c; };
const SKIN: Partial<Record<Part['look'], Skin>> = {matt: 'paint', shiny: 'lacquer', metal: 'metal', engraved: 'engraved', wood: 'wood', stone: 'stone', cloth: 'cloth'};
/** glass is seen by its edges: clear in the middle, bright where it turns away */
const rimmed = <T extends THREE.Material>(m: T) => { m.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <opaque_fragment>', 'float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0); outgoingLight = mix(outgoingLight, vec3(0.93, 0.98, 1.0), rim * 0.7); diffuseColor.a = mix(diffuseColor.a, 0.95, rim);\n#include <opaque_fragment>'); }; return m; };
const finish = (q: Part, layer: Layer) => {
  if (layer === 'ivory') return skinned('#c9b48a', 'lacquer', {clearcoat: 0.4}); if (layer === 'eye') return std({color: '#c8901c', roughness: 0.08, clearcoat: 1, emissive: '#5a3204'}); if (layer === 'dark') return std({color: '#2a0a0c', roughness: 0.35, clearcoat: 0.6});
  if (q.shape === 'flame') return new THREE.MeshBasicMaterial({color: layer === 'core' ? '#ffe9a0' : q.col, transparent: true, opacity: layer === 'core' ? 0.95 : 0.62, depthWrite: false, toneMapped: false});
  const c = q.look === 'glow' ? q.col : dim(q.col), metal = q.look === 'metal' || q.look === 'engraved';
  if (q.shape === 'dragon' || q.shape === 'frog') return skinned(c, q.shape === 'dragon' ? 'scales' : 'warts', metal ? {metalness: 0.78} : q.look === 'shiny' ? {clearcoat: 0.7} : {});
  return q.look === 'glow' ? lit(c) : q.look === 'glass' ? rimmed(std({color: shade(c, 0.75), roughness: 0.05, clearcoat: 0.5, envMapIntensity: 0.5, transparent: true, opacity: 0.3, depthWrite: false})) : skinned(c, SKIN[q.look]!, metal ? {emissive: shade(c, 0.06)} : {}); };
// ---- rooms and open spots
const SPOT: Record<string, [V3, number]> = {'back left': [[-1.45, 0, -2.45], 0.25], 'back right': [[1.45, 0, -2.45], -0.25], left: [[-1.85, 0, -1.1], 0.7], right: [[1.85, 0, -1.1], -0.7], ceiling: [[0, 3.3, -1.9], 0]};
const BOOK = ['#8c3b32', '#2f5d62', '#c79a4b', '#5a4a78', '#3f6b45', '#a8602f'];
const build = (p: Place, kit: Kit, i: number) => {
  const inside = p.kind === 'indoors', G = roomK(p), wall = kit.tex[p.wall], r = rnd(41 + p.name.length * 7), roof = kit.tex.clay_roof_tiles_02;
  const m = {floor: skin(kit.tex[p.floor], p.floorCol, (inside ? 8 : 34) * G, (inside ? 15 : 34) * G, 2.2, inside ? 0.15 : 0.17, {specularIntensity: 0, envMapIntensity: 0}), wall: skin(wall, p.wallCol, 7 * G, 3.6 * G, 2.4, 0.2), side: skin(wall, shade(p.wallCol, 0.82), 9 * G, 3.6 * G, 2.4, 0.16), trim: skinned(dim(p.trim), 'wood', {clearcoat: 0.3, clearcoatRoughness: 0.45}), dark: skinned(shade(p.trim, 0.5), 'wood'), stand: skinned(dim(shade(p.trim, 0.9), 0.3), 'stone'), ceil: std({color: shade(p.wallCol, 0.45), roughness: 1}), lamp: lit(p.lamp), brass: skinned('#d8a04c', 'engraved', {emissive: '#2a1806', side: THREE.DoubleSide}), cloth: cloth(p.trim, '#ffd9b0'), rug: skinned(new THREE.Color(p.trim).lerp(new THREE.Color('#a01c28'), 0.55).multiplyScalar(0.6), 'cloth', { specularIntensity: 0, envMapIntensity: 0}), win: lit('#ffd890'), roof: roof && skin(roof, shade(p.trim, 0.8), 3, 1.4, 1.1, 0.25), books: BOOK.map((c) => std({color: new THREE.Color(c).lerp(new THREE.Color(p.trim), 0.35).lerp(new THREE.Color('#b8925a'), 0.3).multiplyScalar(0.7), roughness: 0.8}))};
  const trim: Geo[] = [], dark: Geo[] = [], wallG: Geo[] = [], roofG: Geo[] = [], win: Geo[] = [], red: Geo[] = [], lamp: Geo[] = [], stone: Geo[] = [], gold: Geo[] = [], books: Geo[][] = BOOK.map(() => []), Z = -3.2, B = (w: number, h: number, d: number, x: number, y: number, z: number, rot: V3 = [0, 0, 0]) => at(boxUV(at(rb(w, h, d, 0.02), [0, 0, 0])), [x, y, z], rot);
  if (inside) { trim.push(B(7, 0.18, 0.08, 0, 0.09, Z + 0.05), B(7, 0.16, 0.14, 0, 3.32, Z + 0.07)); for (const s of [-1, 1]) trim.push(B(0.08, 0.18, 7, s * 3.26, 0.09, 0.3), B(0.14, 0.16, 7, s * 3.23, 3.32, 0.3)); for (const x of [-2.2, 0, 2.2]) dark.push(B(0.2, 0.2, 7, x, 3.36, 0)); }
  if (p.back === 'window') { for (const x of [-0.72, 0, 0.72]) trim.push(B(0.08, 1.75, 0.1, x, 1.95, Z + 0.06)); for (const y of [1.1, 1.95, 2.8]) trim.push(B(1.6, 0.08, 0.1, 0, y, Z + 0.06)); trim.push(B(1.8, 0.08, 0.26, 0, 1.06, Z + 0.12)); }
  if (p.back === 'shelves') { const e = 1 / G, rows = G > 1 ? 11 : 5; for (const x of (G > 1 ? [-2.52, -1.89, -1.26, -0.63, 0, 0.63, 1.26, 1.89, 2.52] : [-1.45, 0, 1.45])) { for (const s of [-0.69, 0.69]) trim.push(B(0.07 * e, 0.56 * e * (rows - 0.18), 0.36 * e, x + s * e, 0.28 * e * (rows - 0.18), Z + 0.22 * e)); for (let j = 0; j < rows; j++) { const y = (0.3 + j * 0.56) * e; trim.push(B(1.4 * e, 0.05 * e, 0.36 * e, x, y, Z + 0.22 * e)); let u = x - 0.6 * e; while (u < x + 0.55 * e && j < rows - 1) { const w = (0.05 + 0.1 * r()) * e, h = (0.2 + 0.24 * r()) * e; if (r() > 0.16) books[Math.floor(r() * 6)].push(B(w, h, 0.22 * e, u + w / 2, y + 0.03 * e + h / 2, Z + 0.24 * e, [0, 0, r() > 0.88 ? 0.12 : 0])); u += w + 0.012 * e; } } } }
  if (p.back === 'columns' || p.back === 'hall') { const z = p.back === 'hall' ? -3.0 : Z + 0.35; for (const x of [-2.5, -0.95, 0.95, 2.5]) { trim.push(at(new THREE.LatheGeometry([[0.185, 0], [0.19, 0.4], [0.18, 1.4], [0.16, 2.5], [0.165, 2.52], [0.185, 2.56], [0.165, 2.6], [0.16, 2.64]].map(([a, b]) => new THREE.Vector2(a, b)), 36), [x, 0.2, z])); stone.push(at(new THREE.LatheGeometry([[0.36, 0], [0.36, 0.06], [0.32, 0.08], [0.34, 0.12], [0.33, 0.17], [0.27, 0.2], [0.24, 0.22], [0.19, 0.24]].map(([a, b]) => new THREE.Vector2(a, b)), 32), [x, 0, z]));
      gold.push(at(new THREE.CylinderGeometry(0.178, 0.178, 0.2, 32, 1, true), [x, 2.6, z])); dark.push(B(0.42, 0.09, 0.42, x, 2.87, z), B(0.3, 0.09, 0.3, x, 2.96, z)); for (const q of [-1, 1]) dark.push(B(0.5, 0.075, 0.11, x + q * 0.26, 3.04, z), B(0.13, 0.08, 0.16, x + q * 0.46, 3.11, z), B(0.11, 0.075, 0.42, x, 3.04, z + q * 0.2)); dark.push(B(1.15, 0.07, 0.14, x, 3.18, z)); }
    dark.push(B(7, 0.2, 0.3, 0, 3.32, z), B(7, 0.16, 0.12, 0, 2.72, z)); gold.push(B(7, 0.035, 0.32, 0, 3.225, z)); for (let i = 0; i < 24; i++) gold.push(at(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14), [-3.3 + i * 0.287, 3.33, z + 0.16], [HP, 0, 0])); }
  if (p.back === 'hall') { wallG.push(B(7, 3.1, 0.12, 0, 1.55, -4.4)); for (const s of [-1, 1]) for (const x of [-1.72, 0, 1.72]) if (s > 0) { win.push(B(0.9, 1.7, 0.04, x, 1.5, -4.3)); for (const u of [-0.45, -0.15, 0.15, 0.45]) trim.push(B(0.05, 1.76, 0.07, x + u, 1.5, -4.27)); for (const y of [0.64, 1.2, 1.8, 2.36]) trim.push(B(0.95, 0.05, 0.07, x, y, -4.27)); } roofG.push(at(rb(8.4, 0.16, 2.6, 0.04), [0, 3.95, -3.5], [0.46, 0, 0])); for (const s of [-1, 1]) roofG.push(at(rb(1.3, 0.14, 2.5, 0.04), [s * 4.3, 4.06, -3.5], [0.46, 0, s * 0.3])); dark.push(B(8.8, 0.2, 0.24, 0, 4.55, -4.6)); }
  if (p.back === 'houses') for (const [x, w, h, z] of [[-2.5, 2.3, 2.7, -4.2], [0.05, 2.5, 3.5, -4.9], [2.65, 2.3, 2.9, -4.3]]) { wallG.push(B(w, h, 1.2, x, h / 2, z - 0.6)); for (const s of [-1, 1]) roofG.push(at(rb(w + 0.34, 0.12, 1.15, 0.03), [x, h + 0.3, z - 0.6 + s * 0.46], [s * 0.62, 0, 0])); dark.push(B(0.62, 1.35, 0.08, x - w * 0.22, 0.68, z + 0.02)); trim.push(B(0.76, 0.08, 0.12, x - w * 0.22, 1.4, z + 0.04)); for (const [a, b] of [[0.24, 0.95], [-0.22, h - 0.65], [0.24, h - 0.65]]) { win.push(B(0.46, 0.56, 0.05, x + w * a, b + 0.1, z + 0.02)); trim.push(B(0.6, 0.06, 0.12, x + w * a, b - 0.22, z + 0.05), B(0.04, 0.56, 0.08, x + w * a, b + 0.1, z + 0.03), B(0.56, 0.05, 0.08, x + w * a, b + 0.4, z + 0.03)); } }
  if (p.back === 'throne') { const G = lamp; dark.push(B(3.6, 0.16, 1.5, 0, 0.08, -2.5), B(2.7, 0.16, 1.1, 0, 0.24, -2.6)); trim.push(B(3.64, 0.05, 1.54, 0, 0.17, -2.5), B(2.74, 0.05, 1.14, 0, 0.33, -2.6));
    red.push(B(1.0, 0.03, 6, 0, 0.02, 1.2), B(1.5, 2.9, 0.06, 0, 1.8, Z + 0.06), B(0.78, 0.12, 0.6, 0, 0.86, -2.62), B(0.74, 1.2, 0.08, 0, 1.52, -2.84)); G.push(B(0.05, 0.035, 6, -0.44, 0.025, 1.2), B(0.05, 0.035, 6, 0.44, 0.025, 1.2), B(2.5, 0.16, 0.5, 0, 3.12, Z + 0.3));
    G.push(B(0.98, 0.14, 0.72, 0, 0.75, -2.66), B(0.98, 1.5, 0.08, 0, 1.5, -2.92), at(ball, [0, 2.36, -2.9], [0, 0, 0], [0.14, 0.14, 0.07])); for (const s of [-1, 1]) { G.push(B(0.1, 1.95, 0.1, s * 0.5, 1.4, -2.9), at(ball, [s * 0.5, 2.44, -2.9], [0, 0, 0], [0.09, 0.09, 0.09]), B(0.12, 0.09, 0.66, s * 0.48, 1.12, -2.62), B(0.1, 0.4, 0.1, s * 0.48, 0.92, -2.34), at(ball, [s * 0.48, 1.2, -2.32], [0, 0, 0], [0.08, 0.08, 0.08]), B(0.1, 0.45, 0.1, s * 0.42, 0.53, -2.36)); G.push(at(cyl(0.03, 1.5, 0.05), [s * 1.55, 0.75, -2.2]), at(new THREE.CylinderGeometry(0.2, 0.08, 0.14, 20), [s * 1.55, 1.55, -2.2])); for (const y of [0, 0.09]) win.push(at(new THREE.ConeGeometry(0.12 - y * 0.5, 0.32, 9), [s * 1.55 + y * 0.6, 1.78 + y, -2.2 + y * 0.3])); } }
  if (p.back === 'fence') { for (let i = 0; i < 26; i++) trim.push(B(0.2, 1.05 + 0.08 * r(), 0.05, -4 + i * 0.32, 0.55, -3.4, [0, 0, 0.03 * (r() - 0.5)])); for (const y of [0.35, 0.85]) dark.push(B(8.4, 0.09, 0.06, 0, y, -3.44)); }
  if (p.back === 'door') { dark.push(B(1.1, 2.2, 0.08, 0, 1.1, Z + 0.05)); for (const s of [-1, 1]) { trim.push(B(0.13, 2.35, 0.16, s * 0.62, 1.17, Z + 0.08)); for (const y of [0.6, 1.55]) trim.push(B(0.36, 0.7, 0.05, s * 0.26, y, Z + 0.1)); } trim.push(B(1.4, 0.15, 0.18, 0, 2.36, Z + 0.09)); }
  const j = (a: Geo[]) => (a.length ? merge(a) : null);
  return {inside, G, m, trim: j(trim), dark: j(dark), wallG: j(wallG), roofG: j(roofG), win: j(win), red: j(red), gold: j(lamp), stone: j(stone), fit: j(gold), books: books.map(j), folds: p.back === 'curtains' || p.back === 'throne' ? drape(2.3, 3.1, 7, 0.12, 5) : null, fire: p.object?.parts.find((q) => q.look === 'glow' || q.shape === 'flame')?.col, obj: objOf(i), looks: (objOf(i)?.geos ?? []).map((q) => finish(p.object!.parts[q.part], q.layer)), sky: farSky(p.sky, p.far)};
};
const BUILT = new Map<number, ReturnType<typeof build>>();
const Item: React.FC<{kit: Kit; what: string; spot: string; b: ReturnType<typeof build>}> = ({kit, what, spot, b}) => {
  const [, h, kind] = (ITEMS as unknown as Record<string, [string, number, string]>)[what], G = b.G, o = useMemo(() => kit.mod[what].clone(), [kit, what]), z = useMemo(() => new THREE.Box3().setFromObject(kit.mod[what]).getSize(new THREE.Vector3()), [kit, what]), [q0, ry] = SPOT[spot], q: V3 = [q0[0] * (G > 1 ? 1.75 : 1), q0[1], q0[2] * (G > 1 ? 2.1 : 1)];
  const k = Math.min(h / z.y, 2.0 / Math.max(z.x, z.z)) * (kind === 'ceiling' && G > 1 ? 2 : 1), y = kind === 'ceiling' ? 3.3 * G - z.y * k : kind === 'small' ? 0.78 : q[1], wide = Math.max(0.3, z.x * k * 0.62);
  return <>{kind === 'small' && <group position={[q[0], 0, q[2]]} rotation={[0, ry, 0]}><Box m={b.m.trim} p={[0, 0.75, 0]} s={[wide * 1.6, 0.06, 0.56]} />{[-1, 1].flatMap((s) => [-1, 1].map((u) => <Box key={s + ' ' + u} m={b.m.dark} p={[s * wide * 0.7, 0.36, u * 0.22]} s={[0.06, 0.72, 0.06]} />))}</group>}<primitive object={o} position={[q[0], y, q[2]]} scale={k} rotation={[0, ry, 0]} /></>;
};
export const Own: React.FC<{kit: Kit; i: number; f: number}> = ({kit, i, f}) => {
  const p = P.places[i]; let b = BUILT.get(i); if (!b) BUILT.set(i, b = build(p, kit, i)); const {m, inside, obj, G} = b, g16 = G ** 1.6, t = f / 30, day = p.sky === 'day' || p.sky === 'overcast', land = !inside && p.land !== 'none', K = {day: '#fff0d8', overcast: '#e4ecf4', sunset: '#ffc890', night: '#c4d0ff'}[p.sky];
  (b.sky as THREE.MeshBasicMaterial).color.set(now.sky).multiplyScalar(now.skyK ?? 1);
  const mv = moveAt(f), loose = p.object?.loose ?? p.object?.focus, hung = p.items.some((q) => q.spot === 'ceiling');
  return <group position={ownAt(i)}><Env a={p.lamp} b={day ? '#a8d4ff' : '#7a8cff'} c="#fff0dc" k={0.6} />
    <group scale={G}>{land ? <Land p={p} scene={P.lines.find((l) => placeNo(l.scene) === i)!.scene} kit={kit} f={f} /> : inside ? <><Box m={m.floor} p={[0, -0.1, 3.8]} s={[8, 0.2, 15]} cast={false} /><Mirror p={[0, 0.006, 0.4]} s={[6.4, 6.6]} k={0.28} blur={0.016} /><Box m={m.wall} p={[0, 1.7, -3.3]} s={[7, 3.6, 0.2]} />{[-1, 1].map((s) => <Box key={s} m={m.side} p={[s * 3.4, 1.7, 3.8]} s={[0.2, 3.6, 15]} />)}<Box m={m.ceil} p={[0, 3.55, 3.8]} s={[8, 0.1, 15]} cast={false} /></>
      : <><Box m={m.floor} p={[0, -0.1, 0]} s={[34, 0.2, 34]} cast={false} /><Me g={plane} m={b.sky} p={[0, 5.4, -16]} s={[40, 20, 1]} cast={false} /></>}
    {b.trim && <Me g={b.trim} m={m.trim} />}{b.dark && <Me g={b.dark} m={m.dark} />}{b.wallG && <Me g={b.wallG} m={m.wall} />}{b.roofG && m.roof && <Me g={b.roofG} m={m.roof} />}{b.win && <Me g={b.win} m={m.win} cast={false} />}{b.stone && <Me g={b.stone} m={m.stand} />}{b.fit && <Me g={b.fit} m={m.brass} />}{b.red && <Me g={b.red} m={m.rug} />}{b.gold && <><Me g={b.gold} m={m.brass} />{[-1.55, 1.55].map((x) => <React.Fragment key={x}><Glow p={[x, 1.85, -2.0]} s={[1.5, 1.6]} c="#ff9a40" o={0.4 + 0.06 * Math.sin(t * 9 + x)} /><Point p={[x, 2.0, -1.8]} i={6 * g16} c="#ff9a40" d={4 * G} /></React.Fragment>)}</>}{b.books.map((g, n) => g && <Me key={n} g={g} m={m.books[n]} />)}
    {inside && p.back === 'window' && <><Me g={plane} m={b.sky} p={[0, 1.95, -3.18]} s={[1.5, 1.7, 1]} cast={false} /><Glass p={[0, 1.95, -3.1]} s={[1.46, 1.66]} /><Glow p={[0, 1.95, -2.9]} s={[3.4, 3.4]} c={K} o={p.sky === 'night' ? 0.12 : 0.3} /></>}
    {b.folds && [-1.45, 1.45].map((x) => <Me key={x} g={b!.folds!} m={m.cloth} p={[x, 1.72, -3.0]} s={[1.05, 1, 1]} />)}</group>
    {p.items.map((q, n) => <Item key={n} kit={kit} what={q.what} spot={q.spot} b={b!} />)}
    {obj && <group position={[obj.x, 0, obj.z]}>{obj.base > 0 && <><Me g={BUV} m={m.stand} s={[Math.max(0.34, obj.w * 0.42), obj.base, Math.max(0.34, obj.w * 0.42)]} /></>}<group position={[mv.x, obj.base + mv.y, 0]} rotation={[0, mv.ry, mv.rz]}><group position={obj.p} scale={obj.k}>{obj.geos.map(({g, part, turns}, n) => turns.map((a) => <Part key={n + ' ' + a} g={g} m={b!.looks[n]} a={a} s={shiftAt(f, i, part)} p={part === loose && a === 0 ? (obj.drop.map((d, j) => d * (j === 2 ? Math.sqrt(mv.fell) : mv.fell)) as V3) : undefined} />))}</group></group>{!obj.big && <Point p={[-0.9, obj.base + obj.h * 0.8 + 0.3, 1.5]} i={5} c="#fff0d8" d={3.6} />}{b.fire && <Point p={[0, obj.base + obj.h * 0.6, 1.1 + (obj.big ? obj.dep / 2 : 0)]} i={(9 + Math.sin(t * 7)) * (obj.big ? 4 : 1)} c={b.fire} d={obj.big ? 5 + obj.h : 5} />}</group>}
    <group scale={G}>{inside && !hung && [-1.3, 1.3].map((x) => <React.Fragment key={x}><Box m={m.dark} p={[x, 3.15, -1.5]} s={[0.025, 0.7, 0.025]} /><Me g={SHADE} m={m.brass} p={[x, 2.84, -1.5]} /><Me g={ball} m={m.lamp} p={[x, 2.74, -1.5]} s={0.1} cast={false} /><Flare p={[x, 2.74, -1.35]} s={1.2} c={p.lamp} o={0.45} /><Point p={[x, 2.6, -1.3]} i={8 * g16} c={p.lamp} d={6 * G} /></React.Fragment>)}
    {inside && hung && <><Flare p={[0, 2.6, -1.7]} s={1.3} c={p.lamp} o={0.28} /><Point p={[0, 2.5, -1.5]} i={11 * g16} c={p.lamp} d={7 * G} /></>}{!inside && b.win && !day && <Point p={[0, 1.6, -3.2]} i={16 * g16} c="#ffc070" d={6 * G} />}
    {inside && <Point p={[0, 2.6, 5.6]} i={34 * g16} c="#fff0dc" d={7 * G} />}
    <Motes p={[0, 0.2, -1]} s={[6, 3.4, 4]} n={34} c={p.lamp} size={0.032} f={f} up={0.05} o={0.45 + 0.05 * Math.sin(t)} />
    {!land && <Key p={[-2.7, inside ? 3.1 : 5.4, inside ? 4.4 : 4.8]} to={[0.1, 1.0, -1.4]} i={(inside ? 74 : 86) * (p.sky === 'night' && !inside ? 0.85 : 1) * G ** 1.3} d={22 * G} c={inside ? '#fff0dc' : K} />}<Point p={[3.0, 2.6, 1.4]} i={15 * g16} c={day ? '#a8d4ff' : '#8a9cff'} d={8 * G} /></group>
  </group>;
};
/** one part of the main object where the story has moved it by now */
const HOT = new THREE.Color('#ff5a1c');
const Part: React.FC<{g: Geo; m: THREE.Material; a: number; s: ReturnType<typeof shiftAt>; p?: V3}> = ({g, m, a, s, p}) => {
  const c = useMemo(() => { if (!s) return null; g.computeBoundingBox(); const q = g.boundingBox!, m = q.getCenter(new THREE.Vector3()), h = s.hinge; return [h === 'left' ? q.min.x : h === 'right' ? q.max.x : m.x, h === 'bottom' ? q.min.y : h === 'top' ? q.max.y : m.y, m.z] as V3; }, [g, s?.hinge, !s]), hot = useMemo(() => (s?.warms ? m.clone() as THREE.MeshPhysicalMaterial : null), [m, !!s?.warms]);
  if (!s || !c) return <Me g={g} m={m} r={[0, a, 0]} p={p} />; if (hot?.emissive) { hot.emissive.copy(HOT); hot.emissiveIntensity = 0.9 * s.heat; }
  return <group rotation={[0, a, 0]} position={p}><group position={[c[0] + s.x, c[1] + s.y, c[2] + s.z]} rotation={[s.rx * HP / 90, s.ry * HP / 90, s.rz * HP / 90]} scale={s.size}><Me g={g} m={hot ?? m} p={[-c[0], -c[1], -c[2]]} /></group></group>; };
const BASE = new THREE.LatheGeometry([[0, 0], [1.16, 0], [1.16, 0.07], [1.1, 0.1], [1.12, 0.14], [1.0, 0.2], [0.94, 0.26], [0.92, 0.3], [0.92, 0.74], [0.95, 0.78], [1.04, 0.83], [1.02, 0.87], [1.1, 0.91], [1.1, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 56), BUV = (() => { const u = BASE.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 5, u.getY(i) * 2.4); return BASE; })(), SHADE = new THREE.CylinderGeometry(0.06, 0.24, 0.2, 28, 1, true);
SHADE.computeVertexNormals();
