// "RC" drawing style (12_silent_leak on): measured on Rick's Clips' 10 most viewed animated shorts (2026-12-26). Look.rc switches a character to it;
// setRC() in charparts.ts switches the shared parts (legs, outline, wide eyes) and is called once by the story, so older videos do not change.
// Ball head as tall as the body and ~1.4x its width, no nose/blush, glossy hair cap with pale strand lines, bean body with soft side shading.
import {drawHat, drawPattern, drawCut, drawWear, COVERS, LONG, type Cut, type HatK, type Pattern, type Wear} from './wardrobe';
export type RcHair = 'tuft' | 'crop' | 'bob' | 'bun' | 'curly' | 'bald' | 'swoop' | 'bowl' | 'long' | 'wild' | 'combed' | 'mane' | 'waves' | 'wig' | 'slick';
export type RcFit = 'hoodie' | 'waistcoat' | 'apron' | 'labcoat' | 'suit' | 'tee' | 'cardigan' | 'robe' | 'tails' | 'field' | 'storm' | 'dread' | 'dress' | 'knit' | 'flight' | 'armor' | 'navy' | Cut;
export type RcLook = {hair: RcHair; fit: RcFit; specs?: 'round' | 'square' | 'shades'; up3d?: boolean; stache?: 'walrus' | 'thin'; hat?: 'pillbox' | 'captain' | HatK; pattern?: Pattern; wear?: Wear[]; flush?: string; phones?: boolean; part?: number;
  beard?: 'full' | 'stubble' | 'goatee'; mask?: boolean | 'horn'; cape?: string};   // 13: iron mask (replaces the face, see maskEyes), cape = its colour
type View = 'front' | 'side' | 'back';
type G = CanvasRenderingContext2D;
type Pt = [number, number];
type Cols = {hair: string; main: string; second: string; accent: string; pants?: string; hatCol?: string};
const TAU = Math.PI * 2;
/** t > 0: toward white, t < 0: toward black */
const mix = (hex: string, t: number) => { const n = parseInt(hex.slice(1), 16), to = t > 0 ? 255 : 0, a = Math.abs(t);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * a).toString(16).padStart(2, '0')).join(''); };

export function rcHead(g: G, R: RcLook, C: Cols, view: View, rx: number, ry: number, ball: () => void, INK: string, OUT: number, FACE: string) {
  const back = view === 'back', side = view === 'side', X = (v: number) => v * rx, Y = (v: number) => v * ry, col = C.hair;
  const ink = (w = OUT, c = INK) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const shape = (path: () => void, fill: string, w = OUT) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); ink(w); };
  const lite = mix(col, 0.3), dark = mix(col, -0.35);
  /** glossy fill: pale strand lines that follow the crown, a darker underside, then the outline */
  const hair = (path: () => void, strands = true) => {
    g.beginPath(); path(); g.fillStyle = col; g.fill();
    g.save(); g.beginPath(); path(); g.clip();
    const sh = g.createLinearGradient(X(-1), Y(-1), X(0.9), Y(0.4)); sh.addColorStop(0, 'rgba(255,255,255,.14)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(20,8,24,.34)'); g.fillStyle = sh; g.fillRect(X(-2), Y(-2), X(4), Y(4));
    if (strands) for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(X(0.04 * i), Y(0.02 * i), X(0.96 - i * 0.1), Y(0.95 - i * 0.105), 0, Math.PI * (1.08 + 0.03 * i), Math.PI * (1.9 - 0.05 * (i % 3))); ink(i % 2 ? 0.007 : 0.011, i % 3 === 2 ? dark : lite); }
    g.restore(); g.beginPath(); path(); ink();
  };
  /** cap from ear to ear; `line` draws the hairline from the right temple to the left one */
  const cap = (eL: number, eR: number, line: () => void, k = 1.05) => () => {
    g.moveTo(X(-0.99), Y(eL)); g.quadraticCurveTo(X(-k - 0.02), Y(-0.02), X(-k), Y(-0.12)); g.ellipse(0, Y(-0.12), X(k), Y(k - 0.09), 0, Math.PI, TAU);
    g.quadraticCurveTo(X(k + 0.02), Y(-0.02), X(0.99), Y(eR)); g.lineTo(X(0.86), Y(eR - 0.06)); line(); g.lineTo(X(-0.86), Y(eL - 0.06)); g.closePath(); };
  const parting = (x: number) => { g.beginPath(); g.moveTo(X(x - 0.04), Y(-0.98)); g.quadraticCurveTo(X(x), Y(-0.82), X(x + 0.05), Y(-0.62)); ink(0.009); };
  const lobes = (pts: [number, number, number][], strands = true) => {   // bumpy hair: every lobe inked first, then filled, then a curl inside
    g.fillStyle = INK; for (const [x, y, r] of pts) { g.beginPath(); g.arc(X(x), Y(y), X(r) + OUT * 0.8, 0, TAU); g.fill(); }
    g.fillStyle = col; for (const [x, y, r] of pts) { g.beginPath(); g.arc(X(x), Y(y), X(r), 0, TAU); g.fill(); }
    if (strands) for (const [x, y, r] of pts) { g.beginPath(); g.arc(X(x), Y(y), X(r * 0.55), 2.6, 5.2); ink(0.009, lite); g.beginPath(); g.arc(X(x), Y(y), X(r * 0.6), 0.2, 1.7); ink(0.007, dark); } };
  const h = R.hair;
  const under = COVERS.includes(R.hat ?? ''); if (under) { g.save(); g.beginPath(); g.rect(X(-3), Y(-0.86), X(6), Y(5)); g.clip(); }   // a hat hides the hair above it
  // ---- behind the ball
  if (h === 'bob' || h === 'long') { const d = h === 'long' ? 1.08 : 0.86; shape(() => { g.moveTo(X(-1.02), Y(-0.3)); g.quadraticCurveTo(X(-1.3), Y(0.3), X(-1.12), Y(d)); g.quadraticCurveTo(0, Y(d + 0.2), X(1.12), Y(d)); g.quadraticCurveTo(X(1.3), Y(0.3), X(1.02), Y(-0.3)); g.closePath(); }, mix(col, -0.18)); }
  if (h === 'bun') { const bx = side ? -0.72 : 0.12, by = side ? -0.92 : -1.16; hair(() => g.ellipse(X(bx), Y(by), X(0.36), Y(0.31), 0, 0, TAU), false); for (const r of [0.22, 0.12]) { g.beginPath(); g.ellipse(X(bx), Y(by), X(r), Y(r * 0.85), 0, 2.4, 6); ink(0.009, lite); } }
  if (h === 'wild') lobes([[-1.0, -0.1, 0.3], [-1.08, -0.42, 0.28], [1.0, -0.1, 0.3], [1.08, -0.42, 0.28], [-0.98, 0.18, 0.22], [0.98, 0.18, 0.22]]);
  if (h === 'bald' && !R.mask) lobes([[-1.02, 0.02, 0.2], [1.02, 0.02, 0.2], [-1.04, -0.22, 0.17], [1.04, -0.22, 0.17], [-0.96, 0.22, 0.15], [0.96, 0.22, 0.15]]);
  if (h === 'curly') lobes([[-1.04, 0.1, 0.27], [1.04, 0.1, 0.27], [-1.02, 0.42, 0.24], [1.02, 0.42, 0.24], [-0.9, 0.68, 0.2], [0.9, 0.68, 0.2]]);
  if (h === 'mane') shape(() => { g.moveTo(X(-1.0), Y(-0.4)); g.bezierCurveTo(X(-1.5), Y(0.1), X(-1.12), Y(0.6), X(-1.3), Y(1.12)); g.quadraticCurveTo(X(-0.9), Y(1.34), X(-0.6), Y(1.2)); g.lineTo(X(0.6), Y(1.2)); g.quadraticCurveTo(X(0.9), Y(1.34), X(1.3), Y(1.12)); g.bezierCurveTo(X(1.12), Y(0.6), X(1.5), Y(0.1), X(1.0), Y(-0.4)); g.closePath(); }, mix(col, -0.2));
  if (h === 'waves') { shape(() => { g.moveTo(X(-1.0), Y(-0.35)); g.bezierCurveTo(X(-1.42), Y(0.0), X(-1.02), Y(0.35), X(-1.28), Y(0.7)); g.quadraticCurveTo(X(-1.05), Y(1.02), X(-0.7), Y(0.92)); g.lineTo(X(0.7), Y(0.92)); g.quadraticCurveTo(X(1.05), Y(1.02), X(1.28), Y(0.7)); g.bezierCurveTo(X(1.02), Y(0.35), X(1.42), Y(0.0), X(1.0), Y(-0.35)); g.closePath(); }, mix(col, -0.2)); }
  if (h === 'wig') lobes([[-1.06, -0.2, 0.25], [1.06, -0.2, 0.25], [-1.1, 0.14, 0.25], [1.1, 0.14, 0.25], [-1.08, 0.48, 0.25], [1.08, 0.48, 0.25], [-1.02, 0.82, 0.25], [1.02, 0.82, 0.25]]);
  if (R.mask) { shape(() => { g.moveTo(X(-0.7), Y(1.36)); g.quadraticCurveTo(X(-1.2), Y(0.8), X(-1.36), Y(-0.34)); g.quadraticCurveTo(X(-1.0), Y(0.0), X(-0.6), Y(0.6)); g.lineTo(X(0.6), Y(0.6)); g.quadraticCurveTo(X(1.0), Y(0.0), X(1.36), Y(-0.34)); g.quadraticCurveTo(X(1.2), Y(0.8), X(0.7), Y(1.36)); g.closePath(); }, mix(C.main, -0.3)); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X(q * 1.27), Y(-0.16)); g.quadraticCurveTo(X(q * 1.1), Y(0.8), X(q * 0.66), Y(1.3)); ink(0.012, C.accent); } }
  // ---- the ball: near-white, one soft lilac falloff on the lower right
  g.beginPath(); ball(); g.fillStyle = FACE; g.fill();
  g.save(); g.beginPath(); ball(); g.clip();
  const f = g.createRadialGradient(X(-0.28), Y(-0.25), X(0.55), X(-0.05), Y(-0.05), X(1.22)); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.6, 'rgba(206,176,190,.16)'); f.addColorStop(1, 'rgba(140,104,140,.5)');
  g.fillStyle = f; g.fillRect(X(-1.5), Y(-1.5), X(3), Y(3));
  if (R.flush) { const q = g.createLinearGradient(0, Y(-1), 0, Y(1)); q.addColorStop(0, R.flush); q.addColorStop(1, R.flush + '30'); g.fillStyle = q; g.fillRect(X(-1.5), Y(-1.5), X(3), Y(3)); } g.restore();
  g.beginPath(); ball(); ink(OUT * 1.12);
  if (R.mask === 'horn') { hornMask(g, C, view, X, Y, ball, ink, shape); return; }
  if (R.mask) { mask(g, C, view, X, Y, ball, ink, shape); return; }
  // ---- hair on the ball
  if (back) {
    if (h === 'bald') { g.beginPath(); g.ellipse(X(-0.3), Y(-0.55), X(0.2), Y(0.1), -0.5, 0, TAU); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill(); }
    else { const lo = h === 'mane' || h === 'waves' ? 1.12 : h === 'bob' || h === 'long' ? 1.02 : 0.88;
      hair(() => { g.moveTo(X(-1.0), Y(lo * 0.3)); g.quadraticCurveTo(X(-1.08), Y(-0.05), X(-1.05), Y(-0.12)); g.ellipse(0, Y(-0.12), X(1.05), Y(0.96), 0, Math.PI, TAU); g.quadraticCurveTo(X(1.08), Y(-0.05), X(1.0), Y(lo * 0.3));
        g.quadraticCurveTo(X(0.9), Y(lo + 0.02), 0, Y(lo + 0.1)); g.quadraticCurveTo(X(-0.9), Y(lo + 0.02), X(-1.0), Y(lo * 0.3)); g.closePath(); });
      if (h === 'curly' || h === 'wild') lobes([[-0.7, -0.75, 0.28], [-0.25, -0.98, 0.3], [0.25, -0.98, 0.3], [0.7, -0.75, 0.28], [-0.45, -0.35, 0.3], [0.15, -0.4, 0.32], [0.62, -0.25, 0.28], [-0.2, 0.15, 0.3], [0.38, 0.18, 0.28], [-0.75, 0.0, 0.26]]); }
  } else if (h === 'bald') {
    g.beginPath(); g.ellipse(X(-0.38), Y(-0.68), X(0.2), Y(0.09), -0.55, 0, TAU); g.fillStyle = '#fff'; g.fill();
    for (const x of [-0.12, 0.02, 0.16]) { g.beginPath(); g.moveTo(X(x), Y(-0.94)); g.quadraticCurveTo(X(x + 0.02), Y(-1.2), X(x + 0.2), Y(-1.2)); ink(0.01, dark); }
  } else if (h === 'curly') lobes([[-0.88, -0.35, 0.28], [0.88, -0.35, 0.28], [-0.68, -0.74, 0.3], [0.68, -0.74, 0.3], [-0.26, -0.98, 0.32], [0.26, -1.0, 0.32], [0.02, -0.72, 0.24], [-0.4, -0.64, 0.22], [0.42, -0.66, 0.22]]);
  else if (h === 'wig') lobes([[-0.84, -0.5, 0.27], [0.84, -0.5, 0.27], [-0.5, -0.86, 0.29], [0.5, -0.86, 0.29], [0, -1.0, 0.3], [-0.3, -0.62, 0.21], [0.3, -0.62, 0.21], [0, -0.66, 0.19]]);
  else if (h === 'wild') lobes([[-0.86, -0.66, 0.3], [0.86, -0.66, 0.3], [-0.52, -0.96, 0.28], [0.52, -0.96, 0.28], [0, -1.02, 0.26]]);
  else {
    const LN: Record<string, () => void> = {
tuft: () => { g.quadraticCurveTo(X(0.88), Y(-0.3), X(0.74), Y(-0.46)); g.quadraticCurveTo(X(0.6), Y(-0.36), X(0.46), Y(-0.34)); g.quadraticCurveTo(X(0.5), Y(-0.5), X(0.4), Y(-0.6)); g.quadraticCurveTo(X(0.16), Y(-0.44), X(-0.08), Y(-0.42)); g.quadraticCurveTo(X(0.0), Y(-0.55), X(-0.06), Y(-0.64)); g.quadraticCurveTo(X(-0.4), Y(-0.46), X(-0.7), Y(-0.3)); g.quadraticCurveTo(X(-0.86), Y(-0.2), X(-0.86), Y(0)); },
      crop: () => { g.quadraticCurveTo(X(0.86), Y(-0.38), X(0.66), Y(-0.5)); g.quadraticCurveTo(X(0.1), Y(-0.6), X(-0.62), Y(-0.48)); g.quadraticCurveTo(X(-0.86), Y(-0.36), X(-0.86), Y(0)); },
      bob: () => { g.quadraticCurveTo(X(0.92), Y(-0.1), X(0.7), Y(-0.34)); g.quadraticCurveTo(X(0.42), Y(-0.36), X(0.24), Y(-0.7)); g.quadraticCurveTo(X(-0.1), Y(-0.34), X(-0.72), Y(-0.28)); g.quadraticCurveTo(X(-0.9), Y(-0.05), X(-0.86), Y(0.3)); },
      long: () => { g.quadraticCurveTo(X(0.94), Y(-0.1), X(0.66), Y(-0.42)); g.quadraticCurveTo(X(0.3), Y(-0.5), X(0), Y(-0.8)); g.quadraticCurveTo(X(-0.3), Y(-0.5), X(-0.66), Y(-0.42)); g.quadraticCurveTo(X(-0.94), Y(-0.1), X(-0.86), Y(0.3)); },
      bun: () => { g.quadraticCurveTo(X(0.86), Y(-0.5), X(0.34), Y(-0.62)); g.quadraticCurveTo(X(-0.1), Y(-0.7), X(-0.5), Y(-0.56)); g.quadraticCurveTo(X(-0.86), Y(-0.42), X(-0.88), Y(0)); },
      combed: () => { g.quadraticCurveTo(X(0.88), Y(-0.36), X(0.7), Y(-0.5)); g.quadraticCurveTo(X(0.2), Y(-0.4), X(-0.34), Y(-0.66)); g.quadraticCurveTo(X(-0.66), Y(-0.56), X(-0.8), Y(-0.34)); g.quadraticCurveTo(X(-0.88), Y(-0.2), X(-0.86), Y(0)); },
      mane: () => { g.quadraticCurveTo(X(1.0), Y(0.2), X(0.8), Y(-0.2)); g.quadraticCurveTo(X(0.5), Y(-0.6), X(0.04), Y(-0.84)); g.quadraticCurveTo(X(-0.46), Y(-0.6), X(-0.8), Y(-0.2)); g.quadraticCurveTo(X(-1.0), Y(0.2), X(-0.86), Y(0.5)); },
      waves: () => { g.quadraticCurveTo(X(0.98), Y(0.1), X(0.78), Y(-0.16)); g.quadraticCurveTo(X(0.62), Y(-0.52), X(0.3), Y(-0.5)); g.quadraticCurveTo(X(0.02), Y(-0.44), X(-0.24), Y(-0.72)); g.quadraticCurveTo(X(-0.5), Y(-0.34), X(-0.78), Y(-0.24)); g.quadraticCurveTo(X(-0.98), Y(0.1), X(-0.86), Y(0.4)); },
      slick: () => { g.quadraticCurveTo(X(0.9), Y(-0.3), X(0.78), Y(-0.44)); g.quadraticCurveTo(X(0.6), Y(-0.66), X(0.3), Y(-0.6)); g.quadraticCurveTo(X(0.06), Y(-0.78), X(-0.2), Y(-0.62)); g.quadraticCurveTo(X(-0.56), Y(-0.66), X(-0.76), Y(-0.44)); g.quadraticCurveTo(X(-0.9), Y(-0.28), X(-0.86), Y(0)); },
      swoop: () => { g.quadraticCurveTo(X(0.86), Y(-0.4), X(0.74), Y(-0.52)); g.quadraticCurveTo(X(0.2), Y(-0.5), X(-0.42), Y(-0.72)); g.quadraticCurveTo(X(-0.8), Y(-0.5), X(-0.86), Y(0)); },
      bowl: () => { g.quadraticCurveTo(X(0.86), Y(-0.2), X(0.74), Y(-0.3)); g.quadraticCurveTo(0, Y(-0.18), X(-0.74), Y(-0.3)); g.quadraticCurveTo(X(-0.86), Y(-0.2), X(-0.86), Y(0)); },
    };
    const e = h === 'bob' || h === 'long' || h === 'mane' || h === 'waves' ? 0.5 : h === 'bowl' ? 0.16 : 0.12;
    g.save();
    if (h === 'tuft') for (const [x, a, l] of [[-0.24, -0.5, 0.3], [0.0, -0.1, 0.42], [0.24, 0.35, 0.34]]) { g.save(); g.translate(X(x), Y(-0.96)); g.rotate(a); shape(() => { g.moveTo(X(-0.13), Y(0.1)); g.quadraticCurveTo(X(-0.08), Y(-l * 0.7), X(0.08), Y(-l)); g.quadraticCurveTo(X(0.12), Y(-l * 0.4), X(0.13), Y(0.1)); g.closePath(); }, col); g.restore(); }
    if (h === 'swoop') hair(() => { g.moveTo(X(-0.66), Y(-0.78)); g.quadraticCurveTo(X(-0.4), Y(-1.42), X(0.5), Y(-1.24)); g.quadraticCurveTo(X(1.0), Y(-1.12), X(1.02), Y(-0.6)); g.quadraticCurveTo(X(0.3), Y(-0.9), X(-0.66), Y(-0.78)); g.closePath(); });
    if (h === 'slick') { hair(() => { g.moveTo(X(-0.86), Y(-0.58)); g.bezierCurveTo(X(-1.0), Y(-1.0), X(-0.72), Y(-1.2), X(-0.5), Y(-1.18)); g.quadraticCurveTo(X(-0.4), Y(-1.4), X(-0.12), Y(-1.3)); g.quadraticCurveTo(X(0.08), Y(-1.5), X(0.34), Y(-1.3)); g.quadraticCurveTo(X(0.66), Y(-1.36), X(0.74), Y(-1.08)); g.bezierCurveTo(X(1.0), Y(-1.0), X(1.0), Y(-0.7), X(0.86), Y(-0.56)); g.quadraticCurveTo(0, Y(-0.8), X(-0.86), Y(-0.58)); g.closePath(); }); for (const x of [-0.5, -0.12, 0.32]) { g.beginPath(); g.moveTo(X(x), Y(-1.16)); g.quadraticCurveTo(X(x + 0.12), Y(-0.98), X(x + 0.06), Y(-0.76)); ink(0.007, lite); } }
    if (h === 'combed') { hair(() => { g.moveTo(X(-0.62), Y(-0.6)); g.bezierCurveTo(X(-0.7), Y(-1.12), X(-0.2), Y(-1.36), X(0.3), Y(-1.3)); g.quadraticCurveTo(X(0.86), Y(-1.24), X(1.12), Y(-0.98)); g.quadraticCurveTo(X(0.98), Y(-0.94), X(0.92), Y(-0.86)); g.quadraticCurveTo(X(1.1), Y(-0.72), X(1.08), Y(-0.52)); g.bezierCurveTo(X(0.7), Y(-0.74), X(0.1), Y(-0.42), X(-0.62), Y(-0.6)); g.closePath(); }); for (const [a, b] of [[-0.42, -0.74], [-0.24, -0.92], [0.0, -1.08]]) { g.beginPath(); g.moveTo(X(a), Y(b)); g.quadraticCurveTo(X(a + 0.5), Y(b - 0.06), X(a + 1.0), Y(b - 0.04)); ink(0.006, mix(col, -0.38)); } }
    if (h === 'waves') { hair(() => { g.moveTo(X(-0.3), Y(-0.94)); g.bezierCurveTo(X(-0.1), Y(-1.34), X(0.72), Y(-1.3), X(0.92), Y(-0.7)); g.bezierCurveTo(X(0.98), Y(-0.36), X(0.62), Y(-0.3), X(0.5), Y(-0.54)); g.quadraticCurveTo(X(0.1), Y(-0.9), X(-0.3), Y(-0.94)); g.closePath(); }); g.beginPath(); g.arc(X(0.66), Y(-0.64), X(0.15), 0.4, 4.8); ink(0.007, mix(col, -0.45)); }
    if (side) { const lo = h === 'mane' || h === 'waves' ? 1.0 : h === 'bob' || h === 'long' ? 0.8 : h === 'bowl' ? 0.3 : 0.5;   // profile: crown + back of the head, a short sideburn, the face stays clear
      hair(() => { g.moveTo(X(0.8), Y(-0.62)); g.quadraticCurveTo(X(0.3), Y(-0.42), X(0.02), Y(-0.44)); g.lineTo(X(-0.08), Y(0.12)); g.lineTo(X(-0.28), Y(0.14)); g.quadraticCurveTo(X(-0.4), Y(lo * 0.7), X(-0.74), Y(lo)); g.quadraticCurveTo(X(-1.06), Y(0.3), X(-1.05), Y(-0.12)); g.ellipse(0, Y(-0.12), X(1.05), Y(0.96), 0, Math.PI, Math.PI * 1.8); g.closePath(); }); }
    else hair(cap(e, e, LN[h]));
    if (!side && h !== 'bowl' && h !== 'tuft' && h !== 'swoop' && h !== 'combed' && h !== 'waves' && h !== 'slick' && !R.hat) parting(R.part ?? (h === 'bob' ? 0.2 : h === 'long' ? -0.03 : 0.18));
    g.restore();
  }
  if (h === 'mane' && !back) { for (const q of side ? [-0.45] : [-0.98, 0.98]) for (let i = 0; i < 4; i++) shape(() => g.ellipse(X(q + (i % 2 ? 0.02 : -0.02)), Y(0.42 + i * 0.2), X(0.115 - i * 0.012), Y(0.125), 0, 0, TAU), i === 3 ? C.accent : col, 0.008);
    if (!side) { g.beginPath(); g.moveTo(X(-0.93), Y(-0.36)); g.quadraticCurveTo(0, Y(-0.74), X(0.93), Y(-0.36)); ink(0.034); g.beginPath(); g.moveTo(X(-0.93), Y(-0.36)); g.quadraticCurveTo(0, Y(-0.74), X(0.93), Y(-0.36)); ink(0.018, C.accent); shape(() => { g.moveTo(0, Y(-0.7)); g.lineTo(X(0.12), Y(-0.55)); g.lineTo(0, Y(-0.4)); g.lineTo(X(-0.12), Y(-0.55)); g.closePath(); }, '#7fd4ff', 0.009); } }
  // ---- things worn on the head
  if (under) g.restore();
  if (R.hat && !['pillbox', 'captain'].includes(R.hat)) drawHat(g, R.hat, C, rx, ry, INK, OUT, back);
  if (R.hat === 'pillbox') { g.save(); g.translate(X(back ? -0.12 : 0.12), Y(-0.92)); g.rotate(back ? -0.12 : 0.12); shape(() => { g.moveTo(X(-0.52), Y(0.1)); g.lineTo(X(-0.47), Y(-0.36)); g.quadraticCurveTo(0, Y(-0.46), X(0.47), Y(-0.36)); g.lineTo(X(0.52), Y(0.1)); g.quadraticCurveTo(0, Y(0.2), X(-0.52), Y(0.1)); g.closePath(); }, C.main);
    g.beginPath(); g.moveTo(X(-0.5), Y(0.0)); g.quadraticCurveTo(0, Y(0.1), X(0.5), Y(0.0)); ink(0.02, C.accent); g.beginPath(); g.moveTo(X(-0.46), Y(-0.3)); g.quadraticCurveTo(0, Y(-0.38), X(0.46), Y(-0.3)); ink(0.011, C.accent); g.restore(); }
  if (R.hat === 'captain') { const o = side ? 0.12 : 0;
    shape(() => { g.moveTo(X(-0.96), Y(-0.66)); g.bezierCurveTo(X(-1.36), Y(-1.02), X(-1.16), Y(-1.36), X(-0.66), Y(-1.36)); g.quadraticCurveTo(0, Y(-1.52), X(0.66), Y(-1.36)); g.bezierCurveTo(X(1.16), Y(-1.36), X(1.36), Y(-1.02), X(0.96), Y(-0.66)); g.closePath(); }, '#f8f4ea'); g.beginPath(); g.moveTo(X(-1.02), Y(-0.98)); g.quadraticCurveTo(0, Y(-1.16), X(1.02), Y(-0.98)); ink(0.008, '#cfc6d6');
    shape(() => { g.moveTo(X(-0.99), Y(-0.78)); g.quadraticCurveTo(0, Y(-0.98), X(0.99), Y(-0.78)); g.lineTo(X(1.0), Y(-0.48)); g.quadraticCurveTo(0, Y(-0.68), X(-1.0), Y(-0.48)); g.closePath(); }, mix(C.main, -0.25)); g.beginPath(); g.moveTo(X(-0.98), Y(-0.54)); g.quadraticCurveTo(0, Y(-0.74), X(0.98), Y(-0.54)); ink(0.014, C.accent);
    if (!back) { shape(() => { g.moveTo(X(o - 0.8), Y(-0.55)); g.quadraticCurveTo(X(o), Y(-0.72), X(o + 0.8), Y(-0.55)); g.quadraticCurveTo(X(o + 0.6), Y(-0.3), X(o), Y(-0.28)); g.quadraticCurveTo(X(o - 0.6), Y(-0.3), X(o - 0.8), Y(-0.55)); g.closePath(); }, '#17151f'); g.beginPath(); g.moveTo(X(o - 0.5), Y(-0.46)); g.quadraticCurveTo(X(o - 0.2), Y(-0.54), X(o + 0.1), Y(-0.53)); ink(0.012, 'rgba(255,255,255,.55)');
      shape(() => g.ellipse(X(o), Y(-0.98), X(0.2), Y(0.17), 0, 0, TAU), C.accent, 0.01); g.beginPath(); g.moveTo(X(o), Y(-1.08)); g.lineTo(X(o), Y(-0.88)); g.moveTo(X(o - 0.1), Y(-0.95)); g.quadraticCurveTo(X(o), Y(-0.82), X(o + 0.1), Y(-0.95)); ink(0.01, mix(C.main, -0.3)); } }
  if (R.phones) { g.beginPath(); g.ellipse(0, Y(-0.02), X(1.13), Y(1.13), 0, Math.PI * 1.02, Math.PI * 1.98); ink(0.046); g.beginPath(); g.ellipse(0, Y(-0.02), X(1.13), Y(1.13), 0, Math.PI * 1.02, Math.PI * 1.98); ink(0.024, C.accent);
    for (const s of side ? [-0.12] : [-1.06, 1.06]) { shape(() => g.roundRect(X(s) - 0.042, Y(-0.24), 0.084, Y(0.54), 0.035), mix(C.accent, -0.12)); } }
  if (R.up3d && !back) { g.save(); g.translate(X(side ? 0.3 : 0.05), Y(-0.84)); g.rotate(-0.1);   // paper 3D glasses pushed up on the hair
    shape(() => g.roundRect(-0.165, -0.05, 0.33, 0.096, 0.016), '#f7f3ea', 0.011); for (const [s, c] of [[-1, '#e23b3b'], [1, '#2f8fe0']] as [number, string][]) shape(() => g.roundRect(s * 0.08 - 0.055, -0.032, 0.11, 0.058, 0.01), c, 0.007); g.restore(); }
}

/** 13: an iron king's mask: riveted plate, brow ridge, dark eye slots (the glow is maskEyes), a barred mouth and a five-point crown under a hood */
function mask(g: G, C: Cols, view: View, X: (v: number) => number, Y: (v: number) => number, ball: () => void, ink: (w?: number, c?: string) => void, shape: (path: () => void, fill: string, w?: number) => void) {
  const side = view === 'side', back = view === 'back', dk = '#1b1d28', br = C.accent, off = side ? 0.24 : 0;
  g.beginPath(); ball(); g.fillStyle = '#4a5062'; g.fill(); g.save(); g.beginPath(); ball(); g.clip();
  const q = g.createLinearGradient(X(-1), Y(-0.9), X(0.9), Y(0.9)); q.addColorStop(0, '#8f96ab'); q.addColorStop(0.35, '#5d6478'); q.addColorStop(1, '#2b2f3e'); g.fillStyle = q; g.fillRect(X(-2), Y(-2), X(4), Y(4));
  if (back) for (const x of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(X(x), Y(-1.1)); g.lineTo(X(x * 1.1), Y(1.1)); ink(0.01, dk); }
  else { g.translate(X(off), 0);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * 0.86), Y(-0.5)); g.quadraticCurveTo(X(s * 0.98), Y(0.2), X(s * 0.52), Y(0.94)); ink(0.02); g.beginPath(); g.moveTo(X(s * 0.86), Y(-0.5)); g.quadraticCurveTo(X(s * 0.98), Y(0.2), X(s * 0.52), Y(0.94)); ink(0.01, br);
      shape(() => { g.moveTo(X(s * 0.12), Y(0.14)); g.quadraticCurveTo(X(s * 0.3), Y(-0.24), X(s * 0.8), Y(-0.36)); g.quadraticCurveTo(X(s * 0.72), Y(0.08), X(s * 0.4), Y(0.16)); g.closePath(); }, dk, 0.012); }
    for (let i = -2; i <= 2; i++) { const t = 0.36 + Math.abs(i) * 0.05, e = 0.86 - Math.abs(i) * 0.09; shape(() => g.roundRect(X(i * 0.17 - 0.05), Y(t), X(0.1), Y(e - t), 0.01), dk, 0.007); }   // the jaw is a gate of tall slits
    shape(() => { g.moveTo(X(-0.1), Y(-0.9)); g.lineTo(X(0.1), Y(-0.9)); g.lineTo(X(0.06), Y(0.0)); g.lineTo(X(0.13), Y(0.26)); g.lineTo(0, Y(0.36)); g.lineTo(X(-0.13), Y(0.26)); g.lineTo(X(-0.06), Y(0.0)); g.closePath(); }, br, 0.01); }
  g.restore();
  // the crown grows out of the mask: a tall bronze band with five blades
  shape(() => { const n = 5, w = 0.95; g.moveTo(X(-w), Y(-0.38)); for (let i = 0; i < n; i++) { const x = -w + (2 * w * i) / n, u = 1 - Math.abs(i - 2) * 0.2; g.lineTo(X(x + 0.01 + (i ? 0 : -0.06)), Y(-0.86 + Math.abs(i - 2) * 0.07)); g.lineTo(X((x + w / n) * 1.06), Y(-1.0 - 0.56 * u)); g.lineTo(X(x + (2 * w) / n - 0.01 + (i === 4 ? 0.06 : 0)), Y(-0.86 + Math.abs(i - 2) * 0.07)); } g.lineTo(X(w), Y(-0.38)); g.quadraticCurveTo(X(0.5), Y(-0.6), X(off), Y(-0.44)); g.quadraticCurveTo(X(-0.5), Y(-0.6), X(-w), Y(-0.38)); g.closePath(); }, br);
  g.beginPath(); g.moveTo(X(-0.97), Y(-0.62)); g.quadraticCurveTo(0, Y(-0.92), X(0.97), Y(-0.62)); ink(0.008, mix(br, -0.45));
  if (!back) { shape(() => { g.moveTo(X(off), Y(-1.06)); g.lineTo(X(off + 0.13), Y(-0.82)); g.lineTo(X(off), Y(-0.56)); g.lineTo(X(off - 0.13), Y(-0.82)); g.closePath(); }, '#46e08a', 0.01); for (const x of [-0.72, -0.38, 0.38, 0.72]) { g.beginPath(); g.arc(X(x), Y(-0.7 + Math.abs(x) * 0.12), X(0.05), 0, TAU); g.fillStyle = '#fff0c0'; g.fill(); ink(0.006); } }
}
/** 14: a second, colder king: polished steel face split by one dark visor cross, cheek vents, two swept horns and a green-stone brow */
function hornMask(g: G, C: Cols, view: View, X: (v: number) => number, Y: (v: number) => number, ball: () => void, ink: (w?: number, c?: string) => void, shape: (path: () => void, fill: string, w?: number) => void) {
  const side = view === 'side', back = view === 'back', dk = '#120f1c', o = side ? 0.24 : 0, st = C.second;
  g.save(); g.beginPath(); ball(); g.clip(); const q = g.createLinearGradient(X(-1), Y(-1), X(0.9), Y(1)); q.addColorStop(0, '#f2f4fb'); q.addColorStop(0.3, st); q.addColorStop(0.62, mix(st, -0.32)); q.addColorStop(1, mix(st, -0.66)); g.fillStyle = q; g.fillRect(X(-2), Y(-2), X(4), Y(4));
  if (back) { g.beginPath(); g.moveTo(0, Y(-1)); g.lineTo(0, Y(1)); ink(0.012, dk); }
  else { for (const s of [-1, 1]) { shape(() => { g.moveTo(X(o + s * 0.06), Y(0.1)); g.quadraticCurveTo(X(o + s * 0.4), Y(0.14), X(o + s * 0.86), Y(-0.24)); g.quadraticCurveTo(X(o + s * 0.5), Y(-0.24), X(o + s * 0.06), Y(-0.1)); g.closePath(); }, dk, 0.012);
      for (let i = 0; i < 3; i++) shape(() => { g.moveTo(X(o + s * 0.34), Y(0.38 + i * 0.15)); g.lineTo(X(o + s * (0.74 - i * 0.1)), Y(0.26 + i * 0.16)); g.lineTo(X(o + s * (0.71 - i * 0.1)), Y(0.33 + i * 0.16)); g.lineTo(X(o + s * 0.34), Y(0.45 + i * 0.15)); g.closePath(); }, dk, 0.006); }
    shape(() => { g.moveTo(X(o - 0.09), Y(0.0)); g.lineTo(X(o + 0.09), Y(0.0)); g.lineTo(X(o + 0.07), Y(0.98)); g.lineTo(X(o - 0.07), Y(0.98)); g.closePath(); }, dk, 0.01); }
  g.restore(); g.beginPath(); ball(); ink();
  for (const s of [-1, 1]) { shape(() => { g.moveTo(X(s * 0.42), Y(-0.98)); g.bezierCurveTo(X(s * 0.9), Y(-1.3), X(s * 1.5), Y(-1.2), X(s * 1.3), Y(-1.86)); g.bezierCurveTo(X(s * 1.9), Y(-1.2), X(s * 1.5), Y(-0.6), X(s * 0.92), Y(-0.44)); g.closePath(); }, '#3b3350'); for (const t of [0, 1, 2]) { g.beginPath(); g.moveTo(X(s * (0.82 + t * 0.2)), Y(-1.12 - t * 0.03)); g.quadraticCurveTo(X(s * (0.98 + t * 0.19)), Y(-0.9 - t * 0.08), X(s * (1.02 + t * 0.19)), Y(-0.6 - t * 0.17)); ink(0.009, '#6c5f8c'); } }
  shape(() => { g.moveTo(X(-0.98), Y(-0.36)); g.quadraticCurveTo(X(-0.9), Y(-0.92), X(-0.3), Y(-1.0)); g.lineTo(0, Y(-1.24)); g.lineTo(X(0.3), Y(-1.0)); g.quadraticCurveTo(X(0.9), Y(-0.92), X(0.98), Y(-0.36)); g.quadraticCurveTo(X(0.5), Y(-0.66), X(o), Y(-0.34)); g.quadraticCurveTo(X(-0.5), Y(-0.66), X(-0.98), Y(-0.36)); g.closePath(); }, C.accent);
  if (!back) shape(() => { g.moveTo(X(o), Y(-0.98)); g.lineTo(X(o + 0.12), Y(-0.76)); g.lineTo(X(o), Y(-0.52)); g.lineTo(X(o - 0.12), Y(-0.76)); g.closePath(); }, '#3cf08a', 0.01);
}
/** 14: eyes of the horned mask: two green slits that lean toward the visor cross; the cross glows while he talks */
export function rcHornEyes(g: G, k: 'thin' | 'mid' | 'wide', q: number, mouth: boolean, rx: number, ry: number) {
  const h = k === 'thin' ? 0.04 : k === 'mid' ? 0.065 : 0.1; g.shadowColor = '#2cff7a'; g.shadowBlur = 18;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse((s * 0.4 + q * 0.05) * rx, -0.06 * ry, 0.17 * rx, h * ry, -s * 0.36, 0, TAU); g.fillStyle = '#4dff92'; g.fill(); g.beginPath(); g.ellipse((s * 0.4 + q * 0.07) * rx, -0.06 * ry, 0.08 * rx, h * ry * 0.55, -s * 0.36, 0, TAU); g.fillStyle = '#eafff0'; g.fill(); }
  if (mouth) { g.beginPath(); g.roundRect(-0.03 * rx, 0.4 * ry, 0.06 * rx, 0.46 * ry, 0.005); g.fillStyle = '#4dff92'; g.fill(); }
}
/** the glow in the mask's eye slots: k = 'thin' | 'mid' | 'wide', q = where it looks; mouth = the bars light up while he talks */
export function rcMaskEyes(g: G, k: 'thin' | 'mid' | 'wide', q: number, mouth: boolean, rx: number, ry: number) {
  const h = k === 'thin' ? 0.035 : k === 'mid' ? 0.06 : 0.1; g.shadowColor = '#ffb21e'; g.shadowBlur = 16;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse((s * 0.39 + q * 0.05) * rx, -0.05 * ry, 0.17 * rx, h * ry * 1.3, -s * 0.3, 0, TAU); g.fillStyle = '#ffcf4a'; g.fill(); g.beginPath(); g.ellipse((s * 0.39 + q * 0.07) * rx, -0.05 * ry, 0.08 * rx, h * ry * 0.7, -s * 0.3, 0, TAU); g.fillStyle = '#fffbe0'; g.fill(); }
  g.shadowBlur = mouth ? 14 : 0; for (let i = -2; i <= 2; i++) { g.beginPath(); if (mouth) { const t = 0.4 + Math.abs(i) * 0.05, e = 0.82 - Math.abs(i) * 0.09; g.roundRect((i * 0.17 - 0.03) * rx, t * ry, 0.06 * rx, (e - t) * ry, 0.005); g.fillStyle = '#ffcf4a'; g.fill(); } }
}
/** 13: cape or cloak hung on the shoulders; origin = hips, drawn behind the body (front view) or over it (back view) */
export function rcCape(g: G, col: string, top: number, len: number, hw: number, INK: string, OUT: number, ragged: boolean) {
  const P = () => { g.moveTo(-hw * 0.8, top); g.bezierCurveTo(-hw * 1.5, top + 0.12, -hw * 1.55, len * 0.4, -hw * 1.85, len); const n = 7; for (let i = 1; i <= n; i++) { const x0 = -hw * 1.85 + (hw * 3.7 * (i - 1)) / n, x1 = -hw * 1.85 + (hw * 3.7 * i) / n; if (ragged) { g.lineTo((x0 + x1) / 2, len - (i % 2 ? 0.055 : 0.03)); g.lineTo(x1, len); } else g.quadraticCurveTo((x0 + x1) / 2, len + 0.03, x1, len); } g.bezierCurveTo(hw * 1.55, len * 0.4, hw * 1.5, top + 0.12, hw * 0.8, top); g.closePath(); };
  g.beginPath(); P(); g.fillStyle = col; g.fill(); g.save(); g.beginPath(); P(); g.clip();
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * hw * 0.2, top); g.quadraticCurveTo(i * hw * 0.42, len * 0.4, i * hw * 0.55, len + 0.05); g.lineWidth = i % 2 ? 0.03 : 0.012; g.strokeStyle = mix(col, i % 2 ? -0.22 : 0.16); g.stroke(); }
  const v = g.createLinearGradient(0, top, 0, len); v.addColorStop(0, 'rgba(10,4,20,.4)'); v.addColorStop(0.5, 'rgba(10,4,20,0)'); v.addColorStop(1, 'rgba(10,4,20,.3)'); g.fillStyle = v; g.fillRect(-hw * 3, top, hw * 6, len - top + 0.1);
  g.restore(); g.beginPath(); P(); g.lineWidth = OUT; g.strokeStyle = INK; g.stroke();
}

export function rcBody(g: G, R: RcLook, C: Cols, view: View, P: () => void, top: number, bot: number, hw: number, INK: string, OUT: number) {
  const back = view === 'back', side = view === 'side', cx = side ? hw * 0.42 : 0, H = bot - top;
  const ink = (w = 0.0085, c = INK) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const ln = (pts: Pt[], w?: number, c?: string) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); ink(w, c); };
  const shp = (pts: Pt[], fill: string, w?: number) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = fill; g.fill(); ink(w); };
  const dot = (x: number, y: number, r: number, c: string, w = 0.005) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); ink(w); };
  const box = (x: number, y: number, w: number, h: number, c: string, r = 0.01, lw?: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); ink(lw); };
  const neck = top + 0.1;   // the head ball covers everything above this
  g.beginPath(); P(); g.fillStyle = C.main; g.fill();
  g.save(); g.beginPath(); P(); g.clip();
  const vee = (w: number, y: number, fill: string) => shp([[cx - w, top], [cx, y], [cx + w, top]], fill);
  const tie = (y1: number) => { shp([[cx - 0.02, neck], [cx + 0.02, neck], [cx + 0.013, neck + 0.028], [cx - 0.013, neck + 0.028]], C.accent, 0.006); shp([[cx - 0.013, neck + 0.028], [cx - 0.028, y1 - 0.04], [cx, y1], [cx + 0.028, y1 - 0.04], [cx + 0.013, neck + 0.028]], C.accent, 0.006); };
  const bow = () => { for (const s of [-1, 1]) shp([[cx, neck + 0.022], [cx + s * 0.052, neck - 0.008], [cx + s * 0.052, neck + 0.052]], C.accent, 0.007); dot(cx, neck + 0.022, 0.014, C.accent); };
  const trousers = (y: number) => { g.fillStyle = C.pants ?? '#2a2a34'; g.fillRect(-0.6, y, 1.2, 0.5); ln([[-0.6, y], [0.6, y]]); };
  if (R.pattern && R.pattern !== 'plain') drawPattern(g, R.pattern, C, hw, top, bot);
  drawCut(g, R.fit, C, hw, neck, INK);
  switch (R.fit) {
    case 'hoodie': {
      g.fillStyle = C.second; g.fillRect(-0.6, top + H * 0.36, 1.2, 0.075); ln([[-0.6, top + H * 0.36], [0.6, top + H * 0.36]], 0.006); ln([[-0.6, top + H * 0.36 + 0.075], [0.6, top + H * 0.36 + 0.075]], 0.006);
      g.fillStyle = mix(C.main, -0.22); g.fillRect(-0.6, bot - 0.055, 1.2, 0.1); ln([[-0.6, bot - 0.055], [0.6, bot - 0.055]], 0.007); for (let x = -0.2; x < 0.21; x += 0.026) ln([[x, bot - 0.05], [x, bot]], 0.004, 'rgba(30,14,34,.5)');
      g.beginPath(); g.ellipse(cx * 0.4, neck - 0.025, hw * 0.92, 0.075, 0, 0, TAU); g.fillStyle = mix(C.main, -0.14); g.fill(); ink();
      if (!back) { if (!side) shp([[-0.1, bot - 0.075], [-0.072, bot - 0.2], [0.072, bot - 0.2], [0.1, bot - 0.075]], mix(C.main, -0.08), 0.007);
        for (const s of [-0.035, 0.035]) { ln([[cx + s, neck + 0.03], [cx + s * 1.2, neck + 0.15]], 0.009, C.second); dot(cx + s * 1.2, neck + 0.155, 0.007, C.accent, 0.003); } }
      break; }
    case 'tee': trousers(bot - 0.09); if (!back) { g.beginPath(); g.ellipse(cx, neck - 0.02, 0.085, 0.05, 0, 0, Math.PI); g.fillStyle = C.second; g.fill(); ink(); shp([[cx, neck + 0.09], [cx + 0.02, neck + 0.14], [cx + 0.07, neck + 0.142], [cx + 0.032, neck + 0.176], [cx + 0.046, neck + 0.23], [cx, neck + 0.198], [cx - 0.046, neck + 0.23], [cx - 0.032, neck + 0.176], [cx - 0.07, neck + 0.142], [cx - 0.02, neck + 0.14]], C.accent, 0.007); } break;
    case 'waistcoat': trousers(bot - 0.1);
      if (back) { g.fillStyle = C.main; } else { vee(0.13, neck + 0.17, C.second); ln([[cx, neck + 0.17], [cx, bot - 0.1]], 0.007); for (const y of [0.22, 0.28, 0.34]) dot(cx + 0.02, neck + y, 0.011, C.accent); bow(); box(cx + (side ? -0.12 : -0.13), neck + 0.15, 0.07, 0.03, C.accent, 0.005, 0.005); }
      for (const s of [-1, 1]) ln([[s * hw, top + 0.05], [s * (hw - 0.03), bot - 0.1]], 0.012, C.accent); break;
    case 'apron': g.fillStyle = C.main; for (let y = top; y < bot; y += 0.05) ln([[-0.6, y], [0.6, y]], 0.006, mix(C.main, -0.25));
      if (back) { ln([[-0.12, top], [0.1, bot - 0.2]], 0.026, C.second); ln([[0.12, top], [-0.1, bot - 0.2]], 0.026, C.second); ln([[-0.6, bot - 0.2], [0.6, bot - 0.2]], 0.026, C.second); }
      else { const l = side ? -0.02 : -0.125, r = side ? 0.4 : 0.125; shp([[l, neck + 0.1], [r, neck + 0.1], [r + 0.06, bot - 0.17], [r + 0.06, bot + 0.05], [l - 0.06, bot + 0.05], [l - 0.06, bot - 0.17]], C.second); for (const x of side ? [cx] : [-0.105, 0.105]) { ln([[x * 1.1, top], [x, neck + 0.105]], 0.024, INK); ln([[x * 1.1, top], [x, neck + 0.105]], 0.013, C.second); dot(x, neck + 0.12, 0.012, C.accent); } box(cx - 0.06, neck + 0.2, 0.12, 0.085, mix(C.second, -0.1), 0.012, 0.007); ln([[cx + 0.025, neck + 0.215], [cx + 0.025, neck + 0.15]], 0.015, C.accent); }
      break;
    case 'labcoat': if (back) ln([[0, bot - 0.2], [0, bot]], 0.007); else { shp([[cx - 0.075, top], [cx - 0.045, bot], [cx + 0.045, bot], [cx + 0.075, top]], C.second); for (const s of side ? [1] : [-1, 1]) shp([[cx + s * 0.075, top], [cx + s * 0.15, neck + 0.05], [cx + s * 0.105, neck + 0.09], [cx + s * 0.045, neck + 0.24]], mix(C.main, -0.05), 0.007);
      box(side ? -0.03 : 0.075, neck + 0.2, 0.07, 0.07, C.main, 0.008, 0.006); ln([[side ? 0 : 0.1, neck + 0.215], [side ? 0 : 0.1, neck + 0.165]], 0.012, C.accent); } break;
    case 'suit': case 'tails': if (R.fit === 'suit') { for (let x = -0.3; x < 0.3; x += 0.045) ln([[x, top], [x, bot]], 0.004, mix(C.main, 0.22)); }
      if (back) ln([[0, neck], [0, bot]], 0.007, 'rgba(20,8,24,.6)'); else { const v = R.fit === 'suit' ? 0.22 : 0.27; vee(0.09, neck + v, C.second); if (R.fit === 'suit') tie(neck + v - 0.02); else { bow(); for (const y of [0.1, 0.16]) dot(cx, neck + y, 0.008, INK, 0.002); }
        for (const s of side ? [1] : [-1, 1]) shp([[cx + s * 0.09, top], [cx + s * 0.135, neck + 0.08], [cx + s * 0.095, neck + 0.1], [cx, neck + v]], mix(C.main, 0.1), 0.007); ln([[cx, neck + v], [cx, bot]], 0.007); dot(cx + 0.022, neck + v + 0.04, 0.011, C.accent); if (!side) ln([[0.075, neck + 0.14], [0.125, neck + 0.13]], 0.013, C.accent); }
      break;
    case 'cardigan': if (!back) { shp([[cx - 0.06, top], [cx - 0.05, bot], [cx + 0.05, bot], [cx + 0.06, top]], C.second); for (const y of [0.1, 0.19, 0.28, 0.37]) dot(cx + 0.072, neck + y, 0.011, C.accent); for (let i = -3; i <= 3; i++) dot(cx + i * 0.026, neck + 0.02 - Math.abs(i) * 0.006 + 0.012, 0.011, '#fbf4ec', 0.004); }
      for (let x = -0.24; x < 0.25; x += 0.04) if (back || Math.abs(x - cx) > 0.085) ln([[x, neck], [x * 1.05, bot]], 0.005, mix(C.main, -0.22)); break;
    case 'field': {   // 13 the soldier: quilted slate-blue jacket, one cream chevron, brass star clasp, crossed strap, red scarf
      trousers(bot - 0.085); for (const y of [0.1, 0.2, 0.3]) ln([[-0.6, neck + y], [0.6, neck + y]], 0.004, mix(C.main, -0.35)); for (const x of [-0.12, 0.12]) ln([[x, neck], [x * 1.1, bot - 0.09]], 0.004, mix(C.main, -0.35));
      const V = (y: number, w: number, c: string) => { ln([[cx - 0.32, neck + y - 0.05], [cx, neck + y + 0.05], [cx + 0.32, neck + y - 0.05]], w + 0.012); ln([[cx - 0.32, neck + y - 0.05], [cx, neck + y + 0.05], [cx + 0.32, neck + y - 0.05]], w, c); };
      V(0.13, 0.05, C.second); V(0.2, 0.018, '#c8323c');
      ln([[-hw * 1.1, neck + 0.02], [hw * 1.1, bot - 0.1]].map(([x, y]) => [back ? -x : x, y] as Pt), 0.034); ln([[-hw * 1.1, neck + 0.02], [hw * 1.1, bot - 0.1]].map(([x, y]) => [back ? -x : x, y] as Pt), 0.022, '#7a4a2a');
      g.fillStyle = '#5a3520'; g.fillRect(-0.6, bot - 0.115, 1.2, 0.04); ln([[-0.6, bot - 0.115], [0.6, bot - 0.115]], 0.006); ln([[-0.6, bot - 0.075], [0.6, bot - 0.075]], 0.006);
      if (!back) { const st: Pt[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.015 : 0.034; st.push([cx + Math.cos(a) * r, bot - 0.095 + Math.sin(a) * r]); } shp(st, C.accent, 0.006); }
      g.beginPath(); g.ellipse(cx * 0.5, neck - 0.01, hw * 0.86, 0.056, 0, 0, TAU); g.fillStyle = '#c8323c'; g.fill(); ink(); if (!back) shp([[cx + 0.03, neck + 0.02], [cx + 0.1, neck + 0.02], [cx + 0.11, neck + 0.15], [cx + 0.075, neck + 0.12], [cx + 0.045, neck + 0.155]], '#a8242e', 0.007); break; }
    case 'storm': {   // 13 the thunder god: dark bronze scale coat, knot-work discs, wide belt, wolf fur collar
      for (let y = 0, r = 0; y < H; y += 0.036, r++) for (let x = -0.3 + (r % 2) * 0.022; x < 0.3; x += 0.044) { g.beginPath(); g.arc(x, top + y, 0.024, 0, Math.PI); g.fillStyle = r % 2 ? mix(C.main, 0.1) : C.main; g.fill(); ink(0.004, mix(C.main, -0.45)); }
      if (!back) for (const [x, y, r] of (side ? [[cx, 0.16, 0.044]] : [[-0.07, 0.14, 0.043], [0.07, 0.14, 0.043], [0, 0.235, 0.034]]) as [number, number, number][]) { dot(x, neck + y, r, C.accent, 0.008); g.beginPath(); g.arc(x, neck + y, r * 0.6, 0, TAU); ink(0.006, mix(C.accent, -0.45)); dot(x, neck + y, r * 0.24, '#7fd4ff', 0.004); }
      g.fillStyle = C.second; g.fillRect(-0.6, bot - 0.13, 1.2, 0.07); ln([[-0.6, bot - 0.13], [0.6, bot - 0.13]], 0.008); ln([[-0.6, bot - 0.06], [0.6, bot - 0.06]], 0.008); if (!back) box(cx - 0.045, bot - 0.142, 0.09, 0.094, C.accent, 0.014, 0.008);
      for (let i = -6; i <= 6; i++) { const x = i * hw * 0.17; shp([[x - 0.034, neck - 0.05], [x + 0.034, neck - 0.05], [x + 0.012, neck + 0.045 + 0.018 * (i % 2)]], i % 2 ? '#8b7a6c' : '#6c5d54', 0.006); } break; }
    case 'dread': {   // 13 the iron king: hooded green tabard over plate, bronze chain, belt with a round seal
      const pl = '#6c7486'; g.fillStyle = pl; g.fillRect(-0.6, top, 1.2, H + 0.1); for (const y of [0.12, 0.2, 0.28, 0.36]) ln([[-0.6, neck + y - 0.02], [0, neck + y + 0.012], [0.6, neck + y - 0.02]], 0.006, '#363c4b');
      const w = back ? 0.4 : side ? 0.12 : 0.085; shp([[cx - w * 0.8, top], [cx + w * 0.8, top], [cx + w * 1.25, bot + 0.1], [cx - w * 1.25, bot + 0.1]], C.main, 0.009); for (const s of [-0.6, 0.6]) ln([[cx + w * s, neck], [cx + w * s * 1.5, bot]], 0.006, mix(C.main, -0.35));
      g.fillStyle = '#2a2018'; g.fillRect(-0.6, bot - 0.15, 1.2, 0.055); ln([[-0.6, bot - 0.15], [0.6, bot - 0.15]], 0.007); ln([[-0.6, bot - 0.095], [0.6, bot - 0.095]], 0.007);
      if (!back) { dot(cx, bot - 0.122, 0.044, C.accent, 0.008); dot(cx, bot - 0.122, 0.018, '#46e08a', 0.005); for (let i = -4; i <= 4; i++) dot(cx + i * 0.036, neck + 0.075 - Math.abs(i) * 0.013, 0.0145, C.accent, 0.005); for (const s of side ? [1] : [-1, 1]) dot(cx + s * 0.15, neck + 0.02, 0.03, C.accent, 0.008); } break; }
    case 'dress': {   // 13: 1940s tea dress, white collar, belt, small dots
      for (let y = neck, r = 0; y < bot; y += 0.042, r++) for (let x = -0.3 + (r % 2) * 0.024; x < 0.3; x += 0.048) { g.beginPath(); g.arc(x, y, 0.0065, 0, TAU); g.fillStyle = C.second; g.fill(); }
      g.fillStyle = C.accent; g.fillRect(-0.6, bot - 0.2, 1.2, 0.036); ln([[-0.6, bot - 0.2], [0.6, bot - 0.2]], 0.006); ln([[-0.6, bot - 0.164], [0.6, bot - 0.164]], 0.006);
      if (!back) { for (const s of [-1, 1]) shp([[cx, neck + 0.05], [cx + s * 0.03, neck - 0.04], [cx + s * 0.13, neck - 0.02], [cx + s * 0.1, neck + 0.06]], '#fbf6ec', 0.007); for (const y of [0.09, 0.14, 0.19]) dot(cx, neck + y, 0.009, '#fbf6ec', 0.004); box(cx - 0.025, bot - 0.205, 0.05, 0.046, '#f0c04a', 0.008, 0.006); } break; }
    case 'knit': {   // 13: argyle knitted vest over a shirt, knitted hem
      trousers(bot - 0.06); for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const x = cx + i * 0.088 + (r % 2) * 0.044, y = neck + 0.08 + r * 0.095; shp([[x, y - 0.052], [x + 0.036, y], [x, y + 0.052], [x - 0.036, y]], r % 2 ? C.accent : mix(C.main, -0.25), 0.004); }
      g.fillStyle = mix(C.main, -0.2); g.fillRect(-0.6, bot - 0.1, 1.2, 0.045); for (let x = -0.24; x < 0.25; x += 0.02) ln([[x, bot - 0.098], [x, bot - 0.058]], 0.0035, 'rgba(30,14,34,.5)'); if (!back) { vee(0.085, neck + 0.12, C.second); bow(); } break; }
    case 'flight': {   // 14 the Stark who ran: padded flight suit, crossed harness, neck ring, empty chest socket
      for (const y of [0.13, 0.21, 0.29, 0.37]) ln([[-0.6, neck + y], [0, neck + y + 0.012], [0.6, neck + y]], 0.005, mix(C.main, -0.3)); if (!back) ln([[cx, neck], [cx, bot]], 0.012, mix(C.main, -0.42));
      for (const s of side ? [1] : [-1, 1]) { const S: Pt[] = side ? [[0.1, top], [0.0, bot]] : [[s * hw * 0.62, top], [s * hw * 0.5, bot]]; ln(S, 0.036); ln(S, 0.024, C.second); }
      const y0 = neck + 0.17; ln([[-0.6, y0], [0.6, y0]], 0.034); ln([[-0.6, y0], [0.6, y0]], 0.022, C.second); g.fillStyle = mix(C.main, -0.35); g.fillRect(-0.6, bot - 0.1, 1.2, 0.034); ln([[-0.6, bot - 0.1], [0.6, bot - 0.1]], 0.006); ln([[-0.6, bot - 0.066], [0.6, bot - 0.066]], 0.006);
      if (!back) { dot(cx, y0, 0.05, '#c9ced8', 0.009); dot(cx, y0, 0.032, '#23202e', 0.006); for (const a of [0.8, 2.4, 4.0, 5.5]) dot(cx + Math.cos(a) * 0.041, y0 + Math.sin(a) * 0.041, 0.005, '#6a6f80', 0.002); if (!side) { box(0.062, bot - 0.2, 0.085, 0.07, mix(C.main, 0.1), 0.012, 0.007); ln([[0.062, bot - 0.182], [0.147, bot - 0.182]], 0.006); box(-0.14, bot - 0.19, 0.06, 0.03, C.accent, 0.006, 0.006); } }
      g.beginPath(); g.ellipse(cx * 0.5, neck - 0.006, hw * 0.9, 0.05, 0, 0, TAU); g.fillStyle = '#d4d8e2'; g.fill(); ink(); g.beginPath(); g.ellipse(cx * 0.5, neck - 0.012, hw * 0.74, 0.034, 0, 0, TAU); g.fillStyle = C.accent; g.fill(); ink(0.006); break; }
    case 'armor': {   // 14 home-made hero armour: big rounded chest plates, a six-sided power light, ribbed waist (our own design)
      g.fillStyle = mix(C.main, -0.45); g.fillRect(-0.6, top, 1.2, H + 0.1); for (let y = neck + 0.23; y < bot - 0.06; y += 0.036) ln([[-0.6, y], [0, y + 0.012], [0.6, y]], 0.016, mix(C.second, -0.25));
      for (const s of side ? [1] : [-1, 1]) { g.beginPath(); g.moveTo(cx, neck + 0.02); g.quadraticCurveTo(cx + s * 0.1, neck - 0.03, cx + s * 0.26, neck - 0.01); g.lineTo(cx + s * 0.26, neck + 0.16); g.quadraticCurveTo(cx + s * 0.13, neck + 0.26, cx, neck + 0.2); g.closePath(); g.fillStyle = C.main; g.fill(); ink(0.01); g.beginPath(); g.moveTo(cx + s * 0.07, neck + 0.03); g.quadraticCurveTo(cx + s * 0.13, neck + 0.12, cx + s * 0.2, neck + 0.15); ink(0.012, C.second); }
      shp([[-0.6, bot - 0.09], [cx, bot - 0.05], [0.6, bot - 0.09], [0.6, bot + 0.1], [-0.6, bot + 0.1]], C.main, 0.009); if (!back) shp([[cx - 0.05, bot - 0.1], [cx + 0.05, bot - 0.1], [cx + 0.03, bot - 0.03], [cx - 0.03, bot - 0.03]], C.second, 0.007);
      const hexa = (r: number): Pt[] => Array.from({length: 6}, (_, i) => [cx + Math.cos(i * Math.PI / 3) * r, neck + 0.115 + Math.sin(i * Math.PI / 3) * r]); if (!back) { shp(hexa(0.056), C.second, 0.009); g.save(); g.shadowColor = C.accent; g.shadowBlur = 26; shp(hexa(0.036), C.accent, 0.004); g.restore(); shp(hexa(0.018), '#ffffff', 0.001); } else { shp([[-0.06, neck + 0.04], [0.06, neck + 0.04], [0.04, neck + 0.2], [-0.04, neck + 0.2]], C.second, 0.008); }
      g.beginPath(); g.ellipse(cx * 0.5, neck - 0.01, hw * 0.88, 0.05, 0, 0, TAU); g.fillStyle = C.second; g.fill(); ink(); break; }
    case 'navy': {   // 14 ship's captain: double-breasted coat, brass buttons, fringed shoulders, white shirt and tie
      if (back) { ln([[0, neck], [0, bot]], 0.007, 'rgba(10,6,24,.6)'); for (const x of [-0.05, 0.05]) dot(x, bot - 0.15, 0.012, C.accent); }
      else { vee(0.085, neck + 0.13, C.second); tie(neck + 0.12); for (const s of side ? [1] : [-1, 1]) shp([[cx + s * 0.085, top], [cx + s * 0.15, neck + 0.05], [cx + s * 0.1, neck + 0.09], [cx, neck + 0.14]], mix(C.main, 0.14), 0.007); ln([[cx + 0.012, neck + 0.14], [cx + 0.02, bot]], 0.007); for (const y of [0.18, 0.255, 0.33]) for (const x of side ? [0.05] : [-0.058, 0.066]) dot(cx + x, neck + y, 0.0145, C.accent, 0.006); }
      for (const s of [-1, 1]) { const x = s * hw * 0.84; g.beginPath(); g.ellipse(x, neck - 0.004, 0.066, 0.03, s * 0.3, 0, TAU); g.fillStyle = C.accent; g.fill(); ink(0.007); for (let i = -2; i <= 2; i++) ln([[x + i * 0.022, neck + 0.02], [x + i * 0.023, neck + 0.058]], 0.012, mix(C.accent, -0.12)); }
      ln([[-0.6, bot - 0.05], [0.6, bot - 0.05]], 0.012, C.accent); break; }
    case 'robe': for (const x of [-0.15, -0.09, 0.09, 0.15]) ln([[x * 0.7, neck + 0.12], [x * 1.25, bot]], 0.007, mix(C.main, -0.35));
      if (back) shp([[-0.14, top], [-0.13, neck + 0.1], [0, neck + 0.2], [0.13, neck + 0.1], [0.14, top]], C.second); else { for (const s of side ? [1] : [-1, 1]) shp([[cx + s * 0.13, top], [cx + s * 0.085, neck + 0.3], [cx + s * 0.055, neck + 0.36], [cx + s * 0.02, neck + 0.32], [cx + s * 0.012, neck + 0.05]], C.accent, 0.007);
        for (const s of [-1, 1]) shp([[cx, neck - 0.02], [cx + s * 0.1, neck - 0.03], [cx + s * 0.09, neck + 0.045], [cx + s * 0.012, neck + 0.06]], C.second, 0.007); }
      break;
  }
  if (R.wear?.length && !back) drawWear(g, R.wear, C, hw, neck, LONG.includes(R.fit), INK);
  // soft side shading + one pale sheen (no hard cel edge)
  const s = g.createLinearGradient(-hw, 0, hw, 0); s.addColorStop(0, 'rgba(24,8,32,.36)'); s.addColorStop(0.24, 'rgba(24,8,32,.04)'); s.addColorStop(0.36, 'rgba(255,255,255,.13)'); s.addColorStop(0.55, 'rgba(24,8,32,0)'); s.addColorStop(1, 'rgba(24,8,32,.46)');
  g.fillStyle = s; g.fillRect(-hw * 2, top, hw * 4, H + 0.1);
  const v = g.createLinearGradient(0, top, 0, bot); v.addColorStop(0, 'rgba(24,8,32,.3)'); v.addColorStop(0.3, 'rgba(24,8,32,0)'); v.addColorStop(0.75, 'rgba(24,8,32,0)'); v.addColorStop(1, 'rgba(24,8,32,.26)'); g.fillStyle = v; g.fillRect(-hw * 2, top, hw * 4, H + 0.1);
  g.restore(); g.beginPath(); P(); ink(OUT * 1.05);
}

/** face extras (anchor = head centre): only glasses and moustaches - RC faces have no nose, blush or freckles */
export function rcAcc(g: G, R: RcLook, C: Cols, INK: string, EX: number) {
  const ink = (w: number, c = INK) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  if (R.beard === 'stubble') for (let i = 0; i < 64; i++) { const a = 0.32 + (i / 63) * 2.5, r = 0.72 + ((i * 7) % 5) * 0.055, x = Math.cos(a) * 0.205 * r, y = Math.sin(a) * 0.2 * r + 0.015; if (Math.hypot(x / 0.075, (y - 0.112) / 0.04) < 1) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 0.012, y + 0.013); ink(0.0055, '#b98a55'); }
  if (R.beard === 'full') { const P = () => { g.moveTo(-0.25, -0.03); g.quadraticCurveTo(-0.26, 0.17, -0.14, 0.24); g.quadraticCurveTo(-0.07, 0.25, 0, 0.32); g.quadraticCurveTo(0.07, 0.25, 0.14, 0.24); g.quadraticCurveTo(0.26, 0.17, 0.25, -0.03); g.quadraticCurveTo(0.17, 0.07, 0.08, 0.05); g.quadraticCurveTo(0.03, 0.035, 0, 0.055); g.quadraticCurveTo(-0.03, 0.035, -0.08, 0.05); g.quadraticCurveTo(-0.17, 0.07, -0.25, -0.03); g.closePath(); g.moveTo(0.058, 0.112); g.ellipse(0, 0.112, 0.058, 0.032, 0, 0, TAU, true); };
    g.beginPath(); P(); g.fillStyle = C.hair; g.fill('evenodd'); ink(0.009); for (const s of [-1, 1]) for (const [a, b] of [[0.17, 0.09], [0.12, 0.14], [0.07, 0.165]]) { g.beginPath(); g.moveTo(s * a, b); g.quadraticCurveTo(s * a * 0.95, b + 0.04, s * a * 0.62, b + 0.06); ink(0.007, mix(C.hair, 0.25)); } }
  if (R.beard === 'goatee') { const P = () => { g.moveTo(-0.082, 0.082); g.quadraticCurveTo(-0.04, 0.052, 0, 0.066); g.quadraticCurveTo(0.04, 0.052, 0.082, 0.082); g.lineTo(0.074, 0.15); g.quadraticCurveTo(0.05, 0.196, 0, 0.206); g.quadraticCurveTo(-0.05, 0.196, -0.074, 0.15); g.closePath(); g.moveTo(0.057, 0.112); g.ellipse(0, 0.112, 0.057, 0.03, 0, 0, TAU, true); };   // 14: trimmed beard ring around the mouth
    g.beginPath(); P(); g.fillStyle = C.hair; g.fill('evenodd'); ink(0.007); }
  if (R.stache === 'thin') { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 0.012, 0.074); g.quadraticCurveTo(s * 0.035, 0.066, s * 0.062, 0.086); } g.lineCap = 'round'; ink(0.013, mix(C.hair, -0.45)); }   // pencil moustache: two short strokes, clear of the mouth
  else if (R.stache) { const w = R.stache === 'walrus' ? 0.115 : 0.07, d = R.stache === 'walrus' ? 0.062 : 0.022;
    g.beginPath(); g.moveTo(0, 0.062); g.bezierCurveTo(-w * 0.4, 0.04, -w * 0.9, 0.06, -w, 0.062 + d); g.bezierCurveTo(-w * 0.6, 0.07 + d * 0.7, -w * 0.3, 0.07 + d * 0.6, 0, 0.075 + d * 0.3); g.bezierCurveTo(w * 0.3, 0.07 + d * 0.6, w * 0.6, 0.07 + d * 0.7, w, 0.062 + d); g.bezierCurveTo(w * 0.9, 0.06, w * 0.4, 0.04, 0, 0.062); g.closePath(); g.fillStyle = C.hair; g.fill(); ink(0.009);
    if (R.stache === 'walrus') for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.015, 0.068); g.quadraticCurveTo(s * w * 0.5, 0.062, s * w * 0.82, 0.062 + d * 0.7); ink(0.006, mix(C.hair, -0.3)); } }
  if (R.specs === 'shades') for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * EX - 0.066, -0.042, 0.132, 0.086, [0.018, 0.018, 0.04, 0.04]); g.fillStyle = INK; g.fill(); g.beginPath(); g.moveTo(s * EX - 0.04, 0.012); g.lineTo(s * EX - 0.012, -0.026); ink(0.009, 'rgba(255,255,255,.6)'); }
  else if (R.specs) { for (const s of [-1, 1]) { g.beginPath(); if (R.specs === 'round') g.arc(s * EX, 0.002, 0.066, 0, TAU); else g.roundRect(s * EX - 0.064, -0.045, 0.128, 0.095, 0.02); g.fillStyle = 'rgba(190,226,255,.22)'; g.fill(); ink(0.013); } }
  if (R.specs) { g.beginPath(); g.moveTo(-0.012, -0.006); g.lineTo(0.012, -0.006); ink(0.013); }
}
