// Camera: one unbroken flight per place, like a drone that never stops. Every view of every line is a point it passes: wide shows the place, medium the people, close the first face, object the main thing, sky the whole land from high above, way the railway, road or river from close by.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/src/engine/camera/takes_api';
import type {V3} from '../../engine/src/engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {HANG, SPACE, VAULT, SEA, BEACH} from './places';
import {P, key, placeNo, ownAt, roomK, showsObject, showsSign, SIGN, RUNS, LEAN, WAY, landOf, type Scene, type Line, type Cam} from './project';
import {objOf, objAt} from './obj';
import {spotOf, cutAt, tall, isDown, flatIn, placeOf, headDown, crowd} from './stage';
import {signSize} from './alive';
import {signOf} from './project';
const WIDE: Partial<Record<Scene, [V3, V3]>> = {beach: [[BEACH[0] + 0.45, 1.05, -0.8], [1.45, 1.2, 0.5]], sea: [[SEA[0] + 0.2, 1.5, -2.4], [2.0, 1.6, 0.8]], hall: [[VAULT[0], 1.9, -3.0], [1.6, 1.7, 0.6]], workshop: [[HANG[0] - 0.2, 1.95, -1.6], [1.15, 1.6, 0.6]], space: [[SPACE[0], 2.3, 0], [1.9, 2.2, 0.5]], crash: [[-0.1, 1.2, -0.9], [1.8, 1.25, 0.5]]};
const wideOf = (s: Scene): [V3, V3] => WIDE[s] ?? (roomK(P.places[placeNo(s)]) > 1 ? [[ownAt(placeNo(s))[0], 2.4, -2.6], [2.4, 2.7, 0.6]] : objOf(placeNo(s))?.big ? [[ownAt(placeNo(s))[0], 2.3, -1.5], [2.5, 2.6, 0.6]] : null) ?? (landOf({scene: s} as Line) ? [[ownAt(placeNo(s))[0], 1.7, -1.5], [1.9, 1.8, 0.6]] : [[ownAt(placeNo(s))[0], 1.45, -1.5], [1.5, 1.5, 0.6]]);
const outside = (l: Line, cam: Cam) => (cam === 'sky' || cam === 'way') && !!landOf(l);
const frame = (l: Line, cam: Cam, second = false): [V3, V3] => {
  const li = P.lines.indexOf(l); if (showsSign(li, cam)) { const q = signSize(signOf(li)!.kind), o = ownAt(placeNo(l.scene)); return [[o[0] + SIGN[0], q.y - 0.1, SIGN[2]], [q.w * 0.6, Math.max(0.62, q.h * 0.72), 0.2]]; }
  if (outside(l, cam)) { const x = ownAt(placeNo(l.scene))[0]; return cam === 'sky' ? [[x + 0.8, 0.4, -6], [4.6, 4, 1]] : [[x + WAY + LEAN * -8 - 0.3, 1.6, -8], [2.3, 2.1, 0.3]]; }
  if (showsObject(l, cam)) { const i = placeNo(l.scene), o = objOf(i)!; if (cam === 'detail') { const [c, r] = o.focus; return [objAt(i, c), [r * 1.1, r * 1.1, r * 0.4]]; } return [objAt(i, [o.x, o.base + o.h * 0.5, o.z]), [Math.max(0.55, o.w * 0.46), Math.max(0.5, o.h * 0.56), 0.4]]; }
  const n = l.scene === 'space' ? 0 : Math.min(3, l.who.length); if (cam === 'wide' || cam === 'object' || cam === 'detail' || cam === 'sign' || cam === 'sky' || cam === 'way' || !n) return (cam !== 'medium' && cam !== 'close') || l.scene !== 'space' ? wideOf(l.scene) : [[SPACE[0], 2.1, 0], [1.3, 1.5, 0.4]];
  if (l.scene !== 'sea' && l.who.some(isDown) && !(cam === 'close' && !isDown(l.who[0]))) {   // a body on the floor needs a low, wide frame
    const on = flatIn(li, second), d = l.who.findIndex(isDown), m = (spotOf(l.scene, 0)[0] + spotOf(l.scene, 1)[0]) / 2, flat = l.who.every((q) => q.act === 'lie' || (on && isDown(q)));
    if (l.cover && cam === 'medium') return [[m + 0.15, 0.9, 0.3], [n > 2 ? 1.05 : 0.86, 0.95, 0.3]];   // the thumbnail fills its frame
    return cam === 'close' && on ? [headDown(l, d), [0.55, 0.45, 0.2]] : (([a, b]) => [[(a + b) / 2, flat ? 0.5 : 0.95, 0.3], [(b - a) / 2, flat ? 0.7 : 1.05, 0.3]] as [V3, V3])([Math.min(m - 1.1, ...l.who.map((_, i) => placeOf(l, i)[0] - 0.48)), Math.max(m + 1.0, ...l.who.map((_, i) => placeOf(l, i)[0] + 0.48))]);
  }
  const a = placeOf(l, 0), b = n > 1 && l.scene !== 'sea' ? placeOf(l, 1) : a, X = l.scene === 'sea' ? [a[0]] : l.who.map((_, i) => placeOf(l, i)[0]), x0 = Math.min(...X), x1 = Math.max(...X), y = l.scene === 'sea' ? 0.55 : a[1];
  if (placeNo(l.scene) >= 0 && n === 1 && cam === 'medium') return [[a[0] + 0.36, 1.0, a[2]], [0.82, 1.0, 0.2]];   // leaves room for the main object beside one person
  return cam === 'close' ? [[a[0], y + 1.32 * tall(l.who[0].c), a[2]], [0.5, 0.55, 0.2]] : [[(x0 + x1) / 2, y + 1.0, (a[2] + b[2]) / 2], [0.55 + Math.min(1.5, (x1 - x0) / 2), 1.0, 0.2]];
};
type View = {k: string; l: Line; cam: Cam; at: number; i: number; box: [V3, V3]};
/** where the camera stops, in order: one or two views for each line */
const VIEWS: View[] = P.lines.flatMap((l, i) => { const c = cutAt(i); return ([[key(i), l.cam, R[key(i)]], ...(c === Infinity ? [] : [[key(i) + 'b', l.then, c]])] as [string, Cam, number][]).map(([k, cam, at]) => {
  const [p, r] = frame(l, cam, k.endsWith('b')), down = l.scene !== 'sea' && l.who.some(isDown) && r[0] >= 1, z = down ? Math.min(1, l.zoom || 1) : l.zoom || 1;   // zooming in would cut off the hat or feet of someone on the floor
  return {k, l, cam, at, i, box: [p, [r[0] / z, r[1] / z, r[2] / z]] as [V3, V3]}; }); });
/** how far to the side the camera flies out of a place, and into the next one from the other side */
const FLY = 1.15, side = (v: View, d: number, w: number): [V3, V3] => [[v.box[0][0] + (outside(v.l, v.cam) ? 0 : d * Math.min(1, v.box[1][0])), v.box[0][1], v.box[0][2]], [v.box[1][0] * w, v.box[1][1] * w, v.box[1][2]]];
export const PROPS: Props = Object.fromEntries(VIEWS.flatMap((v) => [[v.k, v.box], [v.k + 'in', side(v, -FLY, 1.12)], [v.k + 'out', side(v, FLY, 1.05)]]));
/** the angle from which nobody stands between the camera and the object: the wanted one when it is free */
const clear = (v: View, want: number) => { const [p, r] = v.box, d = Math.max(r[0] / 0.17, r[1] / 0.3), gap = (az: number) => { const s = Math.sin((az * Math.PI) / 180), c = Math.cos((az * Math.PI) / 180); return Math.min(9, ...crowd(v.l).map((q) => { const x = q[0] - p[0], z = q[2] - p[2], u = x * s + z * c; return u > d + 0.3 ? 9 : Math.abs(x * c - z * s) - 0.42 - (r[0] * Math.max(0, d - u)) / d; })); };
  if (v.cam === 'object' && objOf(placeNo(v.l.scene))?.big) return want; const all = [want, -want, 0, want / 2, -want / 2, 30, -30]; return all.find((a) => gap(a) > 0) ?? all.reduce((a, b) => (gap(b) > gap(a) ? b : a)); };
/** [el, sy] that put the feet of people and things on the line of the captions, so the ground does not fill the lower half (a small object higher, or the words would cover its wheels): outdoors the camera stands at eye height and looks up a little, in a room it stays level and goes lower, or the ceiling would fill the top. The engine lets an MCU fill 76 % of the width and 61.5 % of the height around a middle at 0.165 */
const pose = (v: View, fov: number, el: number): [number, number] => { const [p, r] = v.box, T = Math.tan((fov * Math.PI) / 360), o = objOf(placeNo(v.l.scene)), FEET = v.cam === 'object' && o && !o.big ? -0.24 : -0.44; if (placeNo(v.l.scene) < 0 || p[1] - r[1] > 0.45 || v.cam === 'detail' || v.cam === 'sign') return [el, 0];
  const d = Math.max(r[0] / (0.76 * T * 0.5625), r[1] / (0.615 * T)), eye = v.cam === 'object' && o?.big ? 1.9 : v.cam === 'medium' ? 1.1 : 1.5, low = Math.atan(-FEET * T), up = Math.max(-0.12, Math.min(P.places[placeNo(v.l.scene)].kind === 'indoors' ? -0.04 : 0.24, low - Math.atan(eye / d))), hc = Math.max(0.6, d * Math.tan(low - up)); return [(-up * 180) / Math.PI, Math.max(-0.45, Math.min(0.1, Math.tan(Math.atan((p[1] - hc) / d) - up) / T - 0.165))]; };
const stop = (v: View, at: number, k = v.k, o: object = {}) => { const {l, cam, i} = v, big = showsObject(l, cam), x = v.box[0][0] - (placeNo(l.scene) >= 0 ? ownAt(placeNo(l.scene))[0] : v.box[0][0]), flat = placeNo(l.scene) < 0;   // it swings round to look at people from the middle of the place
  // beside the way, between the people and the train
  if (outside(l, cam)) { const drop = ['coast', 'canyon'].includes(landOf(l)!.land); return cam === 'sky' ? K(at, 'prop:' + k, 'MCU', drop ? 17 : -9, 17, 52, {sy: -0.12, push: 1.04, arc: drop ? -7 : 8, dof: 1, ...o}) : K(at, 'prop:' + k, 'MCU', -5, -1, 48, {push: 1.05, arc: 2, dof: 6, ...o}); }
  const fov = cam === 'close' || big ? 40 : cam === 'medium' ? 43 : 50, el = cam === 'object' ? 7 : cam === 'detail' ? (v.box[0][1] < 0.9 ? 14 : -3) : l.scene === 'sea' && cam === 'wide' ? 9 : cam === 'wide' ? 5 : i % 3 === 2 ? -1 : 3, [tip, sy] = l.cover ? [el, -0.3] : cam === 'close' ? [el, 0] : pose(v, fov, el);
  return K(at, 'prop:' + k, 'MCU', showsSign(i, cam) ? clear(v, 9) : cam === 'detail' ? clear(v, i % 2 ? 22 : -22) : big ? clear(v, i % 2 ? 7 : -7) : flat || Math.abs(x) < 0.3 ? (i % 2 ? 7 : -7) : Math.max(-13, Math.min(13, -x * 11)), tip, fov, {sy, push: big ? 1.06 : 1.05, arc: big ? (i % 2 ? -8 : 8) : 0, ...o}); };
const far = (a: View, b: View) => Math.hypot(a.box[0][0] - b.box[0][0], a.box[0][1] - b.box[0][1], a.box[1][0] - b.box[1][0]);
export const TAKES: Take[] = RUNS.map((r, n) => {
  const V = VIEWS.filter((v) => v.i >= r.a && v.i <= r.b).filter((v, j, all) => !j || far(all[j - 1], v) > 0.12), first = V[0], last = V[V.length - 1], t1 = n + 1 < RUNS.length ? R[key(RUNS[n + 1].a)] : Infinity, plain = P.lines[r.a].cover || P.lines[r.a].scene === 'space';
  const keys = [plain || !n ? stop(first, first.at) : stop(first, first.at, first.k + 'in', {settle: [0, 0.01], push: 1, arc: 0})]; if (!plain && n) keys.push(stop(first, first.at + 0.02, first.k, {move: 'dolly', lead: 0, dur: 0.95}));
  V.slice(1).forEach((v, j) => { const room = (V[j + 2]?.at ?? t1) - v.at, w = Math.min(outside(v.l, v.cam) || outside(V[j].l, V[j].cam) || Math.max(v.box[1][1], V[j].box[1][1]) > 2.2 ? 2.6 : 1.9, 1.05 + 0.3 * far(V[j], v), Math.max(0.6, room * 0.8)); keys.push(stop(v, v.at, v.k, {move: 'arc', lead: Math.min(0.3, w * 0.3), dur: w})); });
  if (!plain && t1 < Infinity && t1 - last.at > 1.5) keys.push(stop(last, t1 - 0.5, last.k + 'out', {move: 'dolly', lead: 0, dur: 0.75, push: 1, arc: 0}));   // still flying when the next place blends in
  return {name: key(r.a), why: P.lines[r.a].text.slice(0, 60), keys, fly: true};
});
export const KICKS: Kick[] = P.lines.flatMap((l, i) => (l.sfx === 'boom' || l.sfx === 'impact' ? [{t: R[key(i)] + 0.05, a: 1.1, z: 0.03}] : []));
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
