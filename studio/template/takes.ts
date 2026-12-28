// Camera: one take per line. Wide shows the place, medium the people, close the first face; angles alternate so cuts read as cuts.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../hotel-tv/src/engine/camera/takes_api';
import type {V3} from '../../hotel-tv/src/engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {HANG, SPACE, VAULT, SEA, BEACH} from './places';
import {P, key, placeNo, ownAt, OBJ, showsObject, showsSign, SIGN, type Scene, type Line, type Cam} from './project';
import {objOf, objAt} from './obj';
import {spotOf, cutAt, tall, isDown, flatIn, placeOf, headDown} from './stage';
import {signSize} from './alive';
import {signOf} from './project';
const WIDE: Partial<Record<Scene, [V3, V3]>> = {beach: [[BEACH[0] + 0.45, 1.05, -0.8], [1.45, 1.2, 0.5]], sea: [[SEA[0] + 0.2, 1.5, -2.4], [2.0, 1.6, 0.8]], hall: [[VAULT[0], 1.9, -3.0], [1.6, 1.7, 0.6]], workshop: [[HANG[0] - 0.2, 1.95, -1.6], [1.15, 1.6, 0.6]], space: [[SPACE[0], 2.3, 0], [1.9, 2.2, 0.5]], crash: [[-0.1, 1.2, -0.9], [1.8, 1.25, 0.5]]};
const wideOf = (s: Scene): [V3, V3] => WIDE[s] ?? [[ownAt(placeNo(s))[0], 1.45, -1.5], [1.5, 1.5, 0.6]];
const frame = (l: Line, cam: Cam, second = false): [V3, V3] => {
  const li = P.lines.indexOf(l); if (showsSign(li, cam)) { const q = signSize(signOf(li)!.kind), o = ownAt(placeNo(l.scene)); return [[o[0] + SIGN[0], q.y - 0.1, SIGN[2]], [q.w * 0.6, Math.max(0.62, q.h * 0.72), 0.2]]; }
  if (showsObject(l, cam)) { const i = placeNo(l.scene), o = objOf(i)!; if (cam === 'detail') { const [c, r] = o.focus; return [objAt(i, c), [r * 1.1, r * 1.1, r * 0.4]]; } return [objAt(i, [o.x, o.base + o.h * 0.5, OBJ.z]), [Math.max(0.55, o.w * 0.46), Math.max(0.5, o.h * 0.56), 0.4]]; }
  const n = l.scene === 'space' ? 0 : Math.min(3, l.who.length); if (cam === 'wide' || cam === 'object' || cam === 'detail' || cam === 'sign' || !n) return (cam !== 'medium' && cam !== 'close') || l.scene !== 'space' ? wideOf(l.scene) : [[SPACE[0], 2.1, 0], [1.3, 1.5, 0.4]];
  if (l.scene !== 'sea' && l.who.some(isDown) && !(cam === 'close' && !isDown(l.who[0]))) {   // a body on the floor needs a low, wide frame
    const on = flatIn(li, second), m = (spotOf(l.scene, 0)[0] + spotOf(l.scene, 1)[0]) / 2, flat = l.who.every((q) => q.act === 'lie' || (on && isDown(q)));
    if (l.cover && cam === 'medium') return [[m + 0.15, 0.9, 0.3], [n > 2 ? 1.05 : 0.86, 0.95, 0.3]];   // the thumbnail fills its frame
    return cam === 'close' && on ? [headDown(l, 0), [0.55, 0.45, 0.2]] : [[m, flat ? 0.5 : 0.95, 0.3], [1.2, flat ? 0.7 : 1.05, 0.3]];
  }
  const a = placeOf(l, 0), b = n > 1 && l.scene !== 'sea' ? spotOf(l.scene, 1) : a, y = l.scene === 'sea' ? 0.55 : a[1];
  if (placeNo(l.scene) >= 0 && n === 1 && cam === 'medium') return [[a[0] + 0.36, 1.0, a[2]], [0.82, 1.0, 0.2]];   // leaves room for the main object beside one person
  return cam === 'close' ? [[a[0], y + 1.32 * tall(l.who[0].c), a[2]], [0.5, 0.55, 0.2]] : [[(a[0] + b[0]) / 2, y + 1.0, a[2]], [0.55 + Math.abs(a[0] - b[0]) / 2, 1.0, 0.2]];
};
/** the views of a line in order: [name, camera, start]; a second view is a real cut inside the line */
const VIEWS: [string, Line, Cam, number, number][] = P.lines.flatMap((l, i) => { const c = cutAt(i), one: [string, Line, Cam, number, number] = [key(i), l, l.cam, R[key(i)], i]; return c === Infinity ? [one] : [one, [key(i) + 'b', l, l.then as Cam, c, i]]; });
/** zoom 1.2 frames 1.2x tighter */
export const PROPS: Props = Object.fromEntries(VIEWS.map(([k, l, cam]) => { const [c, r] = frame(l, cam, k.endsWith('b')), down = l.scene !== 'sea' && l.who.some(isDown) && r[0] >= 1, z = down ? Math.min(1, l.zoom || 1) : l.zoom || 1;   // zooming in would cut off the hat or feet of someone on the floor
  return [k, [c, [r[0] / z, r[1] / z, r[2] / z] as V3]]; }));
export const TAKES: Take[] = VIEWS.map(([k, l, cam, at, i], n) => ({name: k, why: l.text.slice(0, 60), keys: [K(at, 'prop:' + k, 'MCU', showsSign(i, cam) ? (n % 2 ? 9 : 15) : cam === 'detail' ? (n % 2 ? 24 : -24) : n % 2 ? 7 : -8, l.scene === 'sea' && cam === 'wide' ? 9 : cam === 'object' ? 7 : cam === 'detail' ? (PROPS[k][0][1] < 0.9 ? 14 : -3) : n % 3 === 2 ? -2 : 3, cam === 'close' || showsObject(l, cam) ? 40 : cam === 'medium' ? 43 : 50, {sy: l.cover ? -0.3 : 0, push: cam === 'object' ? 1.12 : 1.07, arc: showsObject(l, cam) ? (n % 2 ? -14 : 14) : 0})]}));
export const KICKS: Kick[] = P.lines.flatMap((l, i) => (l.sfx === 'boom' || l.sfx === 'impact' ? [{t: R[key(i)] + 0.05, a: 1.1, z: 0.03}] : []));
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
