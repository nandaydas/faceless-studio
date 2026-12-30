// Solids for the checkers. [x0, x1, y0, y1, z0, z1, name]
import {P, key, ownAt, RUNS, roomK} from './project';
import {objOf} from './obj';
import {CRASH, HANG, VAULT, BEACH, POD, PLINTH, VPOD} from './places';
type Box = [number, number, number, number, number, number, string];
const room = (x: number, w: number, z0: number, z1: number, n: string, h = 5): Box[] => [[x - w - 0.3, x + w + 0.3, 0, h, z0 - 0.4, z0, n + ' back wall'], [x - w - 0.4, x - w, 0, h, z0, z1, n + ' left wall'], [x + w, x + w + 0.4, 0, h, z0, z1, n + ' right wall']];
export const SOLIDS: Box[] = [
  [POD[0] - 0.8, POD[0] + 0.8, 0, 2.0, POD[2] - 0.8, POD[2] + 0.7, 'crashed pod'], [CRASH[0] - 14, CRASH[0] + 14, 0, 9, -14.4, -14, 'sky'],
  ...room(HANG[0], 4.4, -3.4, 5, 'workshop'), [HANG[0] - 3.0, HANG[0] - 1.4, 0, 0.95, -2.7, -1.9, 'bench'],
  ...room(VAULT[0], 5.0, -4.2, 6, 'vault'), [PLINTH[0] - 0.24, PLINTH[0] + 0.24, 0, 1.0, PLINTH[2] - 0.24, PLINTH[2] + 0.24, 'empty stand'], [VPOD[0] - 0.7, VPOD[0] + 0.7, 0, 2.0, VPOD[2] - 0.7, VPOD[2] + 0.7, 'escape pod'],
  ...P.places.flatMap((p, i) => { const k = roomK(p), o = objOf(i), x = ownAt(i)[0] + (o?.x ?? 0); /* the front half is left out: the camera looks at the middle of the object, which must not count as hidden behind itself */ return [...(p.kind === 'indoors' ? room(ownAt(i)[0], 3.3 * k, -3.2 * k, 5 * k, p.name, 5 * k) : []), ...(o?.big && o.dep > 1.1 ? [[x - o.w / 2, x + o.w / 2, 0, o.h, o.z - o.dep / 2, o.z - 0.45, p.object!.name] as Box] : [])]; }),
  [BEACH[0] + 0.5, BEACH[0] + 2.6, 0, 0.7, -1.7, -0.7, 'lifeboat'],
];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((x) => /crashed pod|bench|escape pod|lifeboat/.test(x[6]));
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = RUNS.flatMap((r) => { const s = P.lines[r.a].scene, all = Array.from({length: 80}, (_, j) => key(r.a) + Math.floor(j / 2) + (j % 2 ? '~' : '')); return s === 'workshop' ? all.map((k) => ({key: k, kind: 'FLOOR', why: 'they stand on the 6 cm turntable (gate keys are line name + camera key number, ~ while it flies there)'})) : s === 'hall' ? all.map((k) => ({key: k, kind: 'OCCL', why: 'the empty stand is only drawn when nobody is there, and then it is the subject'})) : []; });
