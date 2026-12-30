// What a project may contain. Everything from the page or from Claude goes through clean() before it is saved or rendered.
import {readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
export const O = JSON.parse(readFileSync(new URL('./web/options.json', import.meta.url), 'utf8'));
export const ITEMS = JSON.parse(readFileSync(new URL('./template/items.json', import.meta.url), 'utf8'));   // furniture: [name, height in metres, where it goes]
const keys = (o) => (Array.isArray(o) ? o : Object.keys(o));
const pick = (v, list) => (keys(list).includes(v) ? v : keys(list)[0]);
const str = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, max);
const col = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
const arr = (v) => (Array.isArray(v) ? v : []);
export const slugOf = (t) => String(t).normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/['"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
/** the folder name of a new video; a name in another alphabet leaves too little to go by, so it gets a number too */
export const folderOf = (t) => (/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(t) ? `${slugOf(t).slice(0, 38) || 'video'}-${Date.now().toString(36)}` : slugOf(t));
/** a Hindi voice line: its words on screen are Hinglish, kept in cap */
export const isHindi = (t) => /[\u0900-\u097f]/.test(t);
export const noCap = (p) => p.lines.some((l) => isHindi(l.text) && !l.cap);
export const KIT = ['ytTitle', 'ytDescription', 'ytTags', 'caption', 'pinned', 'igPoll', 'fbPoll', 'notes'];
/** a line with a sign shows it once from close by */
const seen = (l) => (l.sign.kind !== 'none' && O.own.includes(l.scene) && ![l.cam, l.then].includes('sign') ? {...l, then: 'sign'} : l);
const num = (v, lo, hi, d) => { const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
/** which spots suit a piece of furniture */
const fits = (what, spot) => { const k = ITEMS[what][2]; return (k === 'ceiling') === (spot === 'ceiling'); };
/** the same part again in rows and columns, such as the windows of a house */
const grid = (g) => { const nx = Math.round(num(g?.nx, 1, 12, 1)), ny = Math.round(num(g?.ny, 1, 12, 1)); return nx * ny > 1 ? {grid: {nx, ny, dx: num(g.dx, -20, 20, 0), dy: num(g.dy, -20, 20, 0)}} : {}; };
function place(q, i) {
  const used = new Set(), kind = pick(q?.kind, O.kind), items = arr(q?.items).filter((x) => Object.hasOwn(ITEMS, x?.what) && O.spot.includes(x.spot) && fits(x.what, x.spot) && !(kind === 'outdoors' && x.spot === 'ceiling') && !used.has(x.spot) && used.add(x.spot)).map(({what, spot}) => ({what, spot}));
  const parts = arr(q?.object?.parts).slice(0, 60).map((t) => ({shape: pick(t?.shape, O.shape), ...Object.fromEntries(['x', 'y', 'z'].map((k) => [k, num(t?.[k], -20, 20, 0)])), ...Object.fromEntries(['w', 'h', 'd'].map((k) => [k, num(t?.[k], 0.01, 40, 0.2)])), ...Object.fromEntries(['rx', 'ry', 'rz'].map((k) => [k, num(t?.[k], -360, 360, 0)])), col: col(t?.col, '#b08040'), look: pick(t?.look, O.finish), copies: Math.round(num(t?.copies, 1, 16, 1)), ...grid(t?.grid)}));
  const land = kind === 'outdoors' ? pick(q?.land, O.land) : 'none', size = land === 'none' ? pick(q?.size, O.room) : 'room', tall = land !== 'none' ? 14 : size === 'great' ? 7 : 2.8;   // an object over 2.8 m stands there at its real size
  return {name: str(q?.name, 40) || `Place ${i + 1}`, kind, size, wall: pick(q?.wall, O.surface), wallCol: col(q?.wallCol, '#b89a7a'), floor: pick(q?.floor, O.surface), floorCol: col(q?.floorCol, '#8a6a4a'), trim: col(q?.trim, '#6a3a24'), back: pick(q?.back, O.back), land, way: kind === 'outdoors' && Object.hasOwn(O.land, q?.land) && q.land !== 'none' ? pick(q?.way, O.way) : 'none', old: q?.old === true, sky: pick(q?.sky, O.sky), far: pick(q?.far, O.far), lamp: col(q?.lamp, '#ffd8a0'), items,
    object: parts.length ? {name: str(q.object.name, 40) || 'Main object', height: num(q.object.height, 0.4, tall, 1.2), focus: Math.round(num(q.object.focus, 0, parts.length - 1, 0)), loose: Math.round(num(q.object.loose, 0, parts.length - 1, num(q.object.focus, 0, parts.length - 1, 0))), stand: q.object.stand !== false, parts} : null};
}
export function clean(p) {
  const places = arr(p.places).slice(0, 8).map(place), scenes = [...Object.keys(O.scene), ...O.own.slice(0, places.length)];
  const cast = arr(p.cast).slice(0, 6).map((c, i) => ({name: str(c.name, 40) || `Character ${i + 1}`, hair: pick(c.hair, O.hair), fit: pick(c.fit, O.fit), hat: pick(c.hat, O.hat), hatCol: col(c.hatCol, col(c.main, '#2f7a8c')), size: pick(c.size, O.size), pattern: pick(c.pattern, O.pattern), wear: [...new Set(arr(c.wear))].filter((w) => O.wear.includes(w)).slice(0, 4), specs: pick(c.specs, O.specs), beard: pick(c.beard, O.beard), stache: pick(c.stache, O.stache),
    hairCol: col(c.hairCol, '#5a3a2a'), main: col(c.main, '#2f7a8c'), second: col(c.second, '#fbf6ec'), accent: col(c.accent, '#f0b63a'), pants: col(c.pants, '#2c3350')}));
  const at = (l) => places[O.own.indexOf(pick(l.scene, scenes))], view = (l, k) => ((k === 'sky' && !(at(l) && at(l).land !== 'none')) || (k === 'way' && !(at(l) && at(l).way !== 'none')) ? 'wide' : k);   // only real land can be seen from above
  const shot = (l) => ({scene: pick(l.scene, scenes), cam: view(l, pick(l.cam, O.cam)), then: Object.hasOwn(O.cam, l.then) ? view(l, l.then) : 'none', train: at(l)?.way === 'railway' ? pick(l.train, O.train) : 'none', event: at(l) && at(l).land !== 'none' && (l.event !== 'buckle' || at(l).way === 'railway') ? pick(l.event, O.event) : 'none',
    shifts: arr(l.shifts).filter((q) => Number.isInteger(q?.part) && q.part >= 0 && q.part < (at(l)?.object?.parts.length ?? 0)).slice(0, 24).map((q) => ({part: q.part, ...Object.fromEntries(['x', 'y', 'z'].map((k) => [k, num(q[k], -20, 20, 0)])), ...Object.fromEntries(['rx', 'ry', 'rz'].map((k) => [k, num(q[k], -1080, 1080, 0)])), size: num(q.size, 0.05, 4, 1), heat: num(q.heat, 0, 1, 0), hinge: pick(q.hinge, O.hinge), loop: pick(q.loop, O.loop)})), move: pick(l.move, O.move), fx: [...new Set(arr(l.fx))].filter((k) => Object.hasOwn(O.fx, k)).slice(0, 3), light: pick(l.light, O.light), zoom: Math.min(1.4, Math.max(0.8, Number(l.zoom) || 1)), sfx: pick(l.sfx, O.sfx),
    who: arr(l.who).slice(0, 3).map((q) => ({c: Math.trunc(Number(q.c)) || 0, act: pick(q.act, O.act), expr: pick(q.expr, O.expr)})).filter((q) => q.c >= 0 && q.c < cast.length),
    sign: {kind: str(l.sign?.a, 40).trim() ? pick(l.sign.kind, O.sign) : 'none', a: str(l.sign?.a, 40), b: str(l.sign?.b, 60)}});
  const lines = arr(p.lines).slice(0, 40).map((l) => ({text: str(l.text, 400).replace(/[[\]\n]/g, ' ').replace(/\s+/g, ' ').trim(), cap: isHindi(l.text) ? str(l.cap, 400).replace(/\s+/g, ' ').trim() : '', ...shot(l),
    card: {type: pick(l.card?.type, O.card), img: /^img-[a-z0-9]+\.(png|jpg|webp)$/.test(l.card?.img) ? l.card.img : ''}})).map(seen);
  const pair = (v, a, b, n = 40) => [str(v?.[0] ?? a, n), str(v?.[1] ?? b, n)];
  return {title: str(p.title, 100), topic: str(p.topic, 1000), lang: pick(p.lang, O.lang), mood: pick(p.mood, O.mood), lines, cast, places, facts: arr(p.facts).slice(0, 20).map((x) => str(x, 300)), draft: str(p.draft, 8000),
    signs: {works: pair(p.signs?.works, 'ANVIL', 'WORKS', 14), pod: pair(p.signs?.pod, 'PAPER', 'BOAT CO.', 14)}, cover: p.cover && typeof p.cover === 'object' ? {...shot(p.cover), then: 'none', move: 'none', shifts: [], words: str(p.cover.words, 16)} : null,   // the thumbnail: one picture of its own; null until Claude has designed it
    kit: Object.fromEntries(KIT.map((k) => [k, str(p.kit?.[k], 5000)]))};
}
/** the sign that stands in the place of line i: its own, else the last one put there, else the next one */
const signOf = (lines, i) => { const has = (l) => l.scene === lines[i].scene && l.sign.kind !== 'none'; return (lines.slice(0, i + 1).findLast(has) ?? lines.slice(i).find(has))?.sign; };
/** the lines filmed in one flight with line i: they share its people and their places */
const flight = (L, i) => { let a = i, b = i; while (a && L[a - 1].scene === L[i].scene) a--; while (b + 1 < L.length && L[b + 1].scene === L[i].scene) b++; return L.slice(a, b + 1); };
/** what earlier lines in this place left moved: parts of the main object, the train, and what happened to the land */
const before = (p, i) => { const a = p.lines.slice(0, i).filter((l) => l.scene === p.lines[i].scene && (l.train !== 'none' || l.shifts.length || l.event !== 'none')).map((l) => [l.train, l.shifts, ...(l.event !== 'none' ? [l.event] : [])]); return a.length ? [a] : []; };
/** everything that changes how line i looks: a drawn picture is up to date while this stays the same */
export const shotKey = (p, i) => JSON.stringify([i, p.lines[i], flight(p.lines, i).map((l) => [l.who.map((q) => [q, p.cast[q.c]]), l.cam, l.then, l.move, l.fx, ...(l.train !== 'none' || l.shifts.length ? [l.train, l.shifts] : []), ...(l.event !== 'none' ? [l.event] : [])]), p.places?.[O.own.indexOf(p.lines[i].scene)] ?? p.signs, p.lines.slice(0, i).some((l) => l.scene === p.lines[i].scene && l.move === 'drop'), ...before(p, i), signOf(p.lines, i)], (k, v) => (((k === 'then' || k === 'land' || k === 'way' || k === 'train' || k === 'event' || k === 'loop') && v === 'none') || (k === 'size' && v === 'room') || (k === 'shifts' && !v.length) || (k === 'cap' && !v) ? undefined : v));   // pictures drawn before second views existed stay up to date
/** the project with the thumbnail's picture in place of its longest line (given the length of each line), and which line that is */
export function coverShot(p, secs) {
  const i = secs.indexOf(Math.max(...secs)), {words, ...c} = p.cover;   // nobody is caught halfway through a fall
  return {i, p: {...p, lines: p.lines.map((l, k) => (k === i ? {...l, ...c, who: c.who.map((q) => (q.act === 'fall' ? {...q, act: 'lie'} : q)), card: {type: 'none', img: ''}, cover: true} : l))}};
}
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
export const blocked = (p) => !p.lines.length ? 'Write the script first.' : p.lines.some((l) => !/[\p{L}\p{N}]/u.test(l.text)) ? `Line ${p.lines.findIndex((l) => !/[\p{L}\p{N}]/u.test(l.text)) + 1} has no words.` : p.lines.some((l) => l.card.type === 'image' && !l.card.img) ? `Line ${p.lines.findIndex((l) => l.card.type === 'image' && !l.card.img) + 1} has a picture card but no picture.` : '';
const SEAT = ['ls_boat', 'ls_cap1', 'ls_cap2', 'ls_cap3', 'ls_v1', 'ls_ran'], WHAT = {FGBLOCK: 'stands in front of what the camera shows', OCCL: 'is partly hidden behind something', CROP: 'is cut off by the edge of the picture', FLOOR: 'does not stand on the floor', CAMIN: 'the camera goes through something', CAMFACE: 'the camera comes too close to a face'};   // SEAT: same order as in template/stage.ts
/** the framing check's report in plain words: when it happens and to whom; '' when it found nothing. The full report is in work/log.txt */
export const framing = (out, cast) => { const all = [...out.matchAll(/^FAIL\s+(\w+).*?\sf(\d+)-(\d+)\s+(.*)$/gm)].map(([, kind, a, , msg]) => { const s = Math.floor(a / 30), who = cast[SEAT.findIndex((q) => msg.includes(q))]?.name; return `at ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} ${who && !kind.startsWith('CAM') ? who + ' ' : ''}${WHAT[kind] ? (who || kind.startsWith('CAM') ? '' : 'something ') + WHAT[kind] : 'something looks odd'}`; }); return all.length ? `Your video is finished. Have a look: ${[...new Set(all)].slice(0, 3).join(', and ')}. If it bothers you, ask for a change.` : ''; };
