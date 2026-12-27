// bastion: who stands where, what they do, and what every set is doing, per frame.
import {TOTAL, shotAt, cl, ease, T, SHOT_REAL as R, shotEndReal, type V3} from './clock14';
import {autoGaze} from '../../hotel-tv/src/engine/core/staging';
import {setRC} from '../../hotel-tv/src/engine/chars/charparts';
import {PersonP, seq} from '../../hotel-tv/src/engine/chars/rig';
import type {CarP, MeterP, Things} from '../../hotel-tv/src/engine/kits/downtown/street';
import type {CartP} from '../../hotel-tv/src/engine/kits/grocery/store';
import {CRASH, HANG, VAULT, SEA, BEACH, type Where} from './places';
import {LOOKS, type Expr, type Who} from '../../hotel-tv/src/engine/chars/charparts';
import {P as DATA, WHERE, lineOf, placeNo, ownAt, showsObject, showsSign, key, type Cam} from './project';
setRC();   // this video's cast is drawn in the round-head style of engine/chars/rc.ts
export {TOTAL, shotAt};
export type Stage = {
  people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; where: Where;
  fx: {flash: number; shake: number};
  crash: {logo: boolean; soot: number; smoke: number; planet: number; shadow: number; eyes: number; lamp: number};
  hang: {no: boolean}; space: {gap: number; boom: number; pod: V3; ps: number; roll: number; near: boolean; call: number; dead: number};
  vault: {lit: number; stand: boolean; beam: number; down: number; pod: boolean}; sea: {sink: number};
};
const [sx] = SEA;
/** ships in the storm: local place of the deck captain, sinking and leaning with time. i = 0 is the one in front */
export const SHIPS: {p: V3; s: number; lean: number; ry: number}[] = [{p: [0.55, 0.62, 0.0], s: 1, lean: 0.1, ry: 0}, {p: [-1.55, 0.5, -3.4], s: 0.9, lean: 0.2, ry: 0.35}, {p: [2.3, 0.42, -5.4], s: 1, lean: 0.24, ry: -0.3}];
export const shipAt = (i: number, f: number, sink: number) => { const q = SHIPS[i], t = f / 30, a = q.lean * (0.35 + 0.65 * sink) + 0.035 * Math.sin(t * 1.3 + i * 2); return {y: q.p[1] - 0.42 * sink + 0.06 * Math.sin(t * 1.1 + i), a}; };

/** the cast made in the app takes six seats of the engine's cast list, for this video only */
const SEAT: Who[] = ['ls_boat', 'ls_cap1', 'ls_cap2', 'ls_cap3', 'ls_v1', 'ls_ran'], opt = (v: string) => (v && v !== 'none' ? v : undefined);
/** [height, width] of a build */
const BUILD: Record<string, [number, number]> = {child: [0.74, 0.92], short: [0.9, 1.04], tall: [1.1, 0.92], broad: [1.06, 1.24]}, buildOf = (i: number) => BUILD[DATA.cast[i]?.size] ?? [1, 1];
/** how tall a character is against an average one, for the camera */
export const tall = (i: number) => buildOf(i)[0];
DATA.cast.slice(0, 6).forEach((c, i) => { const L = LOOKS as Record<string, any>; L[SEAT[i]] = {...L[SEAT[i]], scale: L[SEAT[i]].scale * buildOf(i)[0], wide: Math.min(1.45, L[SEAT[i]].wide * buildOf(i)[1]), hatCol: c.hatCol, hair: c.hairCol, main: c.main, second: c.second, accent: c.accent, pants: c.pants, rc: {hair: c.hair, fit: c.fit, hat: opt(c.hat), pattern: c.pattern, wear: c.wear, cape: c.wear.includes('cape') ? c.accent : undefined, specs: opt(c.specs), beard: opt(c.beard), stache: opt(c.stache)}}; });
/** where one or two people stand in each place */
const SPOT: Record<string, [V3, V3]> = {beach: [[BEACH[0] - 0.35, 0, -0.35], [BEACH[0] - 1.25, 0, -0.2]], vault: [[VAULT[0] - 0.45, 0, -0.9], [VAULT[0] + 0.55, 0, -0.9]], hang: [[HANG[0] - 0.45, 0.06, -0.6], [HANG[0] + 0.55, 0.06, -0.6]], crash: [[CRASH[0] - 0.4, 0, 0.0], [CRASH[0] - 1.2, 0, 0.1]]};
export const spotOf = (scene: keyof typeof WHERE, i: number): V3 => (scene === 'sea' ? [sx + SHIPS[i].p[0] - 1.0, 0.6, SHIPS[i].p[2]] : placeNo(scene) >= 0 ? [ownAt(placeNo(scene))[0] + [-0.62, 0.64, 0.02][i], 0, [-0.3, -0.3, 0.0][i]] : SPOT[WHERE[scene]]?.[i] ?? [0, 0, 0]);
/** the second view of line i starts on this exact frame; Infinity when it has none */
export const cutAt = (i: number) => { const a = R[key(i)], b = Math.min(TOTAL / 30, shotEndReal(key(i))); return DATA.lines[i].then === 'none' || b - a < 2 ? Infinity : Math.round((a + (b - a) * 0.52) * 30) / 30; };
export function stage(f: number): Stage {
  const s = shotAt(f), l = lineOf(s.name), t = f / 30, P: PersonP[] = [], where = WHERE[l.scene] as Where, sink = l.scene === 'sea' ? s.t : 0, li = DATA.lines.indexOf(l), view = (t >= cutAt(li) - 1e-4 ? l.then : l.cam) as Cam;
  if (l.scene !== 'space' && !showsObject(l, view) && !showsSign(li, view)) l.who.slice(0, l.scene[0] === 'p' ? 3 : 2).forEach((q, i) => { if (!SEAT[q.c]) return; const o = {...seq(s.lf, [[0, 'idle', 'neutral'], [5, q.act as any, q.expr as Expr]]), view: 'front' as const, gaze: 'cam' as const, seed: 5 + q.c * 4};
    if (l.scene === 'sea') { const S = SHIPS[i], g = shipAt(i, f, sink), dx = -1.0 * S.s; P.push({who: SEAT[q.c], p: [sx + S.p[0] + dx * Math.cos(g.a) * Math.cos(S.ry), g.y + dx * Math.sin(g.a) + 0.02, S.p[2] - dx * Math.sin(S.ry) * 0.9], inCar: true, bg: i > 0, ...o} as PersonP); }
    else P.push({who: SEAT[q.c], p: spotOf(l.scene, i), ...o} as PersonP); });
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {} as Things, clock: 14, nStoryCars: 0, where, fx: {flash: 0, shake: 0}, crash: {logo: false, soot: 0, smoke: 1, planet: 0, shadow: 0, eyes: 0, lamp: 1}, hang: {no: false},
    space: {gap: 0.75, boom: 0, pod: [0.35 + 0.35 * s.t, 1.0 + 0.12 * Math.sin(t), 2.0], ps: 0.4, roll: -0.35 + 0.1 * Math.sin(t), near: false, call: 0, dead: 0}, vault: {lit: cl(s.lf / 26), stand: !l.who.length, beam: 0, down: 0, pod: false}, sea: {sink}};
}
