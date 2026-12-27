// The choices made in the app (project.json is copied here before every render).
import data from './project.json';
export type Part = {shape: 'box' | 'ball' | 'cylinder' | 'cone' | 'dome' | 'vase' | 'ring' | 'dragon' | 'frog' | 'rock' | 'flame'; x: number; y: number; z: number; w: number; h: number; d: number; rx: number; ry: number; rz: number; col: string; look: 'matt' | 'shiny' | 'metal' | 'engraved' | 'wood' | 'stone' | 'cloth' | 'glow' | 'glass'; copies: number};
/** a place designed for this video: line.scene p1 = places[0], p2 = places[1]... */
export type Place = {name: string; kind: 'indoors' | 'outdoors'; wall: string; wallCol: string; floor: string; floorCol: string; trim: string; back: string; sky: 'day' | 'overcast' | 'sunset' | 'night'; far: string; lamp: string; items: {what: string; spot: string}[]; object: {name: string; height: number; focus: number; stand: boolean; parts: Part[]} | null};
export type Scene = 'beach' | 'sea' | 'hall' | 'workshop' | 'space' | 'crash' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6' | 'p7' | 'p8';
export type Cam = 'wide' | 'medium' | 'close' | 'object' | 'detail';
export type Line = {text: string; scene: Scene; cam: Cam; then: Cam | 'none'; light: 'place' | 'morning' | 'sunset' | 'night' | 'storm' | 'eerie'; zoom: number; who: {c: number; act: string; expr: string}[]; card: {type: 'none' | 'headline' | 'rows' | 'stamp' | 'image'; a?: string; b?: string; rows?: [string, string][]; img?: string}; sfx: string};
export type Char = {name: string; hair: string; fit: string; hat: string; specs: string; beard: string; stache: string; hairCol: string; main: string; second: string; accent: string; pants: string};
export const P = data as unknown as {id: string; title: string; tag: string; lines: Line[]; cast: Char[]; places: Place[]; signs: {works: [string, string]; pod: [string, string]}};
export const WHERE = {beach: 'beach', sea: 'sea', hall: 'vault', workshop: 'hang', space: 'space', crash: 'crash', p1: 'own', p2: 'own', p3: 'own', p4: 'own', p5: 'own', p6: 'own', p7: 'own', p8: 'own'} as const;
export const placeNo = (s: Scene) => (s[0] === 'p' ? Number(s[1]) - 1 : -1);
export const ownAt = (i: number): [number, number, number] => [130 + 44 * i, 0, 0];
/** where the main object of a place stands, how wide it may be, and the height of the stand under it */
export const OBJ = {z: -1.75, w: 2.1};
export const objTop = (h: number) => (h > 1.4 ? 0 : Math.min(0.85, 1.75 - h));
/** a close look at the main object: only places designed for the video have one */
export const showsObject = (l: Line, cam: Cam) => (cam === 'object' || cam === 'detail') && !!P.places[placeNo(l.scene)]?.object;
export const key = (i: number) => 's' + (i + 1);
export const lineOf = (n: string) => P.lines[Number(n.slice(1)) - 1];
