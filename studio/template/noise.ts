// repeatable value noise for rock, ground and smoke
export const hash = (a: number, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const s3 = (t: number) => t * t * (3 - 2 * t);
export const n2 = (x: number, y: number, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = s3(x - i), v = s3(y - j), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x: number, y: number, s = 0, o = 4) => { let v = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { v += a * n2(x * f, y * f, s + k * 7); a *= 0.5; f *= 2.1; } return v; };
export const step = (a: number, b: number, v: number) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
