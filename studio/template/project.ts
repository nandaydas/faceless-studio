// The choices made in the app (project.json is copied here before every render).
import data from './project.json';
export type Part = {shape: 'box' | 'ball' | 'cylinder' | 'cone' | 'dome' | 'vase' | 'ring' | 'dragon' | 'frog' | 'rock' | 'flame'; x: number; y: number; z: number; w: number; h: number; d: number; rx: number; ry: number; rz: number; col: string; look: 'matt' | 'shiny' | 'metal' | 'engraved' | 'wood' | 'stone' | 'cloth' | 'glow' | 'glass'; copies: number; /** the same part again, nx times to the right every dx metres and ny times up every dy */ grid?: {nx: number; ny: number; dx: number; dy: number}};
/** a place designed for this video: line.scene p1 = places[0], p2 = places[1]... */
export type Place = {name: string; kind: 'indoors' | 'outdoors'; size?: 'room' | 'great'; wall: string; wallCol: string; floor: string; floorCol: string; trim: string; back: string; land: string; way: 'none' | 'railway' | 'road' | 'path' | 'river'; sky: 'day' | 'overcast' | 'sunset' | 'night'; far: string; lamp: string; old: boolean; items: {what: string; spot: string}[]; object: {name: string; height: number; focus: number; loose: number; stand: boolean; parts: Part[]} | null};
export type Scene = 'beach' | 'sea' | 'hall' | 'workshop' | 'space' | 'crash' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6' | 'p7' | 'p8';
export type Cam = 'wide' | 'medium' | 'close' | 'object' | 'detail' | 'sign' | 'sky' | 'way';
/** what one part of the main object does in a line: it slides (metres), turns (degrees) round `hinge`, grows or shrinks, and glows with heat; it stays that way until a later line moves it again */
export type Shift = {part: number; x: number; y: number; z: number; rx: number; ry: number; rz: number; size: number; heat: number; hinge: 'middle' | 'top' | 'bottom' | 'left' | 'right'; loop?: 'none' | 'swing' | 'turn' | 'pump'};
export type Line = {text: string; scene: Scene; cam: Cam; then: Cam | 'none'; light: 'place' | 'morning' | 'sunset' | 'night' | 'storm' | 'eerie'; zoom: number; who: {c: number; act: string; expr: string}[]; move: 'none' | 'drop' | 'shake' | 'spin' | 'rise'; shifts: Shift[]; train: 'none' | 'pass' | 'stop'; event?: 'none' | 'fire' | 'flood' | 'buckle' | 'calm'; fx: string[]; sign: {kind: string; a: string; b: string}; card: {type: 'none' | 'image'; img?: string}; sfx: string; cover?: boolean /** the thumbnail: no captions below, so people stand lower and larger */};
export type Char = {name: string; hair: string; fit: string; hat: string; hatCol: string; size: string; pattern: string; wear: string[]; specs: string; beard: string; stache: string; hairCol: string; main: string; second: string; accent: string; pants: string};
export const P = data as unknown as {id: string; title: string; lines: Line[]; cast: Char[]; places: Place[]; signs: {works: [string, string]; pod: [string, string]}};
export const WHERE = {beach: 'beach', sea: 'sea', hall: 'vault', workshop: 'hang', space: 'space', crash: 'crash', p1: 'own', p2: 'own', p3: 'own', p4: 'own', p5: 'own', p6: 'own', p7: 'own', p8: 'own'} as const;
export const placeNo = (s: Scene) => (s[0] === 'p' ? Number(s[1]) - 1 : -1);
export const ownAt = (i: number): [number, number, number] => [130 + 44 * i, 0, 0];
/** where the main object of a place stands, how wide it may be, and the height of the stand under it */
export const OBJ = {z: -1.75, w: 2.1};
/** a main object taller than this stands in the place at its real size, behind the people, and the camera steps back for it */
export const BIG = 2.8;
/** a great hall is this many times as wide, high and deep as a room */
export const roomK = (p?: Place) => (p?.size === 'great' && !(p.kind === 'outdoors' && p.land !== 'none') ? 2.3 : 1);
export const objTop = (h: number) => (h > 1.4 ? 0 : Math.min(0.85, 1.75 - h));
/** real land runs along lines that lean by LEAN, so the railway, road or river WAY metres to the right of the people meets the middle of the picture far away */
export const LEAN = 0.13, WAY = 5.2;
export const landOf = (l: Line) => { const p = P.places[placeNo(l.scene)]; return p?.kind === 'outdoors' && p.land !== 'none' ? p : undefined; };
/** where a sign stands in a designed place */
export const SIGN: [number, number, number] = [-1.95, 0, -0.7];
/** the sign that stands in the place of line i: its own, else the last one put there, else the next one (same rule as project.mjs) */
export const signOf = (i: number) => { const has = (l: Line) => l.scene === P.lines[i].scene && l.sign.kind !== 'none'; return ([...P.lines.slice(0, i + 1)].reverse().find(has) ?? P.lines.slice(i).find(has))?.sign; };
export const showsSign = (i: number, cam: Cam) => cam === 'sign' && !!P.places[placeNo(P.lines[i].scene)] && !!signOf(i);
/** a close look at the main object: only places designed for the video have one */
export const showsObject = (l: Line, cam: Cam) => (cam === 'object' || cam === 'detail') && !!P.places[placeNo(l.scene)]?.object;
export const key = (i: number) => 's' + (i + 1);
export const lineOf = (n: string) => P.lines[Number(n.slice(1)) - 1];
/** lines that follow each other in one place are one unbroken camera flight, a..b. The people of the whole flight are there from its first frame (same rule as project.mjs) */
export type Run = {a: number; b: number; who: number[]};
export const RUNS: Run[] = []; export const runOf = (i: number) => RUNS.find((r) => i >= r.a && i <= r.b)!;
P.lines.forEach((l, i) => {
  const r = RUNS[RUNS.length - 1], prev = P.lines[i - 1], who = [...new Set([...(r?.who ?? []), ...l.who.map((q) => q.c)])], room = l.scene[0] === 'p' ? 5 : 2;
  if (r && prev.scene === l.scene && !prev.cover && !l.cover && who.length <= room) { r.b = i; r.who = who; } else RUNS.push({a: i, b: i, who: [...new Set(l.who.map((q) => q.c))].slice(0, room)});
});
