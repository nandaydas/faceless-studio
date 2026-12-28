// bastion: violet crash world, amber workshop, blue-black space, green vault, slate sea, sunny beach. Every set brings its own lamps.
import type {Tod} from '../../hotel-tv/src/engine/look/look';
import {SHOT_REAL as R} from './timeline';
import {stage} from './stage';
import {P, key, placeNo, ownAt, lineOf, landOf, type Line} from './project';
import {shotAt} from './clock14';
import {now, setLight, onLand} from './light';
import {CRASH, HANG, SPACE, VAULT, SEA, BEACH} from './places';
const LIGHT = {beach: 'golden', sea: 'day', hall: 'indoor', workshop: 'golden', space: 'indoor', crash: 'day'} as const;
const todOf = (l: Line): Tod => { const p = P.places[placeNo(l.scene)]; return landOf(l) ? 'day' : p ? (p.sky === 'night' ? 'indoor' : p.kind === 'outdoors' && p.sky === 'overcast' ? 'day' : 'golden') : LIGHT[l.scene as keyof typeof LIGHT]; };
export const TOD: [number, Tod][] = P.lines.map((l, i) => [R[key(i)], todOf(l)]);
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number], lamp: [0, 3, 0] as [number, number, number], lampPt: [0, 2, 0] as [number, number, number], cool: [0, 3, 0] as [number, number, number], warm: [0, 2, 0] as [number, number, number]};
export const MOOD = (_f: number) => 0;
export const LAMPS: [number, number, number][] = [];
export const SHAFTS: [number, number][] = [];
export const TONE = false;
export const INK = {widthNear: 9, widthFar: 7, concaveGain: 0.6, farOpacity: 0.85, fadeNear: 18, fadeFar: 30};
export const DOF = 0.5;
export const VIG = 0.45;
export const SH = 0.9;
export const MD = 0;
export const AO = 0.6;
export const AOR = 0.35;
export const WORLD = 0.72;
export const LAMP = '#ffe0b8';
export const BLACK: [number, number, number] = [0.0, 0.0, 0.008];
const G8 = {ky: [0.0, 0.032, 0.12, 0.37, 0.74, 0.955, 1], sat: [0.62, 0.56, 0.42] as [number, number, number], tintS: [0.02, -0.004] as [number, number], tintM: [0.006, -0.008] as [number, number], tintH: [0.006, -0.012] as [number, number]};
/** getters: the engine reads these once per frame, after CHAR_LIGHT below has set the light mood */
const graded = (sat: number[]) => onLand ? {...G8, ky: [0.0, 0.045, 0.18, 0.475, 0.81, 0.965, 1], sat: [0.84, 0.82, 0.68].map((v) => v * (0.5 + 0.5 * now.sat))} : ({...G8, sat: sat.map((v) => v * now.sat), tintM: [G8.tintM[0] + now.tint[0], G8.tintM[1] + now.tint[1]]});
export const GRADE = {get indoor() { return graded([1.04, 1.02, 0.76]); }, get day() { return graded([0.84, 0.8, 0.62]); }, get golden() { return graded([0.84, 0.82, 0.62]); }};
export const BLOOM = {threshold: 0.84, intensity: 0.42};
export const DISSOLVE = 10;
export const HARD_CUTS: string[] = [];
const adj = (fill: number, skyFill: string) => onLand ? {sun: 0, fill: 0, rim: 0} : ({sun: 0.0, fill: fill * now.fill, rim: 0.0, skyFill: now.skyFill ?? skyFill, sunCol: '#ffffff'});
export const LIGHT_ADJ = {get indoor() { return adj(0.34, '#6a5aa8'); }, get day() { return adj(0.8, '#8a86e0'); }, get golden() { return adj(0.6, '#a8a0e0'); }};
const c = (o: readonly number[], x: number, y: number, z: number): [number, number, number] => [o[0] + x, y, z];
const ROOM = {
  crash: {key: c(CRASH, -3.0, 4.6, 4.4), keyC: [0.64, 0.54, 0.5], amb: [0.44, 0.42, 0.56], back: c(CRASH, 3.4, 2.6, -4), backC: [1.5, 0.7, 0.45]},
  hang: {key: c(HANG, -2.8, 4.2, 4), keyC: [0.68, 0.58, 0.46], amb: [0.5, 0.46, 0.5], back: c(HANG, 2.6, 3, -4), backC: [0.4, 1.0, 1.2]},
  space: {key: c(SPACE, -3, 4, 4), keyC: [0.6, 0.55, 0.5], amb: [0.4, 0.42, 0.6], back: c(SPACE, 3, 2, -4), backC: [1.2, 0.8, 0.5]},
  vault: {key: c(VAULT, -3.0, 4.6, 4.6), keyC: [0.64, 0.58, 0.52], amb: [0.46, 0.45, 0.52], back: c(VAULT, 2.6, 3.2, -4), backC: [0.3, 1.1, 0.6]},
  sea: {key: c(SEA, -3.2, 4.6, 4.6), keyC: [0.58, 0.54, 0.5], amb: [0.46, 0.5, 0.6], back: c(SEA, 4, 2.4, -5), backC: [1.4, 0.95, 0.55]},
  beach: {key: c(BEACH, -3, 5, 5), keyC: [0.7, 0.6, 0.44], amb: [0.54, 0.52, 0.54], back: c(BEACH, 3.4, 3.4, -4), backC: [1.5, 1.2, 0.6]},
};
/** the green blast lights the cut-outs, Doom's shadow takes the light away */
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const ownRoom = (f: number) => { const i = placeNo(lineOf(shotAt(f).name).scene), p = P.places[i], o = ownAt(i), k = p.sky === 'night' ? 0.86 : 1, L = rgb(p.lamp); return {key: c(o, -2.8, 4.4, 4.4), keyC: [0.68 * k, 0.6 * k, 0.5 * k], amb: [0.5 * k, 0.48 * k, 0.54], back: c(o, 2.8, 3, -3), backC: L.map((v) => 0.3 + 0.9 * v)}; };
export const CHAR_LIGHT = (f: number, cam: {x: number; z: number}, view: Parameters<typeof setLight>[1]) => {
  const m = setLight(f, view), st = stage(f), r = onLand ? {key: [cam.x - 6, 9, cam.z + 6] as [number, number, number], back: [cam.x + 8, 5, cam.z - 14] as [number, number, number], keyC: [0.66, 0.6, 0.5], amb: [0.5, 0.49, 0.54], backC: [0.9, 0.7, 0.5]} : st.where === 'own' ? ownRoom(f) : ROOM[st.where], k = 0.5 * st.fx.flash, d = 1 - 0.72 * st.crash.shadow;
  return {...r, amb: r.amb.map((v, i) => v * d * m.face[i]) as [number, number, number], keyC: r.keyC.map((v, i) => (v + k * [0.4, 1, 0.6][i]) * d * m.side[i]) as [number, number, number], backC: r.backC.map((v, i) => (v + 1.2 * k) * d * m.back[i] + 0.9 * st.crash.shadow * [0.1, 1, 0.45][i]) as [number, number, number]};
};
