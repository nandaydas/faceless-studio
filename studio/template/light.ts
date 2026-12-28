// Light moods: one choice per line in the app changes the lamps, the sky, the people and the colour grade of any place.
import * as THREE from 'three';
import {P, lineOf, placeNo, runOf, landOf, type Line} from './project';
import {shotAt, ease} from './clock14';
type C3 = [number, number, number];
/** key = main lamp [strength, colour, how much of it], pt = small lamps, env = reflections, fill = soft light, sky = backdrop tint (skyK brightens it), glow = haze and flares; face / side / back = the people */
type Mood = {key: [number, string, number]; pt: number; env: number; fill: number; skyFill?: string; sky: string; skyK?: number; glow: number; face: C3; side: C3; back: C3; sat: number; tint: [number, number]};
const PLACE: Mood = {key: [1, '#ffffff', 0], pt: 1, env: 1, fill: 1, sky: '#ffffff', glow: 1, face: [1, 1, 1], side: [1, 1, 1], back: [1, 1, 1], sat: 1, tint: [0, 0]};
const MOODS: Record<Line['light'], Mood> = {
  place: PLACE,
  morning: {key: [1.12, '#ffe9c4', 0.7], pt: 0.8, env: 1.1, fill: 1.25, skyFill: '#d8d0f0', sky: '#fff0dc', glow: 1, face: [1.08, 1.04, 0.98], side: [1.15, 1.05, 0.88], back: [1.1, 1, 0.8], sat: 1.02, tint: [0.006, -0.012]},
  sunset: {key: [0.95, '#ff8a48', 0.85], pt: 0.9, env: 0.9, fill: 0.85, skyFill: '#c080c0', sky: '#ffa27a', skyK: 1.7, glow: 1.1, face: [0.96, 0.8, 0.84], side: [1.35, 0.82, 0.52], back: [1.5, 0.85, 0.5], sat: 1.1, tint: [0.014, -0.024]},
  night: {key: [0.42, '#7c9cff', 0.9], pt: 0.85, env: 0.45, fill: 0.6, skyFill: '#4058b8', sky: '#2c3c80', glow: 0.35, face: [0.56, 0.64, 0.96], side: [0.5, 0.66, 1.15], back: [0.5, 0.8, 1.5], sat: 0.95, tint: [-0.012, 0.026]},
  storm: {key: [0.8, '#b4c4d8', 0.85], pt: 0.7, env: 0.55, fill: 1.2, skyFill: '#8898b0', sky: '#98a2b4', glow: 0.25, face: [0.88, 0.93, 1.02], side: [0.72, 0.84, 1], back: [0.6, 0.75, 1], sat: 0.62, tint: [-0.006, 0.01]},
  eerie: {key: [0.72, '#8cffa8', 0.75], pt: 0.8, env: 0.6, fill: 0.7, skyFill: '#408868', sky: '#70b090', glow: 0.5, face: [0.66, 0.88, 0.74], side: [0.6, 1.1, 0.72], back: [0.4, 1.5, 0.8], sat: 0.85, tint: [-0.02, -0.012]},
};
const mix = (a: any, b: any, u: number): any => typeof a === 'number' && typeof b === 'number' ? a + (b - a) * u : typeof a === 'string' && typeof b === 'string' ? '#' + new THREE.Color(a).lerp(new THREE.Color(b), u).getHexString() : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], u)) : u < 0.5 ? a : b;
/** the light changes softly while the camera flies on in one place */
export const lightAt = (f: number): Mood => {
  const s = shotAt(f), l = lineOf(s.name), i = P.lines.indexOf(l), u = s.lf / 30, b = moodOf(l), p = P.lines[i - 1]; if (u >= 1 || i === runOf(i).a || p.light === l.light) return b;
  const a = {skyK: 1, ...moodOf(p)}, c: Mood = {skyK: 1, ...b}; return Object.fromEntries(Object.keys(c).map((k) => [k, mix((a as any)[k] ?? (c as any)[k], (c as any)[k], ease(u))])) as Mood;
};
/** a value of the line, changing softly in the same way as the light */
export const blendAt = <T extends object>(f: number, of: (l: Line) => T): T => { const s = shotAt(f), l = lineOf(s.name), i = P.lines.indexOf(l), u = s.lf / 30, p = P.lines[i - 1]; return u >= 1 || i === runOf(i).a || p.light === l.light ? of(l) : mixAll(of(p), of(l), ease(u)); };
const mixAll = <T extends object>(a: T, b: T, u: number) => Object.fromEntries(Object.keys(b).map((k) => [k, mix((a as any)[k], (b as any)[k], u)])) as T;
const moodOf = (l: Line): Mood => {
  const m = MOODS[l.light] ?? PLACE; if (P.places[placeNo(l.scene)]?.sky !== l.light) return m;
  return {...m, key: [(1 + m.key[0]) / 2, m.key[1], m.key[2] * 0.6], sky: '#ffffff', skyK: 1, face: m.face.map((v) => (1 + v) / 2) as C3};   // the sky is painted for this hour already
};
/** the mood of the frame being drawn; look.ts sets it before the set renders */
export let now: Mood = PLACE;
/** the camera of the frame being drawn: where it is, what it looks at and how far that is */
export type Eye = {p: C3; aim: C3; focus: number};
export let eye: Eye = {p: [0, 1, 5], aim: [0, 1, 0], focus: 5};
/** true while the place has real land: land.tsx brings its own sun, sky and haze */
export let onLand = false;
type Cam = {p: THREE.Vector3; anchor: THREE.Vector3; focus: number};
export const setLight = (f: number, c: Cam) => { eye = {p: c.p.toArray(), aim: c.anchor.toArray(), focus: c.focus}; onLand = !!landOf(lineOf(shotAt(f).name)); return (now = lightAt(f)); };
export const lampCol = (c: string) => new THREE.Color(c).lerp(new THREE.Color(now.key[1]), now.key[2]);
