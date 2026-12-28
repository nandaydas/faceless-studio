// bastion: who stands where, what they do, and what every set is doing, per frame.
import {TOTAL, shotAt, cl, ease, T, SHOT_REAL as R, shotEndReal, type V3} from './clock14';
import {autoGaze} from '../../hotel-tv/src/engine/core/staging';
import {setRC} from '../../hotel-tv/src/engine/chars/charparts';
import {PersonP, seq} from '../../hotel-tv/src/engine/chars/rig';
import type {CarP, MeterP, Things} from '../../hotel-tv/src/engine/kits/downtown/street';
import type {CartP} from '../../hotel-tv/src/engine/kits/grocery/store';
import {CRASH, HANG, VAULT, SEA, BEACH, type Where} from './places';
import {LOOKS, type Expr, type Who} from '../../hotel-tv/src/engine/chars/charparts';
import {FAINT, faintAt} from './alive';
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
type Line = (typeof DATA.lines)[number];
export const isDown = (q?: {act: string}) => q?.act === 'fall' || q?.act === 'lie';
/** where person i of a line stands. Someone who falls or lies gets the outer place in front, with the head toward the middle, and the others move up */
export const placeOf = (l: Line, i: number): V3 => {
  if (l.scene === 'sea' || !l.who.some(isDown)) return spotOf(l.scene, i);
  const n = [...l.who.keys()].sort((a, b) => Number(isDown(l.who[b])) - Number(isDown(l.who[a]))).indexOf(i), s = spotOf(l.scene, n), m = (spotOf(l.scene, 0)[0] + spotOf(l.scene, 1)[0]) / 2;
  return isDown(l.who[i]) ? [m + [-0.6, 0.6, -0.6][n] * tall(l.who[i].c), s[1], [0.3, 0.75, 0.75][n]] : s;
};
/** the head of person i once they are on the floor */
export const headDown = (l: Line, i: number): V3 => { const p = placeOf(l, i), k = 1.14 * tall(l.who[i].c); return [p[0] + (p[0] < (spotOf(l.scene, 0)[0] + spotOf(l.scene, 1)[0]) / 2 ? k : -k), p[1] + 0.3, p[2]]; };
/** how far a falling person has tipped over, `t` seconds after grabbing the chest: a slow start, a hit on the floor, a small bounce */
const topple = (t: number) => { const u = cl((t - 0.32) / (FAINT - 0.32)), v = t - FAINT; return v < 0 ? u ** 2.4 : 1 - 0.07 * Math.abs(Math.sin(v * 13)) * Math.exp(-v * 9); };
/** the second view of line i starts on this exact frame; Infinity when it has none */
export const cutAt = (i: number) => {
  const a = R[key(i)], b = Math.min(TOTAL / 30, shotEndReal(key(i))), l = DATA.lines[i]; if (l.then === 'none' || b - a < 2) return Infinity;
  let c = a + (b - a) * 0.52; const t0 = faintAt(i) - 0.3, t1 = faintAt(i) + FAINT + 0.3;
  if (l.who.some((q) => q.act === 'fall') && c > t0 && c < t1) c = b - t1 > 0.7 ? t1 : t0 - a > 0.7 ? t0 : Infinity;   // never cut in the middle of a fall
  return Math.round(c * 30) / 30;
};
/** the first person of line i is on the floor for the whole of this view */
export const flatIn = (i: number, second: boolean) => { const q = DATA.lines[i].who[0]; return q?.act === 'lie' || (q?.act === 'fall' && second && cutAt(i) >= faintAt(i) + FAINT); };
export function stage(f: number): Stage {
  const s = shotAt(f), l = lineOf(s.name), t = f / 30, P: PersonP[] = [], where = WHERE[l.scene] as Where, sink = l.scene === 'sea' ? s.t : 0, li = DATA.lines.indexOf(l), second = t >= cutAt(li) - 1e-4, view = (second ? l.then : l.cam) as Cam,
    faceDown = view === 'close' && l.scene !== 'sea' && flatIn(li, second);   // close to a face on the floor, the legs and cropped heads of the others only distract
  if (l.scene !== 'space' && !showsObject(l, view) && !showsSign(li, view)) l.who.slice(0, l.scene[0] === 'p' ? 3 : 2).forEach((q, i) => { if (!SEAT[q.c] || (i && faceDown)) return; const a = Math.round((faintAt(li) - R[key(li)]) * 30), dn = isDown(q) && l.scene !== 'sea', at = placeOf(l, i), side = headDown(l, i)[0] > at[0] ? 1 : -1;
    const o = {...(!dn ? seq(s.lf, [[0, 'idle', 'neutral'], [5, (isDown(q) ? 'slump' : q.act === 'phone' ? 'call' : q.act) as any, q.expr as Expr]]) : q.act === 'lie' ? {act: 'lie' as const, expr: q.expr as Expr, lf: s.lf, down: side} : {...seq(s.lf, [[0, 'idle', 'worried'], [Math.max(4, a - 24), 'fall', 'worried'], [a + Math.round(FAINT * 30) - 4, 'lie', q.expr as Expr]]), down: side * topple(t - faintAt(li))}), talk: q.act === 'phone', view: 'front' as const, gaze: 'cam' as const, seed: 5 + q.c * 4};
    if (l.scene === 'sea') { const S = SHIPS[i], g = shipAt(i, f, sink), dx = -1.0 * S.s; P.push({who: SEAT[q.c], p: [sx + S.p[0] + dx * Math.cos(g.a) * Math.cos(S.ry), g.y + dx * Math.sin(g.a) + 0.02, S.p[2] - dx * Math.sin(S.ry) * 0.9], inCar: true, bg: i > 0, ...o} as PersonP); }
    else P.push({who: SEAT[q.c], p: at, ...o} as PersonP); });
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {} as Things, clock: 14, nStoryCars: 0, where, fx: {flash: 0, shake: 0}, crash: {logo: false, soot: 0, smoke: 1, planet: 0, shadow: 0, eyes: 0, lamp: 1}, hang: {no: false},
    space: {gap: 0.75, boom: 0, pod: [0.35 + 0.35 * s.t, 1.0 + 0.12 * Math.sin(t), 2.0], ps: 0.4, roll: -0.35 + 0.1 * Math.sin(t), near: false, call: 0, dead: 0}, vault: {lit: cl(s.lf / 26), stand: !l.who.length, beam: 0, down: 0, pod: false}, sea: {sink}};
}
