// Set entrypoint, and the user's own picture when a line has one.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useFrame} from '@react-three/fiber';
import {Img, staticFile} from 'remotion';
import {X} from '../../engine/src/engine/look/look';
import {cl, pop, SHOT_REAL as R, shotEndReal, shotAt, TOTAL} from './clock14';
import type {Stage} from './stage';
import {useSets, World} from './sets';
import {P, key, lineOf, placeNo, ownAt, type Scene} from './project';
import {Alive} from './alive';
import {BEACH, SEA, VAULT, HANG} from './places';
const originOf = (s: Scene): [number, number, number] => (placeNo(s) >= 0 ? ownAt(placeNo(s)) : [{beach: BEACH[0], sea: SEA[0], hall: VAULT[0], workshop: HANG[0]}[s as string] ?? 0, 0, 0]);
export const AUDIO: {voice: string | null; bed: string | null} = {voice: P.id + '/voice.wav', bed: P.id + '/bed.wav'};
export const useSetData = () => { const w = useSets(); return useMemo(() => ({w}), [w]); };
/** the engine's sun is off in these videos (look.ts): without this it still draws the whole place into a 128 MB shadow map every frame */
const NoDarkShadow: React.FC = () => { useFrame(({scene}) => { for (const o of scene.children) { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && l.shadow.mapSize.x > 1024) l.castShadow = l.intensity !== 0; } }); return null; };
export const SetBefore: React.FC<any> = ({d, st, f}: {d: ReturnType<typeof useSetData>; st: Stage; f: number}) => <><NoDarkShadow /><World d={d.w} st={st} f={f} />{st.where !== 'space' && <Alive p={originOf(lineOf(shotAt(f).name).scene)} f={f} />}</>;
export const SetAfter: React.FC<any> = () => null;
/** the picture carries the story: no titles, labels or fact boxes; only a picture the user added is laid over it */
export const Hud: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  if (X('nocap')) return null;
  const t = f / 30, k = width / 1080, px = (n: number) => n * k, dark = cl((f - (TOTAL - 14)) / 10);
  const i = Math.max(0, P.lines.reduce((a, _, n) => (R[key(n)] <= t + 1e-6 ? n : a), 0)), c = P.lines[i].card, a = R[key(i)], b = shotEndReal(key(i)), out = i === P.lines.length - 1 ? 1 : cl((b - t) / 0.12), g = i ? pop((t - a) / 0.25) : 1;
  let card: React.ReactNode = null;
  if (c.type === 'image' && c.img) card = <div style={{position: 'absolute', left: 0, right: 0, top: height * 0.07, textAlign: 'center', opacity: out, transform: `scale(${g * (1 + 0.05 * (t - a) / (b - a))})`}}><Img src={staticFile(P.id + '/' + c.img)} style={{maxWidth: px(860), maxHeight: height * 0.27, border: `${px(8)}px solid #fff`, borderRadius: px(24), boxShadow: `0 ${px(12)}px ${px(30)}px rgba(0,0,0,.5)`}} /></div>;
  return <>{card}{dark > 0 && <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${dark})`}} />}</>;
};
