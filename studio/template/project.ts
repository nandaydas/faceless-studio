// The choices made in the app (project.json is copied here before every render).
import data from './project.json';
export type Scene = 'beach' | 'sea' | 'hall' | 'workshop' | 'space' | 'crash';
export type Line = {text: string; scene: Scene; cam: 'wide' | 'medium' | 'close'; light: 'place' | 'morning' | 'sunset' | 'night' | 'storm' | 'eerie'; zoom: number; who: {c: number; act: string; expr: string}[]; card: {type: 'none' | 'headline' | 'rows' | 'stamp' | 'image'; a?: string; b?: string; rows?: [string, string][]; img?: string}; sfx: string};
export type Char = {name: string; hair: string; fit: string; hat: string; specs: string; beard: string; stache: string; hairCol: string; main: string; second: string; accent: string; pants: string};
export const P = data as unknown as {id: string; title: string; tag: string; lines: Line[]; cast: Char[]; signs: {works: [string, string]; pod: [string, string]}};
export const WHERE = {beach: 'beach', sea: 'sea', hall: 'vault', workshop: 'hang', space: 'space', crash: 'crash'} as const;
export const key = (i: number) => 's' + (i + 1);
export const lineOf = (n: string) => P.lines[Number(n.slice(1)) - 1];
