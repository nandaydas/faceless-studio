// Cut-out character RIG + frame-driven animation library (deterministic: everything is a pure function of the frame).
// Hierarchy:  root(yaw to camera, flip, squash) > hips(ground-solved) > legs(thigh>shin>foot)
//                                               > torso(lean/tilt) > body, arms(upper>fore>hand>prop), neck>head>face/hat
// Limbs use an ink layer + fill layer per segment (all inks below all fills) so joints read as one continuous stroke.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {markTex, limbSpec, CART_K, SK, LOOKS, FACE, Who, View, Expr, Vis, HandK, EXPR, PartTex, InkFill, limbTex, sleeveTex, skirtTex, handTex, footTex, bodyTex, headTex, hatTex, eyesTex, browsTex, mouthTex, accTex, basketTex, sweatTex, toolTex, type Tool, isRC, maskEyesTex, capeTex} from './charparts';

type V3 = [number, number, number];
export type ActName = 'idle' | 'walk' | 'talk' | 'push' | 'point' | 'cross' | 'flex' | 'shrug' | 'slump' | 'bounce' | 'cheer' | 'tired' | 'tiredWalk'
  | 'wink' | 'lookSide' | 'think' | 'present' | 'proud' | 'eureka' | 'pull' | 'wave' | 'type' | 'phone' | 'dig' | 'hammer' | 'carry' | 'sip' | 'panic' | 'wipe' | 'fan' | 'film' | 'conduct' | 'summon' | 'raise' | 'tap' | 'salute' | 'fall' | 'lie' | 'call' | 'saw' | 'sweep' | 'haul';
export type PersonP = {
  who: Who; p: V3; act?: ActName; expr?: Expr;
  from?: {act: ActName; expr?: Expr}; k?: number;     // cross-fade from a previous action (k: 0 = from, 1 = act)
  lf?: number;                                         // frames since `act` started (pop-in gestures)
  talk?: boolean; view?: View | 'auto'; dir?: 1 | -1; look?: number; turn?: number; pace?: number; seed?: number;
  /** a thing in the hand (box and notebook: in front of the belly) */
  tool?: Tool;
  basket?: boolean; sweat?: boolean; pointUp?: boolean;
  /** seated on a chair (front: thighs foreshortened; side: thighs forward), hip at ~0.5 m */
  sit?: boolean;
  /** toppled over onto the floor: 0 = standing, 1 = lying with the head to the right, -1 = to the left */
  down?: number;
  /** background extra (culled far from camera) / sitting inside a car (checker: exempt from person-car overlap) */
  bg?: boolean; inCar?: boolean;
  /** cart held with both hands: world cart centre p, yaw ry (handle at local x=-0.3), scale sc, id = index in carts[], k = grip weight 0..1 */
  hold?: {p: V3; ry: number; sc?: number; id?: number; k?: number};
  /** FACES: gaze target - a world point (scene partner's position / prop) or 'cam' (addressing the viewer). Drives pupils, a 3/4 face
   *  turn (features slide 10-20 % HW toward it) and a head roll. Explicit `look` / `turn` still win. */
  gaze?: V3 | 'cam';
  /** fixed mouth shape (a held sung note) instead of the talking visemes */
  vis?: Vis;
};
/** pick the action for a local frame from a list of [startFrame, act, expr]; cross-fades over `fade` frames */
export function seq(lf: number, list: [number, ActName, Expr?][], fade = 6): Pick<PersonP, 'act' | 'expr' | 'from' | 'k' | 'lf'> {
  let i = 0; while (i + 1 < list.length && list[i + 1][0] <= lf) i++;
  const [a, act, expr] = list[i], prev = i > 0 ? list[i - 1] : null;
  return {act, expr, lf: lf - a, from: prev ? {act: prev[1], expr: prev[2]} : undefined, k: prev ? cl((lf - a) / fade) : 1};
}

// ---------- math ----------
const TAU = Math.PI * 2;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const backOut = (t: number) => { t = cl(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const pos = (x: number) => Math.max(0, x);
/** 2-bone IK in the limb's "+x side" frame. Returns [upper rotation, elbow rotation]; bend +1 = elbow on the CCW side */
function ik(tx: number, ty: number, sx: number, sy: number, L1: number, L2: number, bend: 1 | -1): [number, number] {
  const dx = tx - sx, dy = ty - sy, d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const base = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B)];
}

// ---------- pose ----------
type Arm = [number, number, number];          // shoulder, elbow, wrist. front/back: + = outward/upward (mirrored per side); side: + = forward
type Leg = [number, number, number, number];  // hip, knee, ankle, lift (front-view foreshortening 0..1)
export type Pose = {
  x: number; y: number; sq: number; lean: number; tilt: number; tsy: number; sh: number;
  hd: number; hy: number; turn: number; look: number; lookY: number; brow: number; hat: number;
  aL: Arm; aR: Arm; lL: Leg; lR: Leg; stL: number; stR: number; hL: HandK; hR: HandK;
  expr: Expr; vis: Vis; blink: boolean; sweat: number; swing: number;
  /** expression change in steps (brows, then mouth, then eyes inside a blink); unset = all parts from expr */
  exB?: Expr; exM?: Expr; exE?: Expr;
  /** RC face life: head stretch (> 1 = taller and thinner), brow tilt, mouth tilt */
  hsq?: number; bt?: number; mt?: number;
};
const NUM: (keyof Pose)[] = ['x', 'y', 'sq', 'lean', 'tilt', 'tsy', 'sh', 'hd', 'hy', 'turn', 'look', 'lookY', 'brow', 'hat', 'stL', 'stR', 'sweat', 'swing'];
const base = (): Pose => ({x: 0, y: 0, sq: 1, lean: 0, tilt: 0, tsy: 1, sh: 0, hd: 0, hy: 0, turn: 0, look: 0, lookY: 0, brow: 0, hat: 0,
  aL: [0.08, 0.06, 0], aR: [0.08, 0.06, 0], lL: [0.03, 0, 0, 0], lR: [0.03, 0, 0, 0], stL: 1, stR: 1, hL: 'fist', hR: 'fist', expr: 'neutral', vis: 'M', blink: false, sweat: 0, swing: 0});
function blend(a: Pose, b: Pose, k: number): Pose {
  const o = {...(k < 0.5 ? a : b)} as Pose;
  for (const n of NUM) (o as any)[n] = lerp(a[n] as number, b[n] as number, k);
  const la = <T extends number[]>(x: T, y: T) => x.map((v, i) => lerp(v, y[i], k)) as T;
  o.aL = la(a.aL, b.aL); o.aR = la(a.aR, b.aR); o.lL = la(a.lL, b.lL); o.lR = la(a.lR, b.lR);
  return o;
}

type Ctx = {f: number; t: number; lf: number; s: number; view: View; pace: number; dir: number; pointUp: boolean; scale: number;
  /** KNEES (2026-12-03): gait from real travel. ph = step phase from the distance walked (feet stay planted), amp = stride scale, still = not moving (no walking on the spot) */
  ph?: number; amp: number; still: boolean};
const blinkAt = (f: number, s: number) => {
  const per = 78 + Math.floor(hash(s * 3.1) * 64), ph = (f + Math.floor(hash(s + 9) * per)) % per, cyc = Math.floor((f + Math.floor(hash(s + 9) * per)) / per);
  return ph < 3 || (hash(cyc * 1.7 + s) > 0.65 && ph >= 6 && ph < 8);
};
// hands-to-target helpers (front view, torso frame relative to hips)
const armIK = (tx: number, ty: number, bend: 1 | -1, side: View = 'front'): Arm => {
  const sx = side === 'side' ? 0.02 : SK.SX; const [a, b] = ik(tx, ty, sx, SK.SY, SK.UA, SK.FA, bend); return [a, b, 0];
};
const HIP_HAND: Arm = armIK(0.2, 0.03, 1);
const REST: Arm = [0.1, 0.12, 0];   // HANDS: the free arm hangs loose (RC: one hand talks, the other rests - no hands-on-hips while talking)

function legSide(ph: number, amp: number, knee = 1.35): Leg {
  const th = amp * Math.sin(ph), sw = pos(Math.cos(ph)), st = pos(-Math.cos(ph));   // swing half / stance half
  return [th, -(0.1 + knee * sw * sw + 0.16 * st * pos(Math.sin(ph) + 0.2)), -0.45 * pos(-Math.sin(ph)) * pos(Math.cos(ph) + 0.2) + 0.12 * st * pos(Math.sin(ph)), 0];
}
const legFront = (ph: number, lift = 0.3): Leg => { const u = Math.pow(pos(Math.cos(ph)), 2), d = pos(-Math.cos(ph)) * pos(Math.sin(ph));   // u = lift, d = weight landing
  return [0.08 + 0.3 * u + 0.05 * d, -(0.16 + 0.72 * u + 0.12 * d), 0.25 * u, lift * 0.5 * u]; };

function idle(c: Ctx): Pose {
  const p = base(), t = c.t, s = c.s;
  const br = Math.sin((TAU * t) / 3.3 + s), ws = Math.sin((TAU * t) / 6.4 + s * 2.3);
  p.tsy = 1 + 0.014 * br; p.sh = 0.005 * br; p.hy = 0.004 * br;
  p.x = 0.018 * ws; p.tilt = -0.032 * ws; p.hd = 0.03 * Math.sin((TAU * t) / 4.7 + s * 1.7) + 0.02 * ws;
  const la = Math.sin((TAU * t) / 3.3 + s - 0.7);           // arms follow the breath with a lag
  p.aL = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0]; p.aR = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0];
  p.lL = [0.09 + 0.06 * pos(ws), -(0.17 + 0.22 * pos(ws)), 0.04, 0.05 * pos(ws)]; p.lR = [0.09 + 0.06 * pos(-ws), -(0.17 + 0.22 * pos(-ws)), 0.04, 0.05 * pos(-ws)];
  if (c.view === 'side') { p.lL = [0.07, -0.12, 0.04, 0]; p.lR = [-0.04 + 0.02 * ws, -(0.1 + 0.06 * pos(ws)), 0.03, 0]; p.aL = [-0.08, 0.15, 0]; p.aR = [0.06 + 0.02 * la, 0.18, 0]; }
  const g = Math.floor((c.f + s * 40) / 70); p.look = (hash(g + s) - 0.5) * 0.8 * (hash(g * 3 + s) > 0.5 ? 1 : 0);   // occasional glances
  p.blink = blinkAt(c.f, s);
  return p;
}
function walk(c: Ctx, amp = 1, pace = c.pace): Pose {
  const p = idle(c), ph = c.ph !== undefined ? c.ph + c.s * 2 : TAU * pace * c.t + c.s * 2;
  if (c.still) return p;   // not travelling: stand (no treadmill)
  amp *= c.amp;
  p.look = 0;
  if (c.view === 'side') {
    p.lR = legSide(ph, 0.44 * amp); p.lL = legSide(ph + Math.PI, 0.44 * amp);
    p.aR = [-0.55 * amp * Math.sin(ph - 0.3), 0.18 + 0.45 * pos(-Math.sin(ph - 0.7)), 0];
    p.aL = [0.55 * amp * Math.sin(ph - 0.3), 0.18 + 0.45 * pos(Math.sin(ph - 0.7)), 0];
    p.lean = 0.06 * amp; p.hd = -0.035 * Math.sin(2 * ph - 0.9);
  } else {
    p.lR = legFront(ph, 0.3 * amp); p.lL = legFront(ph + Math.PI, 0.3 * amp);
    p.x = 0.018 * Math.sin(ph); p.tilt = -0.035 * Math.sin(ph);
    p.aR = [0.12 + 0.07 * Math.sin(ph - 0.3), 0.22 + 0.18 * Math.sin(ph + 0.2), 0]; p.aL = [0.12 - 0.07 * Math.sin(ph - 0.3), 0.22 - 0.18 * Math.sin(ph + 0.2), 0];
    p.hd = 0.045 * Math.sin(ph - 0.6);
  }
  p.y = 0.016 * amp * pos(Math.cos(2 * ph)) - 0.008 * amp * pos(-Math.cos(2 * ph));   // up at the passing position, a knee dip at each contact
  p.hat = 0.012 * Math.sin(2 * ph - 1.5);             // hat lags the head bob (follow-through)
  p.hy = -0.006 * Math.cos(2 * ph - 0.8);
  p.tsy = 1 + 0.018 * Math.cos(2 * ph + 0.4);
  return p;
}
const ACTS: Record<ActName, (c: Ctx) => Pose> = {
  idle,
  walk: (c) => walk(c),
  pull: (c) => { const p = walk(c); if (c.view !== 'side') { p.aR = [0.42, -0.08, 0]; p.hR = 'fist'; } else p.aL = [-0.7, 0.1, 0]; return p; },
  talk: (c) => {
    const p = idle(c), B = 16, q = c.f + c.s * 7, bi = Math.floor(q / B), bt = (q % B) / B;
    const G: [number, number][] = [[0.3, 1.1], [0.5, 1.45], [0.22, 0.75], [0.4, 0.95], [0.6, 1.6], [0.35, 1.3]];
    const g0 = G[Math.floor(hash(bi - 1 + c.s) * G.length)], g1 = G[Math.floor(hash(bi + c.s) * G.length)], e = backOut(bt * 2.4);
    p.aR = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e), 0.25]; p.hR = 'open';
    const h2 = sm((0.45 - Math.sin(q * 0.035)) / 0.3); p.aL = blendArm(REST, [0.22, 0.6, 0.15], h2); p.hL = h2 > 0.5 ? 'open' : 'fist';   // v12: the free hand eases in/out slowly (was a hard on/off switch)
    p.lean = 0; p.tilt += 0.02 * Math.sin(q * 0.09) - 0.03 * (p.aR[0] - 0.4); p.hd += 0.04 * (p.aR[0] - 0.4);
    return p;
  },
  push: (c) => {
    const p = walk(c, 0.9), hy = (1.05 / c.scale) - (SK.T + SK.S + SK.FH);   // FACES: handle height relative to the (shorter) hip
    if (c.view === 'side') { p.aR = armIK(0.36, hy, -1, 'side'); p.aL = armIK(0.34, hy + 0.01, -1, 'side'); p.lean = 0.13; }
    else if (c.view === 'front') { p.aR = armIK(0.13, 0.27, 1); p.aL = armIK(0.13, 0.27, 1); p.tilt *= 0.5; }
    else { p.aR = armIK(0.16, 0.3, 1); p.aL = armIK(0.16, 0.3, 1); }
    p.hd *= 0.6; p.hR = p.hL = 'fist'; return p;
  },
  point: (c) => {
    const p = idle(c), e = backOut(c.lf / 9), jab = 0.07 * Math.pow(pos(Math.sin(c.f * 0.26 + c.s)), 6);
    p.aR = c.pointUp ? [2.75 * e + jab, 0.05, 0] : [1.52 * e + jab, 0.04 + 0.1 * (1 - e), 0]; p.hR = 'point';
    p.aL = REST; p.turn = 0.25 * e; p.look = 0.8 * e; p.tilt -= 0.03 * e; p.brow = 0.008;
    return p;
  },
  cross: (c) => {
    const p = idle(c), e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(-0.11, 0.24, 1), e); p.aL = blendArm(p.aL, armIK(-0.08, 0.21, 1), e);
    p.hd = 0.07 + 0.02 * Math.sin(c.t * 2); p.tilt = 0.025;
    p.lR = [0.06, 0, 0, 0.07 * Math.pow(pos(Math.sin(c.f * 0.55)), 2)];   // impatient foot tap
    return p;
  },
  flex: (c) => {
    const p = idle(c), e = backOut(c.lf / 8), pumpL = Math.pow(pos(Math.sin(c.f * 0.2)), 2), pumpR = Math.pow(pos(Math.sin(c.f * 0.2 + Math.PI)), 2);
    p.aL = blendArm(p.aL, [1.4 + 0.08 * pumpL, 1.9 - 0.25 * pumpL, 0], e); p.aR = blendArm(p.aR, [1.4 + 0.08 * pumpR, 1.9 - 0.25 * pumpR, 0], e);
    p.tilt = 0.04 * (pumpL - pumpR); p.tsy = 1.03 + 0.015 * (pumpL + pumpR); p.hd = -0.05 * (pumpL - pumpR);
    p.lL = [0.12, 0, 0, 0]; p.lR = [0.12, 0, 0, 0]; p.y = 0.008 * (pumpL + pumpR);
    return p;
  },
  shrug: (c) => {
    const p = idle(c), u = (c.lf % 40) / 40, k = sm(u / 0.2) * (1 - sm((u - 0.7) / 0.25));
    p.sh = 0.045 * k; p.hy = -0.03 * k; p.hd = 0.13 * k; p.brow = 0.02 * k;
    p.aL = [0.18 + 0.2 * k, 0.3 + 1.15 * k, 0.3]; p.aR = [0.18 + 0.2 * k, 0.3 + 1.15 * k, 0.3]; p.hL = p.hR = 'open';
    return p;
  },
  /** both hands grab the chest, the knees go; `down` then tips the whole body over */
  fall: (c) => {
    const p = idle(c), e = sm(c.lf / 7), w = Math.sin(c.f * 0.9), k = sm((c.lf - 12) / 24);
    p.aL = blendArm(p.aL, armIK(-0.02, 0.2, 1), e); p.aR = blendArm(p.aR, armIK(-0.05, 0.13, 1), e);
    p.lL = [0.12 + 0.3 * k, -(0.2 + 0.75 * k), 0.1, 0.12 * k]; p.lR = [0.12 + 0.3 * k, -(0.2 + 0.75 * k), 0.1, 0.12 * k];
    p.tsy = 0.96; p.hy = -0.03 * e; p.sh = 0.02 * e; p.tilt = 0.03 * w * e; p.hd = 0.12 * e; return p;
  },
  /** limp on the floor: one arm thrown out past the head, the other over the belly */
  lie: (c) => {
    const p = base(), b = Math.sin((TAU * c.t) / 3.6 + c.s); p.tsy = 1 + 0.008 * b;
    p.aL = armIK(-0.02, 0.1, 1); p.aR = [2.55, 0.35, 0.2]; if (c.dir < 0) [p.aL, p.aR] = [p.aR, p.aL];
    p.lL = [0.1, -0.12, 0.5, 0]; p.lR = [0.2, -0.5, 0.5, 0]; p.hL = p.hR = 'open'; p.blink = false; return p;
  },
  slump: (c) => {
    const p = idle(c), sigh = Math.pow(pos(Math.sin((TAU * c.t) / 2.8 + c.s)), 4);
    p.tsy = 0.96 + 0.025 * sigh; p.sh = -0.025 + 0.02 * sigh; p.hy = -0.03; p.lookY = -0.025; p.hd = 0.05;
    p.aL = [0.02, 0.03, 0]; p.aR = [0.02, 0.03, 0]; p.stL = p.stR = 1.05;
    p.lL = [0.04, 0, 0, 0.05]; p.lR = [0.04, 0, 0, 0.05]; p.tilt = 0.02 * Math.sin(c.t);
    return p;
  },
  bounce: (c) => {
    const p = idle(c), P = 17, u = ((c.f + c.s * 5) % P) / P, air = u < 0.72 ? Math.sin((Math.PI * u) / 0.72) : 0, land = u >= 0.72 ? Math.sin((Math.PI * (u - 0.72)) / 0.28) : 0;
    p.y = 0.13 * air; p.sq = 1 + 0.07 * air - 0.12 * land;
    const arm = 2.35 + 0.25 * Math.sin(TAU * u - 0.8);           // arms lag the body (overlap)
    p.aL = [arm, 0.25 + 0.2 * land, 0]; p.aR = [arm, 0.25 + 0.2 * land, 0]; p.hL = p.hR = 'open';
    p.lL = [0.06, 0, 0, 0.18 * air]; p.lR = [0.06, 0, 0, 0.18 * air]; p.hat = 0.025 * land; p.brow = 0.012;
    return p;
  },
  cheer: (c) => {
    const p = idle(c), w = Math.sin(c.f * 0.4 + c.s), e = backOut(c.lf / 8);
    p.aL = blendArm(p.aL, [2.5 + 0.12 * w, 0.3, 0], e); p.aR = blendArm(p.aR, [2.5 - 0.12 * w, 0.3, 0], e); p.hL = p.hR = 'open';
    p.y = 0.02 * pos(Math.sin(c.f * 0.4)); p.hd = 0.05 * w; return p;
  },
  tired: (c) => {
    const p = idle(c), pant = Math.sin((TAU * c.t) / 1.05 + c.s);
    p.tsy = 0.98 + 0.026 * pant; p.sh = 0.012 * pant - 0.02; p.hy = -0.02 + 0.008 * pant;
    p.aR = [0.0, 0.0, 0]; p.stR = 1.16; p.aL = [0.05, 0.04, 0]; p.stL = 1.04;
    p.tilt = -0.1 + 0.01 * Math.sin(c.t * 1.7); p.hd = 0.13; p.lookY = -0.012; p.x = -0.02 + 0.008 * Math.sin((TAU * c.t) / 1.6);
    p.lL = [0.06, 0, 0, 0.06]; p.lR = [0.02, 0, 0, 0.02]; p.sweat = 1; p.swing = 0.04 * Math.sin((TAU * c.t) / 1.6 + 1);
    if (c.view === 'side') { p.lean = 0.12; p.tilt = 0; p.hd = -0.1; p.aR = [-0.04, 0, 0]; p.lL = [0.05, -0.12, 0, 0]; p.lR = [-0.05, -0.12, 0, 0]; }
    return p;
  },
  tiredWalk: (c) => {
    const pace = c.pace * 0.62, p = walk(c, 0.72, pace), ph = TAU * pace * c.t + c.s * 2;
    p.tsy = 0.98 + 0.02 * Math.cos(2 * ph); p.sweat = 1; p.stR = 1.16; p.lookY = -0.015;
    if (c.view === 'side') { p.lean = 0.17; p.hd = -0.12 - 0.03 * Math.sin(2 * ph); p.aR = [-0.12 + 0.05 * Math.sin(ph), 0.02, 0]; p.aL = [0.3 * Math.sin(ph - 0.3), 0.15, 0]; }
    else { p.tilt = -0.09 + 0.03 * Math.sin(ph); p.hd = 0.12; p.aR = [0.0, 0.0, 0]; }
    p.swing = 0.12 * Math.sin(ph - 0.8);                 // basket swings behind the step
    p.y *= 0.4; return p;
  },
  wink: (c) => {
    const p = idle(c), e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [0.8, 1.55, 0], e); p.hR = e > 0.4 ? 'thumb' : 'fist'; p.aL = REST;
    p.hd = 0.11 * sm(c.lf / 6) + 0.02 * Math.sin(c.t * 2); p.turn = 0.12; p.look = 0.25; p.tilt = 0.03;
    p.y = 0.03 * Math.sin(Math.PI * cl(c.lf / 7)) * (c.lf < 7 ? 1 : 0);
    return p;
  },
  lookSide: (c) => { const p = idle(c), d = c.dir; p.turn = 0.4 * d; p.look = 0.9 * d; p.hd = -0.05 * d + 0.02 * Math.sin(c.t * 1.3); return p; },
  think: (c) => {
    const p = idle(c), e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(0.04, SK.NECK + SK.HC - SK.RY * 0.92, 1), e); p.aL = blendArm(p.aL, armIK(-0.13, 0.17, 1), e);
    p.hd = 0.09 + 0.025 * Math.sin(c.f * 0.15); p.look = 0.7; p.lookY = 0.012; p.turn = 0.12;
    return p;
  },
  present: (c) => {
    const p = idle(c), e = backOut(c.lf / 9), w = Math.sin(c.f * 0.18 + c.s);
    p.aR = blendArm(p.aR, [0.72 + 0.1 * w, 0.85 - 0.15 * w, 0.3], e); p.aL = blendArm(p.aL, [0.22, 0.3, 0.1], e); p.hL = p.hR = 'open';   // HANDS: one hand offers, the other hangs
    p.tsy = 1.02; p.hd = 0.06 * w; p.y = 0.04 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0);
    return p;
  },
  proud: (c) => {
    const p = idle(c), b = pos(Math.sin((TAU * c.t) / 1.3 + c.s));
    p.aL = HIP_HAND; p.aR = [0.3, 0.75, 0.15]; p.tsy = 1.03 + 0.01 * b; p.y = 0.012 * b; p.hd = 0.06; p.lL = [0.09, 0, 0, 0]; p.lR = [0.09, 0, 0, 0];
    return p;
  },
  eureka: (c) => {
    const p = idle(c), e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [2.95, 0.05, 0], e); p.hR = 'point'; p.aL = REST;
    p.y = 0.09 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0); p.sq = 1 + 0.06 * Math.sin(Math.PI * cl(c.lf / 9));
    p.lookY = 0.015; p.look = 0.4; p.brow = 0.015; p.hat = 0.03 * Math.sin(Math.PI * cl((c.lf - 4) / 8));
    return p;
  },
  type: (c) => { const p = idle(c), j = 0.008 * Math.sin(c.t * 1.6 + c.s), k = 0.006 * Math.sin(c.t * 1.1 + 2);   // v12: slow hand drift (the old 6 Hz writing jitter read as a shaking arm)
    p.aR = armIK(0.06 + j, 0.03 + 0.5 * k, 1); p.aL = armIK(0.07, 0.01, 1); p.hR = p.hL = 'fist'; p.hd = 0.08; p.lookY = -0.01; return p; },   // HANDS: hands low on the lap/desk edge, elbows close; the right one writes
  film: (c) => { const p = idle(c), j = 0.006 * Math.sin(c.t * 1.9 + c.s); p.aR = armIK(0.4, 0.66 + j, 1); p.hR = 'fist'; p.aL = [0.12, 0.35, 0]; p.hd = -0.05; return p; },   // 12: a phone held up beside the head
  conduct: (c) => { const p = idle(c), w = Math.sin(c.t * 4.2), v = Math.cos(c.t * 4.2); p.aR = [1.5 + 0.35 * w, 0.75 + 0.3 * v, 0]; p.aL = [1.5 + 0.35 * w, 0.75 + 0.3 * v, 0]; p.hR = 'point'; p.hL = 'open'; p.hd = 0.05 * w; p.tilt = 0.03 * w; return p; },
  // 13: summon = arm flung out, open hand straining and shaking; raise = one fist straight up; tap = light hammer blows at head height (15 f each)
  summon: (c) => { const p = idle(c), e = backOut(c.lf / 9), j = 0.02 * Math.sin(c.f * 1.1) + 0.012 * Math.sin(c.f * 1.9); p.aR = blendArm(p.aR, [1.12 + j, 0.12, 0.25], e); p.hR = 'open'; p.aL = blendArm(p.aL, [0.42, 0.5, 0], e); p.tilt = -0.05 * e; p.lL = [0.16, 0, 0, 0.02]; p.lR = [0.2, 0, 0, 0.06]; p.lookY = -0.02; return p; },
  raise: (c) => { const p = idle(c), e = backOut(c.lf / 9), w = 0.03 * Math.sin(c.f * 0.35); p.aR = blendArm(p.aR, [2.72 + w, 0.1, 0], e); p.hR = 'fist'; p.aL = blendArm(p.aL, [0.55, 0.35, 0], e); p.hL = 'fist'; p.tsy = 1.03; p.lL = [0.17, 0, 0, 0]; p.lR = [0.17, 0, 0, 0]; p.lookY = 0.02; return p; },
  salute: (c) => { const p = idle(c), e = backOut(c.lf / 8); p.aR = blendArm(p.aR, armIK(0.2, SK.NECK + SK.HC + SK.RY * 0.3, 1), e); p.hR = 'open'; p.aL = REST; p.tsy = 1.03; p.hd = 0; return p; },   // 14: hand to the cap
  tap: (c) => { const p = idle(c), u = (c.lf % 15) / 15, k = u < 0.6 ? sm(u / 0.6) : 1 - Math.pow((u - 0.6) / 0.4, 0.5); p.aR = [1.75 + 0.45 * k, 0.75, 0]; p.hR = 'fist'; p.tilt = 0.02 * k; p.lookY = 0.03; return p; },
  call: (c) => { const p = idle(c), n = 0.008 * Math.sin(c.t * 5 + c.s); p.aR = blendArm(p.aR, armIK(0.27, 0.5 + n, 1), backOut(c.lf / 9)); p.aL = [0.3 + 0.2 * Math.sin(c.t * 3.1 + c.s), 0.75 + 0.25 * Math.sin(c.t * 4.3), 0]; p.hL = 'open'; p.hR = 'fist'; p.hd = -0.09; return p; },   // a mobile phone at the ear, the free hand talks along
  phone: (c) => { const p = idle(c); p.aR = armIK(0.12, 0.33, 1); p.hR = 'fist'; p.hd = 0.1; p.lookY = -0.012; return p; },   // phone held at chest, head down
  wave: (c) => { const p = idle(c), e = backOut(c.lf / 8); p.aR = blendArm(p.aR, [2.3, 0.35 + 0.4 * Math.sin(c.f * 0.55), 0], e); p.hR = 'open'; p.hd = 0.05; return p; },
  // 05 desert: work acts. dig = spade strokes (24 f cycle), hammer = bent over, quick strikes (14 f), carry = slab held at the chest, sip = tea cup to the mouth every ~2 s
  dig: (c) => { const p = idle(c), u = ((c.f + c.s * 5) % 24) / 24, k = u < 0.45 ? sm(u / 0.45) : 1 - sm((u - 0.45) / 0.55);
    p.lean = 0.1 + 0.12 * (1 - k); p.hd = 0.08; p.lookY = -0.03; p.aR = [0.35 + 0.75 * k, 0.25 + 0.3 * k, 0]; p.aL = [0.25 + 0.55 * k, 0.55, 0]; p.hL = p.hR = 'fist';
    p.lL = [0.1, 0, 0, 0]; p.lR = [0.06, 0, 0, 0.12 * (1 - k)]; p.y = -0.01 * (1 - k); return p; },
  hammer: (c) => { const p = idle(c), u = ((c.f + c.s * 3) % 14) / 14, k = u < 0.6 ? sm(u / 0.6) : 1 - Math.pow((u - 0.6) / 0.4, 0.5);
    p.lean = 0.22; p.hd = 0.12; p.lookY = -0.05; p.aR = [0.4 + 1.3 * k, 0.5 + 0.4 * k, 0]; p.aL = [0.35, 0.5, 0]; p.hR = 'fist'; p.hL = 'open';
    p.lL = [0.12, 0, 0, 0]; p.lR = [0.12, 0, 0, 0]; p.tilt = 0.02 * k; return p; },
  saw: (c) => { const p = idle(c), u = Math.sin(c.t * 8 + c.s); p.aR = armIK(0.36 + 0.09 * u, 0.12, 1); p.aL = [0.3, 0.7, 0]; p.hR = p.hL = 'fist'; p.lean = 0.12 + 0.03 * u; p.hd = 0.1; p.lookY = -0.04; p.lL = [0.14, 0, 0, 0]; p.lR = [0.1, 0, 0, 0]; return p; },
  sweep: (c) => { const p = idle(c), w = Math.sin(c.t * 3.4 + c.s); p.aR = armIK(0.17 + 0.09 * w, 0.17, 1); p.aL = armIK(0.05 - 0.07 * w, 0.03, 1); p.hR = p.hL = 'fist'; p.lean = 0.05 * w; p.hd = 0.08; p.lookY = -0.04; p.lL = [0.13, 0, 0, 0]; p.lR = [0.13, 0, 0, 0]; return p; },
  haul: (c) => { const p = idle(c), e = sm(c.lf / 8), j = 0.012 * Math.sin(c.t * 5 + c.s); p.aL = blendArm(p.aL, armIK(0.17, 0.1 + j, 1), e); p.aR = blendArm(p.aR, armIK(0.17, 0.1 + j, 1), e); p.hL = p.hR = 'fist'; p.lean = -0.05 * e; p.tilt = 0.025 * Math.sin(c.t * 2.5 + c.s); p.lL = [0.12, 0, 0, 0.03]; p.lR = [0.12, 0, 0, 0.03]; return p; },
  carry: (c) => { const p = idle(c), e = sm(c.lf / 8); p.aL = blendArm(p.aL, [0.75, 1.35, 0], e); p.aR = blendArm(p.aR, [0.75, 1.35, 0], e); p.hL = p.hR = 'open'; p.lean = -0.03 * e; p.tsy = 0.99; return p; },
  sip: (c) => { const p = idle(c), u = ((c.f + c.s * 11) % 64) / 64, k = sm((u - 0.55) / 0.12) * (1 - sm((u - 0.85) / 0.1));
    p.aR = [0.45 + 0.65 * k, 1.5 + 0.9 * k, 0]; p.hR = 'fist'; p.aL = REST; p.hd = -0.05 * k; p.lookY = -0.01 * k; return p; },
  // 05 v6 (RC side by side: their people always hold a readable pose): panic = both hands clamped on the head, slow sway;
  // wipe = forearm drags across the brow, flicks the sweat off, then fans; fan = one hand fans the face in the heat
  panic: (c) => { const p = idle(c), e = backOut(c.lf / 7), hy = SK.NECK + SK.HC + 0.06, sw = Math.sin(c.f * 0.18 + c.s);   // hands just outside the head ball so they read
    p.aL = blendArm(p.aL, armIK(0.3, hy, 1), e); p.aR = blendArm(p.aR, armIK(0.3, hy, 1), e); p.hL = p.hR = 'open';
    p.hd = 0.06 * sw; p.tilt = 0.02 * sw; p.lean = -0.03 * e; return p; },
  wipe: (c) => { const p = idle(c), u = c.lf % 54, a = sm(u / 10) * (1 - sm((u - 26) / 8)), fl = sm((u - 20) / 4) * (1 - sm((u - 30) / 6));
    const brow = armIK(-0.06 + 0.2 * sm((u - 10) / 12), SK.NECK + SK.HC + 0.07, 1);
    p.aR = blendArm(p.aR, brow, a); p.aR = blendArm(p.aR, [1.9, 0.5, 0.3], fl); p.hR = a > 0.3 ? 'fist' : 'open';
    const fn = sm((u - 34) / 6); p.aL = blendArm(p.aL, [0.55 + 0.12 * Math.sin(c.f * 0.6), 1.85, 0.3], fn * (1 - sm((u - 50) / 4))); p.hL = 'open';
    p.hd = -0.06 * a; p.lookY = 0.02 * a; p.brow = 0.012 * a; return p; },
  fan: (c) => { const p = idle(c), e = sm(c.lf / 6), w = Math.sin(c.f * 0.6 + c.s);
    p.aR = blendArm(p.aR, [0.55 + 0.14 * w, 1.85, 0.3], e); p.hR = 'open'; p.hd = 0.05 + 0.02 * w; p.tsy *= 0.985; return p; },
};
function blendArm(a: Arm, b: Arm, k: number): Arm { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }


/** both hands on the cart handle bar (world), solved per view by 2-bone IK; weight c.hold.k blends from the action's own arms */
function applyGrip(p: Pose, c: PersonP, view: View, dir: number, cam: THREE.Vector3, S: number) {
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), h = c.hold!, sc = (h.sc ?? 1) * CART_K, k = h.k ?? 1; if (k <= 0) return;
  const side = view === 'side', sq = Math.sqrt(p.sq), sx = dir * S / sq, sy = S * p.sq;
  const drop = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y, tr = -p.lean + p.tilt;
  const right = [Math.cos(yaw), -Math.sin(yaw)], r = h.ry;
  const hx = h.p[0] - 0.3 * sc * Math.cos(r), hz = h.p[2] + 0.3 * sc * Math.sin(r), bz = [Math.sin(r), Math.cos(r)];
  const local = (t: number): [number, number] => {
    let wx = hx + bz[0] * t * sc, wz = hz + bz[1] * t * sc, wy = 1.0 * sc;
    // billboard parallax: slide the handle point along the camera ray onto the character's (vertical) plane -> hand and bar coincide on screen
    const nx = Math.sin(yaw), nz = Math.cos(yaw), den = (wx - cam.x) * nx + (wz - cam.z) * nz;
    if (Math.abs(den) > 1e-4) { const k2 = Math.min(3, Math.max(0.3, ((c.p[0] - cam.x) * nx + (c.p[2] - cam.z) * nz) / den)); wx = cam.x + (wx - cam.x) * k2; wz = cam.z + (wz - cam.z) * k2; wy = cam.y + (wy - cam.y) * k2; }
    wx -= c.p[0]; wz -= c.p[2];
    const x = (wx * right[0] + wz * right[1]) / sx - p.x, y = (wy + 0.03) / sy - hipY;
    return [x * Math.cos(-tr) - y * Math.sin(-tr), x * Math.sin(-tr) + y * Math.cos(-tr)];
  };
  let a = local(-0.12), b = local(0.12);
  if (a[0] > b[0]) [a, b] = [b, a];                       // a = left-most (screen), b = right-most
  if (side) { a = b = local(0); }
  const solve = (t: [number, number], s: number, shx: number, st: number): Arm => {
    const [u, e] = ik(s * t[0], t[1], s * shx, SK.SY * p.tsy + p.sh, SK.UA * st, SK.FA * st, side ? -1 : 1); return [u, e, 0];
  };
  const hL = solve(a, side ? 1 : -1, side ? -0.025 : -SK.SX, p.stL), hR = solve(b, 1, side ? 0.02 : SK.SX, p.stR);
  p.aL = blendArm(p.aL, hL, k); p.aR = blendArm(p.aR, hR, k); p.hL = p.hR = 'fist';
}

/** ENGINE v1.1 CARRY: a carried basket never goes into the floor. If the hanging hand would put the basket bottom (hand - 0.34,
 *  same point as camera.charPts basket) below 2 cm, the carrying arm bends (2-bone IK) to lift the hand just enough. */
function applyCarry(p: Pose, c: PersonP, view: View, S: number) {
  const side = view === 'side', sy = S * p.sq, tr = -p.lean + p.tilt;
  const drop = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const rot = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const shx = side ? 0.02 : SK.SX, shY = SK.SY * p.tsy + p.sh, a = p.aR, st = p.stR;
  // FK of the right hand (hip-relative, same as camera.charPts)
  const sh = rot(shx, shY, tr); let ang = tr + a[0];
  const el = rot(0, -SK.UA * st, ang); ang += a[1];
  const wr = rot(0, -SK.FA * st, ang); ang += a[2];
  const hd = rot(0, -0.035, ang);
  const hx = sh[0] + el[0] + wr[0] + hd[0], hy = hipY + sh[1] + el[1] + wr[1] + hd[1];
  const need = 0.34 + (0.02 - c.p[1]) / sy;
  if (hy >= need) return;
  // target wrist point in the torso frame, relative to the hips
  const ty = need + 0.035 - hipY, t = rot(hx, ty, -tr);
  const [u, e] = ik(t[0], t[1], shx, shY, SK.UA * st, SK.FA * st, side ? -1 : 1);
  p.aR = [u, e, 0];
}

function viseme(f: number, s: number): Vis {
  const k = Math.floor((f + s * 5) / 3), h = hash(k * 7.13 + s);
  if (Math.floor((f + s * 11) / 3) % 6 === 5) return 'M';
  return h < 0.12 ? 'M' : h < 0.55 ? 'A' : h < 0.8 ? 'E' : 'O';
}
/** RC (measured on Rick's Clips, 2026-12-26): a face never freezes. A new expression squashes the head, stretches it and settles; a held one drifts to a new
 *  tilt every second or so with a small squeeze, a brow twitch and a mouth tilt. k scales it all (crowd = half). */
function faceLife(p: Pose, c: PersonP, f: number, s: number) {
  const k = c.bg ? 0.5 : 1, t = f / 30, lf = c.lf ?? 999;
  let q = 0.009 * Math.sin(t * 5.2 + s * 3) * k, tilt = 0.012 * Math.sin(t * 2.3 + s) * k, brow = 0, bt = 0.02 * Math.sin(t * 1.9 + s * 5), mt = 0.05 * Math.sin(t * 2.7 + s * 2);
  const per = 34 + Math.floor(hash(s * 5.3) * 14), g = f + Math.floor(hash(s * 1.3) * per), n = Math.floor(g / per), u = g % per, a = backOut(u / 9);
  const to = (i: number) => (hash(i * 3.7 + s) - 0.5) * 0.13, ring = Math.sin(u * 0.62) * Math.exp(-u / 6);   // next resting tilt, damped ring
  tilt += lerp(to(n - 1), to(n), a) * k; q -= 0.034 * ring * k; brow += 0.012 * Math.max(0, ring) * (hash(n + s * 7) > 0.4 ? 1 : 0); bt += 0.07 * ring * (hash(n * 2.1 + s) > 0.5 ? 1 : -1);
  if (c.from && (c.from.expr ?? 'neutral') !== (c.expr ?? 'neutral') && lf < 40) {   // reaction: squash 3 frames, stretch, settle
    const amp = (TAKE.has(c.expr ?? 'neutral') ? 0.075 : 0.055) * k, v = lf - 3, w = lf < 3 ? -sm(lf / 3) : -Math.cos(v * 0.6) * Math.exp(-v / 6);
    q += amp * w; p.hy += 0.16 * amp * w; brow += 0.12 * amp * w; }
  if (c.expr === 'laugh') { const h = Math.abs(Math.sin(t * 13 + s)) * k; p.y += 0.018 * h; p.sq *= 1 + 0.03 * h; p.hy += 0.012 * h; tilt += 0.07 * Math.sin(t * 6.5 + s); }   // the whole body shakes
  if (c.expr === 'furious') p.hd += 0.018 * Math.sin(t * 38);
  if (c.expr === 'asleep') { const b = Math.sin(t * 2.1 + s); p.tsy *= 1 + 0.018 * b; p.hy += 0.012 * b; tilt += 0.1; }
  p.hsq = 1 + q; p.hd += tilt; p.brow += brow; p.bt = bt * k; p.mt = mt * k;
}
/** the topple of a person who falls: [turn about the feet, lift that rests the side of the body on the floor] */
export const downOf = (c: PersonP): [number, number] => { const d = c.down ?? 0; return [-d * 1.5, Math.min(1, Math.abs(d)) * 0.17]; };
export function computePose(c: PersonP, f: number, view: View, dir: number, cam?: THREE.Vector3, vel?: THREE.Vector3 | null): Pose {
  const L = LOOKS[c.who], s = c.seed ?? (c.who.length * 1.37 + c.p[0] * 3.1 + c.p[2] * 1.7);
  const S0 = L.scale ?? 1, spd = vel ? Math.hypot(vel.x, vel.z) * 30 / S0 : -1;   // rig metres per second (-1 = unknown: old clock-driven gait)
  const ampK = spd > 0 ? cl(spd / 1.0, 0.85, 1.45) : 1, stride = 4 * (SK.T + SK.S) * Math.sin(0.44 * ampK);   // two steps per cycle
  const gph = spd > 0.12 ? TAU * (c.p[0] * vel!.x + c.p[2] * vel!.z) / Math.hypot(vel!.x, vel!.z) / S0 / stride : undefined;   // distance along the travel line
  const ctx: Ctx = {f, t: f / 30, lf: c.lf ?? f, s, view, pace: c.pace ?? 1.45, dir: (c.down ?? 0) < 0 ? -1 : dir, pointUp: !!c.pointUp, scale: S0, ph: gph, amp: spd > 0.12 ? ampK : 1, still: spd >= 0 && spd <= 0.12};
  let p = ACTS[c.act ?? 'idle'](ctx); p.expr = c.expr ?? 'neutral';
  if (c.from && (c.k ?? 1) < 1) {
    const q = ACTS[c.from.act]({...ctx, lf: 999}); q.expr = c.from.expr ?? p.expr;
    p = blend(q, p, sm(c.k ?? 1));
    const to = c.expr ?? 'neutral', fr = c.from.expr ?? to, k = c.k ?? 1;
    if (fr !== to) {   // a face changes part by part: brows lead, the mouth follows, the eyes switch hidden inside a blink; the head bobs
      p.expr = to; p.exB = k > 0.1 ? to : fr; p.exM = k > 0.45 ? to : fr; p.exE = k > 0.75 ? to : fr;
      if (k > 0.55 && k < 0.85) p.blink = true;
      p.hy += 0.012 * Math.sin(Math.PI * k);
      if (TAKE.has(to)) { const b = Math.sin(Math.PI * k); p.y += 0.035 * b; p.sq *= 1 + 0.06 * b; p.aL = blendArm(p.aL, [p.aL[0] + 0.45, p.aL[1] + 0.3, 0.2], b); p.aR = blendArm(p.aR, [p.aR[0] + 0.45, p.aR[1] + 0.3, 0.2], b); p.hL = p.hR = 'open'; }
    }
  }
  if (c.talk) { p.vis = viseme(f, s); p.hd += 0.05 * Math.sin(f * 0.37 + s); p.hy += 0.009 * Math.abs(Math.sin(f * 0.5 + s)); p.brow += 0.012 * Math.pow(pos(Math.sin(f * 0.21 + s)), 3); }
  if (c.vis) p.vis = c.vis;
  if (isRC()) faceLife(p, c, f, s);
  if (c.hold && cam) applyGrip(p, c, view, dir, cam, L.scale ?? 1);
  if (c.basket && !c.hold) applyCarry(p, c, view, L.scale ?? 1);
  const pk = c.from && (c.k ?? 1) < 1 && (c.from.expr ?? p.expr) !== p.expr ? sm(c.k ?? 1) : 1;   // RC: the head eases into the new mood's tilt (and out of the old one) instead of popping
  if (isRC() && pk < 1) { const Q = POSTURE[c.from!.expr ?? p.expr]; if (Q) p.hd += Q[3] * (hash(s * 2.3) > 0.5 ? 1 : -1) * (1 - pk); }
  { const P = POSTURE[p.expr]; if (P) { p.tsy *= P[0]; p.hy += P[1]; p.lookY += P[2]; p.hd += P[3] * (hash(s * 2.3) > 0.5 ? 1 : -1) * (isRC() ? pk : 1); if (P[4] && !c.sit && c.act !== 'walk') { p.lL[0] += P[4]; p.lR[0] += P[4]; } } }
  if (c.sit) { const kk = Math.sin(ctx.t * 2.4 + s), kd = 0.07 * (c.act === 'slump' ? 0.3 : 1);   // RC: short legs dangle and kick under the chair
    if (view === 'side') { p.lL = [-1.45, 1.4 + 0.25 * kk * kd / 0.07, 0, 0]; p.lR = [-1.4, 1.35 - 0.25 * kk * kd / 0.07, 0, 0]; } else if (isRC()) { const q = 1.6 * kd; p.lL = [0.62, -0.56 - q * kk, 0.1, 0.45]; p.lR = [0.62, -0.56 + q * kk, 0.1, 0.45]; } else { const q = 2.2 * kd; p.lL = [1.45, -1.38 - q * kk, 0.2, 0]; p.lR = [1.45, -1.38 + q * kk, 0.2, 0]; }   // v11 (RC sitting): thighs run out along the seat, a clear knee bend, shins drop (and swing) from the knees
    // FACES: hips stay on the chair seat (0.5 m) with the short legs dangling, independent of leg length
    const dr = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH; p.y += SEAT_HIP - Math.max(dr(p.lL), dr(p.lR)); }
  // FACES: gaze -> pupils + 3/4 turn + head roll (RC: 7/10 faces look off-lens toward the partner/object, heads tilt 5-15 deg)
  if (view !== 'side') {
    let g: number | null = null;
    if (c.gaze === 'cam') g = 0;
    else if (c.gaze && cam) { const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), dx = (c.gaze[0] - c.p[0]) * Math.cos(yaw) - (c.gaze[2] - c.p[2]) * Math.sin(yaw);
      g = cl(dx / 0.9, -1, 1) * dir * (view === 'back' ? -1 : 1); }
    const a = c.from && (c.k ?? 1) < 1 ? sm(c.k ?? 1) : 1;
    if (g !== null) { p.look = lerp(p.look, g, a); p.turn = lerp(p.turn, 0.55 * g, a); p.hd += -0.13 * g + (c.gaze === 'cam' ? 0.05 * (hash(s) - 0.5) : 0); }
    else { const d0 = hash(s * 1.9) > 0.5 ? 1 : -1; p.turn += 0.22 * d0; p.look += 0.35 * d0; p.hd += -0.05 * d0; }   // never dead-front symmetric
  }
  if (c.look !== undefined) p.look = c.look;
  if (c.turn !== undefined) p.turn = c.turn;
  if (c.sweat) p.sweat = 1;
  return p;
}

const SEAT_HIP = 0.5;
/** v9 (RC: the whole body acts the face): [torso stretch, head drop, gaze up/down, head tilt, wider stance] per expression */
const POSTURE: Partial<Record<Expr, [number, number, number, number, number]>> = {
  laugh: [1.03, 0.008, 0.014, 0.05, 0.03], cry: [0.95, -0.02, -0.01, 0.07, 0], furious: [1.02, -0.012, -0.004, 0, 0.07], asleep: [0.94, -0.03, -0.02, 0.17, 0],
  sad: [0.96, -0.02, -0.012, 0.08, 0], worried: [0.98, -0.012, -0.006, 0.07, 0], tired: [0.96, -0.02, -0.01, 0.06, 0],
  proud: [1.035, 0.008, 0.01, 0.03, 0.04], smug: [1.025, 0.006, 0.008, 0.08, 0.03], happy: [1.02, 0.004, 0.004, 0.06, 0],
  grin: [1.03, 0.006, 0.006, 0.07, 0.04], shock: [1.04, 0.01, 0.004, -0.04, 0.07], surprised: [1.03, 0.008, 0.004, -0.05, 0.04], rage: [0.99, -0.008, 0, 0, 0.08], angry: [1.0, -0.006, 0, 0.03, 0.05]};
const TAKE = new Set<Expr>(['shock', 'surprised', 'grin', 'rage']);   // chair seat (street.tsx: top at 0.47) + cushion of the body sack

// ---------- rendering ----------
const NOINK = 3;
const unit = new THREE.PlaneGeometry(1, 1);
const blobGeo = new THREE.CircleGeometry(1, 28);
const blobMat = new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.26, depthWrite: false});
const mats = new Map<string, THREE.MeshBasicMaterial>();
const TINT = new THREE.Color('#ffffff');
const FAR = 0.74;
/** FACES: heads + face layers take only FACE_LIT of the scene tint (RC faces stay white in every light) */
const FACE_LIT = 0.2, WHITE = new THREE.Color('#ffffff');
const isFace = (k: string) => /^(head|eyes|brows|mouth|acc)/.test(k);
const tintOf = (m: THREE.MeshBasicMaterial, k: string) => { const far = k.endsWith('#far'); if (isFace(k)) m.color.copy(WHITE).lerp(TINT, FACE_LIT).multiplyScalar(far ? 0.93 : 1); else m.color.copy(TINT).multiplyScalar(far ? FAR : 1); };
/** global light tint of all characters (mood: warm store -> blue night) */
export function setCharTint(c: THREE.Color) { TINT.copy(c); if (!isRC()) mats.forEach((m, k) => tintOf(m, k)); }
/** RC style: the flat drawings take real light. Each part gets a stand-in normal (head = ball, torso = barrel, the rest = facing the camera), so a
 *  lamp gives a lit side, a soft shadow side and a rim. World-space key and back light, set per frame by the story (look.ts CHAR_LIGHT). */
export type CharLight = {key: [number, number, number]; keyC: [number, number, number]; amb: [number, number, number]; back: [number, number, number]; backC: [number, number, number]};
const CLU = {uKP: {value: new THREE.Vector3(-3, 4, 4)}, uKC: {value: new THREE.Vector3(0.55, 0.52, 0.5)}, uAm: {value: new THREE.Vector3(0.5, 0.48, 0.56)}, uBP: {value: new THREE.Vector3(3, 3, -4)}, uBC: {value: new THREE.Vector3(0.3, 0.3, 0.4)}};
export function setCharLight(l: CharLight) { CLU.uKP.value.set(...l.key); CLU.uKC.value.set(...l.keyC); CLU.uAm.value.set(...l.amb); CLU.uBP.value.set(...l.back); CLU.uBC.value.set(...l.backC); }
function litPart(m: THREE.MeshBasicMaterial, p: PartTex) {
  const shape = p.key.startsWith('head') ? 1 : /^(sack|body)/.test(p.key) ? 2 : 0;
  m.color.copy(WHITE); m.toneMapped = false;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CLU, {uSh: {value: shape}, uCen: {value: new THREE.Vector2(p.ax / p.w, 1 - p.ay / p.h)}, uRad: {value: new THREE.Vector2((shape === 1 ? SK.RX * 1.12 : 0.2) / p.w, (shape === 1 ? SK.RY * 1.12 : 0.5) / p.h)}});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVP, vR, vU, vF; varying vec2 vQ;').replace('#include <project_vertex>', '#include <project_vertex>\nvVP = mvPosition.xyz; vQ = uv; vR = (modelViewMatrix * vec4(1.,0.,0.,0.)).xyz; vU = (modelViewMatrix * vec4(0.,1.,0.,0.)).xyz; vF = (viewMatrix * vec4(cameraPosition, 1.)).xyz - vVP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVP, vR, vU, vF; varying vec2 vQ; uniform vec3 uKP, uKC, uAm, uBP, uBC; uniform float uSh; uniform vec2 uCen, uRad;')
      .replace('#include <opaque_fragment>', `
        vec2 q = (vQ - uCen) / uRad; vec3 n = vec3(0., 0., 1.);
        if (uSh > 1.5) { float x = clamp(q.x, -.98, .98); n = vec3(x, .12, sqrt(1. - x * x)); }
        else if (uSh > .5) { float r = min(length(q), .985); vec2 d = length(q) > 1e-4 ? normalize(q) * r : vec2(0.); n = vec3(d, sqrt(1. - r * r)); }
        vec3 N = normalize(n.x * normalize(vR) + n.y * normalize(vU) + n.z * normalize(vF));
        vec3 L = normalize((viewMatrix * vec4(uKP, 1.)).xyz - vVP), K = normalize((viewMatrix * vec4(uBP, 1.)).xyz - vVP);
        float kd = smoothstep(-.35, .95, dot(N, L)), edge = pow(1. - clamp(n.z, 0., 1.), 1.7);
        float rim = edge * smoothstep(-.1, .8, dot(normalize(N.xy + 1e-4), normalize(K.xy + 1e-4)) * .7 + .3) ;
        vec3 base = outgoingLight;
        outgoingLight = base * (uAm + uKC * kd) + (base * .7 + .2) * uBC * rim;
        if (uSh > .5) { vec3 H = normalize(L + normalize(vF)); float h = clamp(dot(N, H), 0., 1.); outgoingLight += uKC * (.2 * pow(h, 48.) + .07 * pow(h, 10.)); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rclit';
}
function mat(p: PartTex, far = false) {
  const k = p.key + (far ? '#far' : ''); let m = mats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({map: p.tex, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, toneMapped: !isFace(k)}); if (isRC()) litPart(m, p); else tintOf(m, k); mats.set(k, m); }   // FACES: toneMapped off -> no tone-map grey on white faces
  return m;
}
const Part: React.FC<{p: PartTex; x?: number; y?: number; z?: number; sx?: number; sy?: number; far?: boolean; rz?: number}> = ({p, x = 0, y = 0, z = 0, sx = 1, sy = 1, far, rz = 0}) =>
  <mesh geometry={unit} material={mat(p, far)} position={[(p.w / 2 - p.ax) * sx + x, (p.ay - p.h / 2) * sy + y, z]} scale={[p.w * sx, p.h * sy, 1]} layers={NOINK} castShadow={isRC() && !/^(eyes|brows|mouth|acc)/.test(p.key)} rotation={[0, 0, rz]} />;
const IF: React.FC<{t: InkFill; sy?: number; far?: boolean; z?: number}> = ({t, sy = 1, far, z = 0}) => <><Part p={t.ink} sy={sy} far={far} z={z} /><Part p={t.fill} sy={sy} far={far} z={z + 0.0015} /></>;

/** RC limb: a single round-ended ribbon that bends in a curve through the joint instead of two sticks with a corner */
import {sleeveOf} from './wardrobe';
const NS = 28;
const ribbon = () => { const g = new THREE.BufferGeometry(), n = NS + 1, ix: number[] = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.5), 2)); for (let i = 0; i < NS; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); return g; };
const limbMats = new Map<string, THREE.MeshBasicMaterial>();
const limbMat = (col: string) => { let m = limbMats.get(col); if (!m) { m = new THREE.MeshBasicMaterial({side: THREE.DoubleSide}); litPart(m, {key: 'limb', w: 1, h: 1, ax: 0.5, ay: 0.5} as PartTex); m.color.set(col); limbMats.set(col, m); } return m; };
/** a0, a1 = root and joint angles, l0, l1 = segment lengths, s = side sign */
const Noodle: React.FC<{kind: 'arm' | 'leg'; a0: number; a1: number; l0: number; l1: number; s: number; sleeve?: ReturnType<typeof sleeveOf>}> = ({kind, a0, a1, l0, l1, s, sleeve}) => {
  const g = useMemo(() => [0, 1, 2, 3, 4].map(ribbon), []), sp = limbSpec(kind);
  useEffect(() => () => g.forEach((q) => q.dispose()), [g]);
  const t0 = s * a0, t1 = s * (a0 + a1), bow = 0.09 * (l0 + l1) * Math.max(0, 1 - Math.abs(a1) / 0.6) * s;   // a straight limb keeps a slight outward bow (fixed side, so it never snaps over)
  const bx = l0 * Math.sin(t0) + bow * Math.cos(t0), by = -l0 * Math.cos(t0) + bow * Math.sin(t0), cx = l0 * Math.sin(t0) + l1 * Math.sin(t1), cy = -l0 * Math.cos(t0) - l1 * Math.cos(t1);
  // cubic through (just inside) the joint; a tightly folded limb spreads its two handles so the elbow stays a round loop, not a pinch
  const qx = 1.25 * bx - 0.125 * cx, qy = 1.25 * by - 0.125 * cy, ax = bx - cx / 2, ay = by - cy / 2, al = Math.hypot(ax, ay) || 1, sg = (-ay * -cx + ax * -cy) >= 0 ? 1 : -1, e0 = 0.1 * Math.min(1, Math.max(0, Math.abs(a1) - 1.3)) * sg;
  const ox = -ay / al * e0, oy = ax / al * e0, p1x = qx + ox, p1y = qy + oy, p2x = qx - ox, p2y = qy - oy;
  const at = (u: number) => { const v = 1 - u, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u; return [b1 * p1x + b2 * p2x + b3 * cx, b1 * p1y + b2 * p2y + b3 * cy]; };
  const dir = (u: number) => { const v = 1 - u, x = v * v * p1x + 2 * v * u * (p2x - p1x) + u * u * (cx - p2x), y = v * v * p1y + 2 * v * u * (p2y - p1y) + u * u * (cy - p2y), l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  if (sleeve) g.slice(2).forEach((q, k) => { const P = q.attributes.position as THREE.BufferAttribute;   // k 0 = ink, 1 = cloth, 2 = cuff: a tube that widens toward the hand, open at the wrist
    for (let i = 0; i <= NS; i++) { const e = k ? 0 : 0.012, v = i / NS, u = k === 2 ? 0.7 + 0.16 * v : Math.min(0.86 + e * 2, v * (0.86 + e * 2)), w = 0.031 + (sleeve.w - 0.031) * Math.pow(u / 0.86, 1.6) + (k ? 0 : 0.0095), [x, y] = at(u), [dx, dy] = dir(u);
      P.setXYZ(i * 2, x - dy * w, y + dx * w, 0); P.setXYZ(i * 2 + 1, x + dy * w, y - dx * w, 0); }
    P.needsUpdate = true; });
  g.slice(0, 2).forEach((q, k) => { const P = q.attributes.position as THREE.BufferAttribute, C = 5;   // k 0 = ink, 1 = fill; the first and last C steps are the round ends
    for (let i = 0; i <= NS; i++) { const u = Math.min(1, Math.max(0, (i - C) / (NS - 2 * C))), hw = (u < 0.5 ? sp.w[0] + (sp.w[1] - sp.w[0]) * u * 2 : sp.w[1] + (sp.w[2] - sp.w[1]) * (u * 2 - 1)) / 2 + (k ? 0 : sp.out), e = i < C ? i / C - 1 : i > NS - C ? (i - NS + C) / C : 0, r = hw * Math.sqrt(Math.max(0, 1 - e * e)), [x, y] = at(u), [dx, dy] = dir(u);
      P.setXYZ(i * 2, x + dx * e * hw - dy * r, y + dy * e * hw + dx * r, 0); P.setXYZ(i * 2 + 1, x + dx * e * hw + dy * r, y + dy * e * hw - dx * r, 0); }
    P.needsUpdate = true; });
  return <><mesh geometry={g[0]} material={limbMat(sp.ink)} layers={NOINK} frustumCulled={false} castShadow /><mesh geometry={g[1]} material={limbMat(sp.col)} position={[0, 0, 0.0015]} layers={NOINK} frustumCulled={false} />{sleeve && [sp.ink, sleeve.col, sleeve.cuff].map((c, k) => <mesh key={k} geometry={g[2 + k]} material={limbMat(c)} position={[0, 0, 0.0024 + k * 0.0008]} layers={NOINK} frustumCulled={false} castShadow={k === 0} />)}</>;
};

/** what a feeling looks like around the head: sweat, tears, steam, Zs, burst lines */
const Marks: React.FC<{c: PersonP; f: number; rx: number; ry: number}> = ({c, f, rx, ry}) => {
  const t = f / 30 + (c.seed ?? 0) * 0.37, e = c.expr, u = (n: number, d: number) => (t / d + n) % 1, H = LOOKS[c.who].rc?.hat ? 0.55 : 0, grow = (v: number) => Math.min(1, v * 7, (1 - v) * 5), out: React.ReactNode[] = [];
  const put = (k: Parameters<typeof markTex>[0], x: number, y: number, s = 1, rz = 0, sx = s) => { if (s > 0.02) out.push(<Part key={out.length} p={markTex(k)} x={rx * x} y={ry * y} z={0.012 + out.length * 0.0004} sx={sx} sy={s} rz={rz} />); };
  if (e === 'worried' || e === 'tired') for (const [n, x] of (e === 'worried' ? [[0, 0.86], [0.55, -0.9]] : [[0, 0.88]]) as [number, number][]) { const v = u(n, 1.9); put('tear', x * (1 - 0.06 * v), 0.52 - 0.95 * v * v, 1.05 * grow(v)); }
  if (e === 'laugh') for (const q of [-1, 1]) for (const n of [0, 0.5]) { const v = u(n + (q > 0 ? 0.2 : 0), 0.75); put('tear', q * (0.52 + 0.85 * v), 0.02 + 1.15 * v - 1.9 * v * v, 0.95 * grow(v), q * (0.9 - 2.1 * v)); }
  if (e === 'cry') for (const q of [-1, 1]) { put('stream', q * 0.34 + 0.02, -0.42 + 0.02 * Math.sin(t * 9), 1.25 + 0.06 * Math.sin(t * 11 + q), 0, 1); const v = u(q > 0 ? 0 : 0.5, 0.7); put('tear', q * 0.42, -0.86 - 0.9 * v * v, 0.8 * grow(v)); }
  if (e === 'furious') { for (const q of [-1, 1]) for (const n of [0, 0.33, 0.66]) { const v = u(n + (q > 0 ? 0.15 : 0), 0.95); put('puff', q * (1.02 + 0.85 * v), 0.12 + 0.75 * v, (0.35 + 0.85 * v) * grow(v)); } put('vein', 0.6, 0.62, 0.85 + 0.12 * Math.sin(t * 14)); }
  if (e === 'asleep') for (const n of [0, 0.34, 0.67]) { const v = u(n, 2.6); put('zed', 0.55 + H + 0.75 * v + 0.12 * Math.sin(v * 9), 0.75 + 1.35 * v, (0.4 + 0.85 * v) * grow(v), -0.15 + 0.25 * Math.sin(v * 7)); }
  if ((e === 'surprised' || c.act === 'eureka') && (c.lf ?? 99) > 1) { const v = (c.lf ?? 99) / 30, s = v < 1.1 ? Math.min(1, v * 6) * Math.min(1, (1.1 - v) * 5) : 0; for (const a of [-0.95, -0.48, 0, 0.48, 0.95]) put(c.act === 'eureka' ? 'gold' : 'line', Math.sin(a) * (1.5 + H + 0.12 * s), Math.cos(a) * (1.55 + H + 0.12 * s) - 0.08, 1.15 * s, -a); }
  if (c.act === 'call') for (const a of [1.05, 1.45, 1.85]) put('line', Math.sin(a) * 1.42, Math.cos(a) * 1.42, 0.75 * Math.max(0, Math.sin(t * 7)), -a);
  return <>{out}</>;
};

/** 05 v7: acts whose hands touch the head / face draw the arms in front of the head (it sits at z 0.036 and hid them) */
const FACE_ARMS = new Set<ActName>(['panic', 'wipe', 'fan']);
const ZT: Record<View, {lL: number; lR: number; body: number; aL: number; aR: number; head: number}> = {
  front: {lL: 0, lR: 0.0004, body: 0.012, aL: 0.02, aR: 0.026, head: 0.036},
  side: {lL: -0.009, lR: 0.004, body: 0.012, aL: -0.004, aR: 0.026, head: 0.036},
  back: {lL: 0, lR: 0.0004, body: 0.012, aL: 0.003, aR: 0.006, head: 0.036},
};

export const Character: React.FC<{c: PersonP; f: number; cam: THREE.Vector3; vel?: THREE.Vector3 | null}> = ({c, f, cam, vel}) => {
  const L = LOOKS[c.who], S = L.scale ?? 1, hk = L.headK ?? 1, big = !!L.bigArms;
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  // ---- view from motion relative to the camera: across = side view (facing the way it moves), toward = front, away = back
  let view: View = c.view && c.view !== 'auto' ? c.view : 'front', dir = c.dir ?? 1;
  const sp = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (vel && sp > 0.0015) {
    const vx = (vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw)) / sp, vz = (vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw)) / sp;
    if (!c.view || c.view === 'auto') view = Math.abs(vx) > 0.6 ? 'side' : vz >= 0 ? 'front' : 'back';
    if (c.dir === undefined) dir = vx >= 0 ? 1 : -1;
  }
  if (view !== 'side' && c.dir === undefined) dir = 1;
  const p = computePose(c, f, view, dir, cam, vel);
  const side = view === 'side', back = view === 'back', sg = side ? 1 : -1, Z = ZT[view];
  // ---- textures (cached)
  const thigh = limbTex('leg', SK.T), shin = limbTex('shin', SK.S),   /* SHAPE: tapered lower segments */ foot = footTex(side ? 'side' : 'front', L.shoe ?? '#2a1d1a', L.outfit === 'dress');
  const court = !!L.hanfu, sleeved = court || !!L.sleeves, trimC = L.trim ?? L.accent;
  const ua = sleeved ? sleeveTex('arm', SK.UA, L.main, trimC) : limbTex(big ? 'bigU' : 'arm', SK.UA, FACE), fa = sleeved ? sleeveTex('fore', SK.FA, L.main, trimC) : limbTex(big ? 'bigF' : 'fore', SK.FA, FACE);
  const ex = {e: EXPR[p.exE ?? p.expr].e, b: EXPR[p.exB ?? p.expr].b, m: EXPR[p.exM ?? p.expr].m}, eyeK = p.blink && ex.e !== 'closed' && ex.e !== 'happy' ? (ex.e === 'wink' ? 'wink' : 'blink') : ex.e;
  // ---- ground solve: the lower foot stays on the floor
  const drop = (l: Leg) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const torsoRot = -p.lean + p.tilt, [tip, lift] = downOf(c);
  const noodle = isRC() && !sleeved && !big;
  const leg = (l: Leg, s: number, x: number, z: number, far: boolean) => (
    <group position={[x, 0, z]}>{isRC() && <Noodle kind="leg" a0={l[0]} a1={l[1]} l0={SK.T * (1 - l[3])} l1={SK.S} s={s} />}<group rotation={[0, 0, s * l[0]]}>
      {!isRC() && <IF t={thigh} sy={1 - l[3]} far={far} />}
      <group position={[0, -SK.T * (1 - l[3]), 0]} rotation={[0, 0, s * l[1]]}>
        {!isRC() && <IF t={shin} far={far} />}
        <group position={[0, -SK.S, 0]} rotation={[0, 0, -s * (l[0] + l[1]) + s * l[2]]}><IF t={foot} far={far} z={0.0002} /></group>
      </group>
    </group></group>);
  const arm = (a: Arm, s: number, x: number, z: number, far: boolean, st: number, hand: HandK, basket: boolean, held?: Tool) => {
    const ht = handTex(hand, big, sleeved ? L.skin : FACE, sleeved), comp = -(torsoRot + s * (a[0] + a[1] + a[2]));
    return (
      <group position={[x, SK.SY * p.tsy + p.sh, z]}>{noodle && <Noodle kind="arm" sleeve={L.rc && sleeveOf(L.rc.fit, L)} a0={a[0]} a1={a[1]} l0={SK.UA * st} l1={SK.FA * st} s={s} />}<group rotation={[0, 0, s * a[0]]}>
        {!noodle && <IF t={ua} sy={st} far={far} />}
        <group position={[0, -SK.UA * st, 0]} rotation={[0, 0, s * a[1]]}>
          {!noodle && <IF t={fa} sy={st} far={far} />}
          <group position={[0, -SK.FA * st, 0]} rotation={[0, 0, s * a[2]]}>
            <IF t={ht} far={far} z={0.0004} />
            {basket && <group rotation={[0, 0, comp + p.swing]}><Part p={basketTex()} z={-0.0012} far={far} /></group>}
            {held && <Part p={toolTex(held)} z={held === 'hammer' ? 0.05 : 0.0012} far={far} sx={held === 'hammer' ? 1.35 : 1} sy={held === 'hammer' ? 1.35 : 1} rz={held === 'hammer' ? 1.5 - Math.PI : held === 'spade' ? comp - 0.25 + 0.5 * (a[0] - 0.35) : held === 'broom' ? comp + 1.6 * torsoRot : comp} />}
          </group>
        </group>
      </group></group>);
  };
  const held = c.tool && !['box', 'notebook'].includes(c.tool) && c.act !== 'walk' ? c.tool : c.tool === 'notebook' ? 'pencil' : undefined;
  const shx = side ? [-0.025, 0.02] : [-SK.SX, SK.SX], hipx = side ? [-0.012, 0.012] : [-SK.HX, SK.HX];
  const turn = side ? 1.15 : p.turn, rx = SK.RX * hk, ry = SK.RY * hk;
  const hat = hatTex(c.who, view);
  const rcE = isRC() && eyeK !== 'wide' ? 1.2 : 1, rcM = !isRC() ? 1 : ['teeth', 'grin', 'grit'].includes(ex.m) ? 1.15 : 1.45;   // RC: pupils ~8 % HW, small mouths ~15 % HW
  const drip = (f * 0.004) % 0.09;
  return (
    <group position={c.p} rotation={[0, yaw, 0]}>
      <mesh geometry={blobGeo} material={blobMat} rotation={[-Math.PI / 2, 0, 0]} position={[0.62 * (c.down ?? 0) * S, 0.006, 0]} scale={[(0.27 + 0.45 * Math.abs(c.down ?? 0)) * S, 0.15 * S, 1]} />
      <group scale={[dir * S / Math.sqrt(p.sq), S * p.sq, S]}>
        <group rotation={[0, 0, tip]} position={[0, lift, 0]}><group position={[0, hipY, 0]}>
          {leg(p.lL, sg, hipx[0], Z.lL, side)}
          {leg(p.lR, 1, hipx[1], Z.lR, false)}
          {court && <Part p={skirtTex(c.who, view)} x={p.x} z={0.007} sy={Math.max(0.2, hipY - 0.04) / 0.42} />}
          <group position={[p.x, 0, 0]} rotation={[0, 0, torsoRot]}>
            {L.rc?.cape && <Part p={capeTex(c.who)} z={back ? 0.03 : -0.004} sy={p.tsy} sx={side ? 0.7 : 1} rz={0.035 * Math.sin(f * 0.07 + (c.seed ?? 0)) - (side ? 0.12 : 0)} />}
            <Part p={bodyTex(c.who, view)} z={Z.body} sy={p.tsy} />
            {arm(p.aL, sg, shx[0], (FACE_ARMS.has(c.act ?? 'idle') || (isRC() && (c.act === 'think' || c.act === 'film' || c.act === 'call'))) && !back ? 0.05 : Z.aL, side, p.stL, p.hL, false)}
            {arm(p.aR, 1, shx[1], (FACE_ARMS.has(c.act ?? 'idle') || (isRC() && (c.act === 'think' || c.act === 'film' || c.act === 'call'))) && !back ? 0.052 : Z.aR, false, p.stR, p.hR, !!c.basket, held)}
            {(c.tool === 'box' || c.tool === 'notebook') && !back && <Part p={toolTex(c.tool)} x={0.02} y={c.tool === 'box' ? 0.12 + 0.012 * Math.sin((f / 30) * 5 + (c.seed ?? 0)) : 0.03} z={0.045} />}
            <group position={[0, SK.NECK * p.tsy + p.sh * 0.6 + p.hy, Z.head]} rotation={[0, 0, p.hd]} scale={[1 / (p.hsq ?? 1), p.hsq ?? 1, 1]}>
              <group position={[0, SK.HC * hk, 0]}>
                <Part p={headTex(c.who, view, isRC() && c.expr === 'furious' ? '#e0402e' : undefined)} />
                {c.act === 'call' && !back && <Part p={markTex('mobile')} x={rx * 0.97} y={-0.02} z={0.0105} rz={-0.12} />}
                {isRC() && !back && <group rotation={[0, 0, c.expr === 'cry' ? 0 : -tip]}><Marks c={c} f={f} rx={rx} ry={ry} /></group>}
                {/* FACES: 3/4 turn - features slide up to ~0.16 m*turn toward the look side and compress; eyes sit low and close under the brows */}
                {!back && L.rc?.mask && <group position={[side ? 0.24 * rx : 0, 0, 0.002]}><Part p={maskEyesTex(c.who, p.blink || ex.b === 'angry' ? 'thin' : ex.e === 'wide' ? 'wide' : 'mid', p.look * 2, !!c.talk && p.vis !== 'M')} /></group>}
                {!back && !L.rc?.mask && <group position={[(side ? 0.12 : 0.16) * turn * hk, p.lookY * hk, 0.002]} scale={[hk * (1 - 0.22 * Math.min(1, Math.abs(turn))), hk, 1]}>
                  <Part p={eyesTex(eyeK, p.look * 2.2, !!L.hanfu)} x={p.look * 0.024} y={-0.004} z={0.001} sx={rcE} sy={rcE} />
                  <Part p={browsTex(ex.b, !!L.hanfu, L.hair)} x={p.look * 0.014} y={0.066 + p.brow + (isRC() && ex.e === 'wide' ? 0.034 : 0)} z={0.0015} rz={p.bt} sx={isRC() ? 1.05 : 1} sy={isRC() ? 1.3 : 1} />
                  <Part p={mouthTex(ex.m, p.vis, !!L.hanfu)} x={p.look * 0.016 + (side ? 0.012 : 0)} y={-0.112} z={0.001} rz={p.mt} sx={rcM} sy={rcM} />
                  <Part p={accTex(c.who)} z={0.002} x={side && L.rc?.beard ? -0.05 : 0} sx={side && L.rc?.beard ? 0.8 : 1} />
                </group>}
                {hat && <Part p={hat} y={p.hat} x={side ? 0.01 : 0} z={0.006} />}
                {p.sweat > 0.5 && !back && c.expr !== 'worried' && c.expr !== 'tired' && <Part p={sweatTex()} x={rx * 0.92} y={ry * 0.45 - drip} z={0.008} />}
              </group>
            </group>
          </group>
        </group></group>
      </group>
    </group>
  );
};
