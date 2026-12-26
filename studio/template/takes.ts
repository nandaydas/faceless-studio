// Camera: one take per line. Wide shows the place, medium the people, close the first face; angles alternate so cuts read as cuts.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../hotel-tv/src/engine/camera/takes_api';
import type {V3} from '../../hotel-tv/src/engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {HANG, SPACE, VAULT, SEA, BEACH} from './places';
import {P, key, type Scene, type Line} from './project';
import {spotOf} from './stage';
const WIDE: Record<Scene, [V3, V3]> = {beach: [[BEACH[0] + 0.45, 1.05, -0.8], [1.45, 1.2, 0.5]], sea: [[SEA[0] + 0.2, 1.5, -2.4], [2.0, 1.6, 0.8]], hall: [[VAULT[0], 1.9, -3.0], [1.6, 1.7, 0.6]], workshop: [[HANG[0] - 0.2, 1.95, -1.6], [1.15, 1.6, 0.6]], space: [[SPACE[0], 2.3, 0], [1.9, 2.2, 0.5]], crash: [[-0.1, 1.2, -0.9], [1.8, 1.25, 0.5]]};
const frame = (l: Line): [V3, V3] => {
  const n = l.scene === 'space' ? 0 : Math.min(2, l.who.length); if (l.cam === 'wide' || !n) return l.cam === 'wide' || l.scene !== 'space' ? WIDE[l.scene] : [[SPACE[0], 2.1, 0], [1.3, 1.5, 0.4]];
  const a = spotOf(l.scene, 0), b = n > 1 && l.scene !== 'sea' ? spotOf(l.scene, 1) : a, y = l.scene === 'sea' ? 0.55 : a[1];
  return l.cam === 'close' ? [[a[0], y + 1.32, a[2]], [0.5, 0.55, 0.2]] : [[(a[0] + b[0]) / 2, y + 1.0, a[2]], [0.55 + Math.abs(a[0] - b[0]) / 2, 1.0, 0.2]];
};
/** zoom 1.2 frames 1.2x tighter */
export const PROPS: Props = Object.fromEntries(P.lines.map((l, i) => { const [c, r] = frame(l), z = l.zoom || 1; return [key(i), [c, [r[0] / z, r[1] / z, r[2] / z] as V3]]; }));
export const TAKES: Take[] = P.lines.map((l, i) => ({name: key(i), why: l.text.slice(0, 60), keys: [K(R[key(i)], 'prop:' + key(i), 'MCU', i % 2 ? 7 : -8, l.scene === 'sea' && l.cam === 'wide' ? 9 : i % 3 === 2 ? -2 : 3, l.cam === 'close' ? 40 : l.cam === 'medium' ? 43 : 50, {push: 1.07})]}));
export const KICKS: Kick[] = P.lines.flatMap((l, i) => (l.sfx === 'boom' || l.sfx === 'impact' ? [{t: R[key(i)] + 0.05, a: 1.1, z: 0.03}] : []));
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
