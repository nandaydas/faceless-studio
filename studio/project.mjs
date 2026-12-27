// What a project may contain. Everything from the page or from Claude goes through clean() before it is saved or rendered.
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
export const O = JSON.parse(readFileSync(new URL('./web/options.json', import.meta.url), 'utf8'));
const keys = (o) => (Array.isArray(o) ? o : Object.keys(o));
const pick = (v, list) => (keys(list).includes(v) ? v : keys(list)[0]);
const str = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, max);
const col = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
const arr = (v) => (Array.isArray(v) ? v : []);
export const slugOf = (t) => String(t).normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/['"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
export const KIT = ['ytTitle', 'ytDescription', 'ytTags', 'caption', 'pinned', 'igPoll', 'fbPoll', 'notes'];
export function clean(p) {
  const cast = arr(p.cast).slice(0, 4).map((c, i) => ({name: str(c.name, 40) || `Character ${i + 1}`, hair: pick(c.hair, O.hair), fit: pick(c.fit, O.fit), hat: pick(c.hat, O.hat), specs: pick(c.specs, O.specs), beard: pick(c.beard, O.beard), stache: pick(c.stache, O.stache),
    hairCol: col(c.hairCol, '#5a3a2a'), main: col(c.main, '#2f7a8c'), second: col(c.second, '#fbf6ec'), accent: col(c.accent, '#f0b63a'), pants: col(c.pants, '#2c3350')}));
  const lines = arr(p.lines).slice(0, 40).map((l) => ({text: str(l.text, 400).replace(/[[\]\n]/g, ' ').replace(/\s+/g, ' ').trim(), scene: pick(l.scene, O.scene), cam: pick(l.cam, O.cam), light: pick(l.light, O.light), zoom: Math.min(1.4, Math.max(0.8, Number(l.zoom) || 1)), sfx: pick(l.sfx, O.sfx),
    who: arr(l.who).slice(0, 2).map((q) => ({c: Math.trunc(Number(q.c)) || 0, act: pick(q.act, O.act), expr: pick(q.expr, O.expr)})).filter((q) => q.c >= 0 && q.c < cast.length),
    card: {type: pick(l.card?.type, O.card), a: str(l.card?.a, 40), b: str(l.card?.b, 40), rows: arr(l.card?.rows).slice(0, 3).map((r) => [str(r?.[0], 40), str(r?.[1], 40)]).filter((r) => r[0] || r[1]), img: /^img-[a-z0-9]+\.(png|jpg|webp)$/.test(l.card?.img) ? l.card.img : ''}}));
  const pair = (v, a, b, n = 40) => [str(v?.[0] ?? a, n), str(v?.[1] ?? b, n)];
  return {title: str(p.title, 100), topic: str(p.topic, 1000), tag: str(p.tag, 20), mood: pick(p.mood, O.mood), lines, cast, facts: arr(p.facts).slice(0, 20).map((x) => str(x, 300)), draft: str(p.draft, 8000),
    signs: {works: pair(p.signs?.works, 'ANVIL', 'WORKS', 14), pod: pair(p.signs?.pod, 'PAPER', 'BOAT CO.', 14)}, covers: [pair(p.covers?.[0], 'WHO', 'DID IT?', 30), pair(p.covers?.[1], 'THE REAL', 'ANSWER', 30)],
    kit: Object.fromEntries(KIT.map((k) => [k, str(p.kit?.[k], 5000)]))};
}
/** everything that changes how line i looks: a drawn picture is up to date while this stays the same */
export const shotKey = (p, i) => JSON.stringify([i, p.lines[i], p.lines[i].who.map((q) => p.cast[q.c]), p.signs, i ? '' : p.tag]);
export const script = (p) => p.lines.map((l, i) => `[s${i + 1}] ${l.text}`).join('\n') + '\n';
/** a voice report where most script words were never heard: the recording belongs to another script */
export const otherScript = (v) => !!v?.text && v.missing.length > 0.4 * v.text.split(/\s+/).filter((w) => w && w[0] !== '[').length;
/** the newest voice file in a folder: {name, at}, or null */
export function newestAudio(folder) {
  let names; try { names = readdirSync(folder); } catch { return null; }
  return names.filter((name) => /^[^.].*\.(mp3|wav|m4a)$/i.test(name)).map((name) => ({name, at: statSync(path.join(folder, name)).mtimeMs})).sort((a, b) => b.at - a.at)[0] ?? null;
}
/** the first line (from 1) that starts at or after the end of the recording, or before the line above it; 0 = all fit */
export const lineOutside = (starts, end) => starts.findIndex((t, i) => t >= end || (i > 0 && t <= starts[i - 1])) + 1;
/** why a project can't be rendered yet ('' = it can) */
export const blocked = (p) => !p.lines.length ? 'Write the script first.' : p.lines.some((l) => !/[a-z0-9]/i.test(l.text)) ? `Line ${p.lines.findIndex((l) => !/[a-z0-9]/i.test(l.text)) + 1} has no words.` : p.lines.some((l) => l.card.type === 'image' && !l.card.img) ? `Line ${p.lines.findIndex((l) => l.card.type === 'image' && !l.card.img) + 1} has a picture card but no picture.` : '';
