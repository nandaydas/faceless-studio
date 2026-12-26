// Set entrypoint and the text cards chosen in the app.
import React, {useMemo} from 'react';
import {Img, staticFile} from 'remotion';
import {X} from '../../hotel-tv/src/engine/look/look';
import {cl, pop, ease, SHOT_REAL as R, shotEndReal, TOTAL} from './clock14';
import type {Stage} from './stage';
import {useSets, World} from './sets';
import {P, key} from './project';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: P.id + '/voice.wav', bed: P.id + '/bed.wav'};
export const useSetData = () => { const w = useSets(); return useMemo(() => ({w}), [w]); };
export const SetBefore: React.FC<any> = ({d, st, f}: {d: ReturnType<typeof useSetData>; st: Stage; f: number}) => <World d={d.w} st={st} f={f} />;
export const SetAfter: React.FC<any> = () => null;
const FONT = '"Archivo Black", Impact, sans-serif', Y = '#ffd23a', ROW = ['rgba(26,30,84,.94)', 'rgba(14,92,98,.94)', 'rgba(168,40,48,.94)'];
export const Hud: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  if (X('nocap')) return null;
  const t = f / 30, k = width / 1080, px = (n: number) => n * k, dark = cl((f - (TOTAL - 14)) / 10);
  const i = Math.max(0, P.lines.reduce((a, _, n) => (R[key(n)] <= t + 1e-6 ? n : a), 0)), c = P.lines[i].card, a = R[key(i)], b = shotEndReal(key(i)), out = i === P.lines.length - 1 ? 1 : cl((b - t) / 0.12), first = i === 0;
  const size = (s: string, max: number, wide = 960) => px(Math.min(max, wide / Math.max(1, s.length) / 0.74));   // Archivo Black capitals are ~0.74 em wide
  const ink: React.CSSProperties = {fontFamily: FONT, color: '#fff', WebkitTextStroke: `${px(12)}px #000`, paintOrder: 'stroke fill', textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.15};
  let card: React.ReactNode = null; const A = (c.a ?? '').toUpperCase(), B = (c.b ?? '').toUpperCase(), g = first ? 1 : pop((t - a) / 0.25);
  if (c.type === 'headline') card = <div style={{...ink, position: 'absolute', left: 0, right: 0, top: height * 0.1, opacity: out, transform: `scale(${g})`}}><div style={{fontSize: size(A, 92)}}>{A}</div><div style={{fontSize: size(B, 104), color: Y}}>{B}</div></div>;
  if (c.type === 'stamp') card = <div style={{position: 'absolute', left: 0, right: 0, top: height * 0.13, textAlign: 'center', opacity: out}}><span style={{display: 'inline-block', transform: `rotate(-6deg) scale(${1 + 1.1 * (1 - cl((t - a) / 0.14))})`, fontFamily: FONT, fontSize: size(A, 88, 820), color: '#fff', background: '#c8323c', border: `${px(7)}px solid #fff`, borderRadius: px(14), padding: `${px(10)}px ${px(28)}px`, whiteSpace: 'nowrap'}}>{A}</span></div>;
  if (c.type === 'rows') { const rows = (c.rows ?? []).filter((r) => r[0] || r[1]).slice(0, 3); card = rows.map(([s, big], n) => { const at = a + (b - a) * 0.8 * n / rows.length, u = cl((t - at) / 0.25), S = big.toUpperCase(); return t < at ? null : <div key={n} style={{position: 'absolute', left: px(70), right: px(70), top: height * (0.09 + n * 0.115), background: ROW[n], border: `${px(7)}px solid #fff`, borderRadius: px(26), padding: `${px(18)}px ${px(30)}px`, opacity: Math.min(out, cl(u * 3)), transform: `translateX(${(1 - ease(u)) * px(-300)}px)`, fontFamily: FONT, color: '#fff', boxShadow: `0 ${px(10)}px 0 rgba(0,0,0,.4)`}}><div style={{fontSize: px(38), color: Y}}>{s.toUpperCase()}</div><div style={{fontSize: size(S, 66, 850), lineHeight: 1.15, whiteSpace: 'nowrap'}}>{S}</div></div>; }); }
  if (c.type === 'image' && c.img) card = <div style={{position: 'absolute', left: 0, right: 0, top: height * 0.07, textAlign: 'center', opacity: out, transform: `scale(${g * (1 + 0.05 * (t - a) / (b - a))})`}}><Img src={staticFile(P.id + '/' + c.img)} style={{maxWidth: px(860), maxHeight: height * 0.27, border: `${px(8)}px solid #fff`, borderRadius: px(24), boxShadow: `0 ${px(12)}px ${px(30)}px rgba(0,0,0,.5)`}} /></div>;
  return <>{P.tag && t < 1.9 && <div style={{position: 'absolute', left: px(48), top: height * 0.045, fontFamily: FONT, fontSize: px(38), color: '#fff', background: '#c8202c', padding: `${px(8)}px ${px(20)}px`, borderRadius: px(10)}}>{P.tag.toUpperCase()}</div>}{card}{dark > 0 && <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${dark})`}} />}</>;
};
