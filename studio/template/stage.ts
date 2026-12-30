// bastion: who stands where, what they do, and what every set is doing, per frame.
import {TOTAL, shotAt, cl, ease, T, SHOT_REAL as R, shotEndReal, type V3} from './clock14';
import {autoGaze} from '../../engine/src/engine/core/staging';
import {setRC} from '../../engine/src/engine/chars/charparts';
import {PersonP, seq} from '../../engine/src/engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/src/engine/kits/downtown/street';
import type {CartP} from '../../engine/src/engine/kits/grocery/store';
import {CRASH, HANG, VAULT, SEA, BEACH, type Where} from './places';
import {LOOKS, type Expr, type Who} from '../../engine/src/engine/chars/charparts';
import {FAINT, faintAt} from './alive';
import {objOf} from './obj';
import {P as DATA, WHERE, lineOf, placeNo, ownAt, key, runOf, showsObject, showsSign, type Run, type Cam} from './project';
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
/** what the app calls an action -> the pose of the engine and the thing in the hand */
const WORK: Record<string, [string, PersonP['tool']]> = {hammer: ['hammer', 'hammer'], dig: ['dig', 'spade'], saw: ['saw', 'saw'], sweep: ['sweep', 'broom'], write: ['type', 'notebook'], carry: ['haul', 'box'], sip: ['sip', 'cup']};
export const isDown = (q?: {act: string}) => q?.act === 'fall' || q?.act === 'lie';
/** the acts of person c along a flight. Between their own lines they stay where they are; who went down stays down until a line has them do something else */
const actOf = (r: Run, i: number, c: number): {act: string; expr: string} => {
  const own = (k: number) => DATA.lines[k].who.find((q) => q.c === c); let k = i; while (k > r.a && !own(k)) k--;
  const q = own(k), first = DATA.lines.slice(r.a, r.b + 1).flatMap((l) => l.who).find((x) => x.c === c);
  if (!q) return first?.act === 'lie' ? first : {act: 'idle', expr: 'neutral'};
  const was = k > r.a ? isDown(actOf(r, k - 1, c)) : q.act === 'lie';
  if (isDown(q)) return {act: was || k < i ? 'lie' : 'fall', expr: q.expr};
  return k < i ? {act: 'idle', expr: ['happy', 'smirk', 'worried', 'sad', 'angry', 'smug', 'tired', 'proud'].includes(q.expr) ? q.expr : 'neutral'} : q;
};
const mid = (s: Line['scene']) => (spotOf(s, 0)[0] + spotOf(s, 1)[0]) / 2;
/** everybody's place for a whole flight: who falls gets the front with room to fall, the others spread out around the main object, so the camera can look between them */
const SPOTS = new Map<Run, Map<number, V3>>();
const spotsOf = (r: Run) => { let m = SPOTS.get(r); if (m) return m; SPOTS.set(r, m = new Map()); const s = DATA.lines[r.a].scene, own = placeNo(s) >= 0, x0 = own ? ownAt(placeNo(s))[0] : 0, L = DATA.lines.slice(r.a, r.b + 1);
  const down = s === 'sea' ? [] : r.who.filter((c) => L.some((l) => l.who.some((q) => q.c === c && isDown(q)))).slice(0, 2), up = r.who.filter((c) => !down.includes(c)), sign = L.some((l) => l.sign.kind !== 'none');
  down.forEach((c, n) => m!.set(c, [mid(s) + [-0.6, 0.6][n] * tall(c), spotOf(s, 0)[1], [0.3, 0.75][n]]));
  if (!own) { up.forEach((c, n) => m!.set(c, spotOf(s, Math.min(1, n + down.length)))); return m; }
  const wide = L.some((l) => showsObject(l, l.cam) || showsObject(l, l.then as Cam)) ? objOf(placeNo(s))!.w * 0.29 + 0.42 : 0, near = Math.max(r.who.length < 3 ? 0.63 : 0.72, Math.min(0.95, wide)), free = ((down.length ? [[1.2, -0.3], [-1.3, -0.3], [1.92, 0], [-2.0, 0], [2.6, 0.3]] : [[-near, -0.3], [near, -0.3], [near + 0.72, 0], [-near - 0.72, 0], [near + 1.44, 0.3]]) as [number, number][]).sort((p, q) => (sign ? +(p[0] < -1) - +(q[0] < -1) : 0)).slice(0, up.length);   // nobody in front of a sign at the left while there is room
  // who is in the same lines stands together: the order with the least width over all lines
  const orders = (a: number[]): number[][] => (a.length < 2 ? [a] : a.flatMap((c) => orders(a.filter((x) => x !== c)).map((o) => [c, ...o]))), width = (o: number[]) => L.reduce((s, l) => { const X = l.who.map((q) => free[o.indexOf(q.c)]?.[0]).filter((x) => x !== undefined); return s + (X.length > 1 ? Math.max(...X) - Math.min(...X) : X.length ? 0.1 * Math.abs(X[0]) : 0); }, 0);
  const best = orders(up).reduce((a, o) => (width(o) < width(a) - 1e-6 ? o : a), up); best.forEach((c, n) => free[n] && m!.set(c, [x0 + free[n][0], 0, free[n][1]])); return m; };
/** someone whose first line comes later in the flight walks in from the side and is there when it starts; null = already standing. u: 0 at the start of the walk, 1 there */
const WALK = 1.5, comes = (r: Run, c: number, at: V3, t: number) => { let k = r.a; while (!DATA.lines[k].who.some((q) => q.c === c)) k++; const q = DATA.lines[k].who.find((x) => x.c === c)!, no = placeNo(DATA.lines[k].scene); if (k === r.a || no < 0 || isDown(q) || q.expr === 'asleep') return null;
  const x0 = ownAt(no)[0], s = at[0] < x0 ? -1 : 1, from = x0 + s * 3.1, d = Math.abs(from - at[0]) / WALK;
  let there = R[key(k)] + 0.25; for (let j = k - 1; s < 0 && j >= r.a; j--) { const l = DATA.lines[j], two = cutAt(j) < Infinity; if (!showsSign(j, two ? l.then as Cam : l.cam)) break; there = (two ? cutAt(j) : R[key(j)]) + 0.1; if (two && !showsSign(j, l.cam)) break; }   // never past the sign while the camera reads it: they come before that
  const u = there - d < R[key(r.a)] ? 1 : (t - (there - d)) / d; return u >= 1 ? null : {u, dir: -s as 1 | -1, p: [from + (at[0] - from) * u, 0, at[2] + 0.4 * (1 - ease((u - 0.6) / 0.4))] as V3, expr: q.expr}; };
/** the people who can stand in the camera's way in line l */
export const crowd = (l: Line): V3[] => [...spotsOf(runOf(DATA.lines.indexOf(l))).values()];
export const placeOf = (l: Line, i: number): V3 => (l.who[i] && spotsOf(runOf(DATA.lines.indexOf(l))).get(l.who[i].c)) || spotOf(l.scene, Math.min(i, 1));
/** the head of person i once they are on the floor */
export const headDown = (l: Line, i: number): V3 => { const p = placeOf(l, i), k = 1.14 * tall(l.who[i].c); return [p[0] + (p[0] < mid(l.scene) ? k : -k), p[1] + 0.3, p[2]]; };
/** how far a falling person has tipped over, `t` seconds after grabbing the chest: a slow start, a hit on the floor, a small bounce */
const topple = (t: number) => { const u = cl((t - 0.32) / (FAINT - 0.32)), v = t - FAINT; return v < 0 ? u ** 2.4 : 1 - 0.07 * Math.abs(Math.sin(v * 13)) * Math.exp(-v * 9); };
/** the camera leaves for the second view of line i at this moment; Infinity when it has none */
export const cutAt = (i: number) => {
  const a = R[key(i)], b = Math.min(TOTAL / 30, shotEndReal(key(i))), l = DATA.lines[i]; if (l.then === 'none' || b - a < 2) return Infinity;
  let c = a + (b - a) * 0.52; const t0 = faintAt(i) - 0.3, t1 = faintAt(i) + FAINT + 0.3;
  if (l.who.some((q) => q.act === 'fall') && ['object', 'detail', 'sign'].includes(l.cam)) c = Math.max(a + 0.5, Math.min(c, t0 - 0.5));   // the camera is on the person before they fall
  else if (l.who.some((q) => q.act === 'fall') && c > t0 && c < t1) c = b - t1 > 0.7 ? t1 : t0 - a > 0.7 ? t0 : Infinity;   // never fly off in the middle of a fall
  return Math.round(c * 30) / 30;
};
/** the first person of line i is on the floor for the whole of this view */
export const flatIn = (i: number, second: boolean) => { const q = DATA.lines[i].who[0]; return q?.act === 'lie' || (q?.act === 'fall' && second && cutAt(i) >= faintAt(i) + FAINT); };
export function stage(f: number): Stage {
  const s = shotAt(f), l = lineOf(s.name), t = f / 30, P: PersonP[] = [], where = WHERE[l.scene] as Where, sink = l.scene === 'sea' ? s.t : 0, li = DATA.lines.indexOf(l), r = runOf(li), sea = l.scene === 'sea';
  if (l.scene !== 'space') r.who.forEach((c, i) => { if (!SEAT[c]) return; const at = spotsOf(r).get(c)!, side = at[0] < mid(l.scene) ? 1 : -1, w = comes(r, c, at, t), name = (q: {act: string}) => (isDown(q) && sea ? 'slump' : q.act === 'phone' ? 'call' : WORK[q.act]?.[0] ?? q.act) as any;
    if (w) { if (w.u > 0) P.push({who: SEAT[c], p: w.p, act: 'walk', view: 'side', dir: w.dir, expr: 'neutral', seed: 5 + c * 4} as PersonP); return; }
    const q = actOf(r, li, c), was = li > r.a ? actOf(r, li - 1, c) : null, same = was && was.act === q.act && was.expr === q.expr, dn = isDown(q) && !sea, up = !dn && !sea && isDown(was ?? undefined), a = Math.round((faintAt(li) - R[key(li)]) * 30);
    const from = [0, was ? name(was) : 'idle', (was?.expr ?? 'neutral') as Expr] as [number, any, Expr], o = {...(same && !(dn && q.act === 'fall') ? {act: name(q), expr: q.expr as Expr, lf: 999} : q.act === 'lie' || !dn ? was || !dn ? seq(s.lf, [from, [5, name(q), q.expr as Expr]]) : {act: 'lie' as const, expr: q.expr as Expr, lf: s.lf} : seq(s.lf, [[0, from[1], 'worried'], [Math.max(4, a - 24), 'fall', 'worried'], [a + Math.round(FAINT * 30) - 4, 'lie', q.expr as Expr]])),
      down: dn ? side * (q.act === 'lie' ? 1 : topple(t - faintAt(li))) : up ? side * (1 - ease(s.lf / 22)) : undefined, talk: q.act === 'phone', tool: WORK[q.act]?.[1], view: 'front' as const, gaze: 'cam' as const, seed: 5 + c * 4};
    if (sea) { const S = SHIPS[i], g = shipAt(i, f, sink), dx = -1.0 * S.s; P.push({who: SEAT[c], p: [sx + S.p[0] + dx * Math.cos(g.a) * Math.cos(S.ry), g.y + dx * Math.sin(g.a) + 0.02, S.p[2] - dx * Math.sin(S.ry) * 0.9], inCar: true, bg: i > 0, ...o} as PersonP); }
    else P.push({who: SEAT[c], p: at, ...o} as PersonP); });
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {} as Things, clock: 14, nStoryCars: 0, where, fx: {flash: 0, shake: 0}, crash: {logo: false, soot: 0, smoke: 1, planet: 0, shadow: 0, eyes: 0, lamp: 1}, hang: {no: false},
    space: {gap: 0.75, boom: 0, pod: [0.35 + 0.35 * s.t, 1.0 + 0.12 * Math.sin(t), 2.0], ps: 0.4, roll: -0.35 + 0.1 * Math.sin(t), near: false, call: 0, dead: 0}, vault: {lit: cl(s.lf / 26), stand: !l.who.length, beam: 0, down: 0, pod: false}, sea: {sink}};
}
