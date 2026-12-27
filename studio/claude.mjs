// Claude inside the app: writes the script, plans the shots, writes the posting kit and learns the channel. memory.md goes with every request.
import {spawn} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {O, KIT, ITEMS} from './project.mjs';
const S = {type: 'string'}, en = (o) => ({type: 'string', enum: Array.isArray(o) ? o : Object.keys(o)}), list = (items, description) => ({type: 'array', items, ...(description && {description})});
const obj = (properties) => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
const pair = list(S, 'exactly two strings'), hex = {type: 'string', description: 'colour as #rrggbb'};
const n = {type: 'number'}, TOPIC_FREE = {beach: O.scene.beach, sea: O.scene.sea, space: O.scene.space};   // the other ready places belong to superhero stories; Claude designs its own instead
const PLACES = list(obj({name: {type: 'string', description: 'what the place is, 2 to 4 words'}, kind: en(O.kind), wall: en(O.surface), wallCol: hex, floor: en(O.surface), floorCol: hex, trim: {type: 'string', description: 'colour of beams, frames, columns and curtains as #rrggbb'}, back: en(O.back), old: {type: 'boolean', description: 'true for a forgotten, dusty or very old place: the app hangs cobwebs and a spider in it'}, sky: en(O.sky), far: en(O.far), lamp: {type: 'string', description: 'colour of the lamp light as #rrggbb, warm or cool but pale'},
  items: list(obj({what: en(ITEMS), spot: en(O.spot)}), '2 to 6 pieces of furniture, each spot at most once'), object: obj({name: S, sameAs: {type: 'integer', description: '0 for a new object; 1 to 8 when this is the same thing as in that place: then leave parts empty and its parts are reused'}, height: {type: 'number', description: 'height in metres, 0.6 to 2.6; people are 1.7 tall, and a giant thing is 2.2 or more'}, focus: {type: 'integer', description: 'index in parts, from 0, of the detail the camera goes very close to'}, loose: {type: 'integer', description: 'index in parts of the separate small part that can fall off when a line has move drop, such as a ball, a coin or a drop; otherwise the same as focus'}, stand: {type: 'boolean', description: 'true puts a small thing (under 1.4 m) on a stand; false for anything that stands on the ground itself, such as a campfire, a desk, a cart or a machine'}, parts: list(obj({shape: en(O.shape), x: n, y: n, z: n, w: n, h: n, d: n, rx: n, ry: n, rz: n, col: hex, look: en(O.finish), copies: {type: 'integer'}}), '0 to 60 parts; empty when the place needs no main object')})}), '5 to 8 places designed for this story');
const PLACE_GUIDE = `Design the places from the story itself: its country, century, trade and mood. A story about ancient China happens in a court hall and a hill hut, one about a bank happens in a bank. Never use superhero, laboratory or spaceship looks unless the story is about that. Each place gets a different colour world, and rooms need walls clearly darker or lighter than the characters' clothes. lines[].scene uses p1 for the first place in places, p2 for the second and so on.
Surfaces: ${JSON.stringify(O.surface)}
Backs: ${JSON.stringify(O.back)}
far is the view behind an outdoor place or in a window. "old city" has curved East Asian roofs, "village" has pointed roofs.
Furniture (choose only what belongs in that time and country): ${JSON.stringify(Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v[0]])))}. Ceiling pieces go only in spot ceiling, indoors; small things stand on their own little table.
object is the thing the story is about, standing in the middle at the back: model it so realistically that a viewer takes it for a scan of the real thing. Give the most important place 30 to 55 parts and any other object 15 to 30: true proportions, then the construction a real one has (rims, lips, rings, bands, handles, hinges, bolts, feet, seams, joints, grooves, cords, labels, buttons), thin parts as thin as in reality, and small irregular things such as chips or crumbs. Never leave a big smooth surface without bands or fittings. Stack several cylinders, rings and cones of different widths for a turned profile. look gives a real surface with wear: engraved is old bronze with carved pattern bands (for the body of precious metal things), metal is dented and scratched, wood has grain, stone has pits and veins, matt is worn paint, clay or crust, shiny is lacquer or glazed ceramic, cloth is woven. Animals and other things with a front look outward to +z, toward the viewer. Use muted real-world colours and several slightly different ones, not one flat colour. Use it in every place where it is physically present, with sameAs, never by writing its parts twice. All places together have at most 130 parts. Units are metres; x is right, y is up from its foot, z is toward the viewer; x, y, z is the middle of the part, w, h, d its full size, rx, ry, rz degrees. ring lies flat like a hoop, dome is a half ball with its flat side down, vase is a round-bellied jar with a neck, dragon is a finished dragon head and neck with open jaws looking toward the viewer, frog is a finished sitting frog with its mouth open upward (give both a real size, 0.4 or more, and copies when there are several; never build them from simple shapes), rock is a natural broken stone (look stone), flame is a finished fire of many tongues (orange col, one part is enough for a campfire). copies repeats a part evenly around the object's upright middle axis: put the part at the front (z positive) and set copies to 8 for eight dragons around a jar; otherwise copies is 1. With stand true the app adds a stand, so never build a table, stand or floor under it: a glass of water is just a big glass. Parts must touch each other, nothing floats. It is an original design: no logos and no famous film object.`;
/** an object that is the same thing as in another place gets that place's parts */
export const reuse = (places) => places.map((q) => { const o = q.object, from = places[(o?.sameAs ?? 0) - 1]?.object; return o && !o.parts?.length && from?.parts?.length ? {...q, object: {...from, name: o.name || from.name, height: o.height}} : q; });
const STORY_GUIDE = `Tell it with pictures. No titles, stamps, labels or fact boxes ever lie over the picture, so every line must be understood from what happens in the place: who does what, how others react, what the object does. If a line says somebody was laughed at, show two people laughing (expr laugh) beside the hero; if it says nobody noticed, show someone asleep (expr asleep); if something fell, make it fall.
move is the main object's own action in that line and starts a third into it, so the first view must show the object: drop lets its loose part fall and land with dust, shake is an earthquake, a running machine or a blow, spin turns it slowly, rise brings it up into place at a reveal. Use one on every line where the narration says the object does something; none otherwise.
fx are the living details of the air: ${JSON.stringify(O.fx)}. Birds come by themselves in open air by day. Give most lines one or two that belong to the season, weather and place (leaves in autumn, embers by a forge, steam over hot food, papers in an office in chaos, fog at dawn), steady while the story stays in one moment.
Faces already bring their signs with them: worried and tired sweat, laugh cries tears of laughter, cry weeps, furious goes red with steam from the ears, asleep floats Zs, surprised and the act eureka burst lines. Use these strong ones at the peaks, on more than half of the lines with people, and give people in one picture different faces.
sign is a real thing standing at the left of the place with short words on it: ${JSON.stringify(O.sign)}. Use at most 2 in the whole video, only for a name, date, number or notice that people of that time could really have written there (a newspaper only after newspapers existed, a road sign only on a road), never the words of the caption and never a comment such as THEORY. The camera sign looks at it from close by; it needs a designed place.`;
const CAST_GUIDE = `Design every character for this story: its country, century, season, class and trade must be readable from the clothes alone, with the sound off. Decide first who this person is, then choose the cut, headgear, pattern, build and what they carry. Cuts: crossrobe is an East Asian robe with wide sleeves and a broad belt; robe a plain long robe; tunic an ancient or medieval belted tunic; wrap a short peasant or craftsman's crossed jacket; toga Roman or Greek; plate armour of small plates; gown a laced dress with a full skirt; longcoat an 18th or 19th century frock coat; tails and waistcoat Victorian; uniform a guard, soldier, railwayman or officer; navy a ship's officer; field a quilted soldier's jacket; overalls a farmer or mechanic; jacket, hoodie, tee, knit, cardigan modern; labcoat, apron, suit, dress, flight as named.
Headgear: scholar is a Chinese official's black winged cap, emperor a crown board with bead strings, topknot a hair bun with a pin, strawcone an East Asian farmer's hat, plumed a Greek or Roman helmet, warhelm an Asian or medieval soldier's helmet, spiked an old European army helmet; pillbox a hotel or 20th century cap and tophat, bowler, fedora, flatcap, ballcap and beanie never older than their time; the others as named. Most people before 1950 wore something on the head: leave hat none for at most two of the cast. hatCol is its colour.
wear adds what tells the job (belt has a metal buckle and suits Europe and later times, sash is the cloth one for Asia and antiquity): pouch and strap for travellers, medals and badge for officials, fur in the cold, patches for the poor, shoulders for warriors, nametag for shop staff, pendant for the rich. size is the build; use at least three different ones, and child only for a child. Make each silhouette and colour different from the others and from the walls: never two of the same cut and hat unless they are soldiers or guards of one side, who then match on purpose. second is the shirt, lining or collar, accent the belt, trim and cape. Give even people seen once their own design, and use everyone in cast.`;
const KINDS = {
  script: {schema: obj({title: S, mood: en(O.mood), lines: list(S, 'the narration, one sentence or beat per item'), covers: list(pair, 'two covers, each [small line, big line], under 16 characters a line'), facts: list(S, 'every factual claim in the script that the user must check, with how sure you are')}),
    ask: (p) => `Write a new short.\nTopic: ${p.topic || p.title}\n\nAbout 125-150 words in 8-14 lines, 45-55 seconds when read. Tell it as a story about a person who wants something, not as a list of facts: line 1 drops us into a striking moment or a warning, in one sentence, without a year or a name. Others mock or doubt them, things go against them first, then the event proves them right. Then evidence against the expected answer, "You see," with an everyday comparison, and an ending on impact. Only state what you are sure of, and never invent events for a real person: where history is silent or it is a legend, say so in the line or in facts. List the claims in facts.${p.lines.length ? `\n\nThe current draft, to improve on:\n${p.lines.map((l) => l.text).join('\n')}` : ''}`},
  shots: {schema: obj({mood: en(O.mood), cast: list(obj({name: S, hair: en(O.hair), hairCol: hex, fit: en(O.fit), main: hex, second: hex, accent: hex, pants: hex, hat: en(O.hat), hatCol: hex, size: en(O.size), pattern: en(O.pattern), wear: list(en(O.wear), '1 to 4 things worn over the clothes'), specs: en(O.specs), beard: en(O.beard), stache: en(O.stache)}), '3 to 6 original characters'),
      signs: obj({works: pair, pod: pair}), places: PLACES, lines: list(obj({scene: en([...O.own, ...Object.keys(TOPIC_FREE)]), cam: en(O.cam), then: en(['none', ...Object.keys(O.cam)]), light: en(O.light), zoom: {type: 'number', description: 'camera zoom from 0.8 (further back) to 1.4 (tighter); 1 is normal'}, who: list(obj({c: {type: 'integer', description: 'index into cast, from 0'}, act: en(O.act), expr: en(O.expr)}), '0 to 3 people; three only in a designed place'), move: en(O.move), fx: list(en(O.fx), '0 to 3 living details'), sign: obj({kind: en(O.sign), a: {type: 'string', description: 'the main words, under 22 characters; empty without a sign'}, b: {type: 'string', description: 'a smaller second line under 34 characters, or empty'}}), sfx: en(O.sfx)}), 'one entry for every script line, same order')}),
    ask: (p) => `Plan the pictures for this script. There are ${p.lines.length} lines, so return exactly ${p.lines.length} entries in lines.\n\n${PLACE_GUIDE}\nReady places you may also use, only when the story is really there: ${JSON.stringify(TOPIC_FREE)}\nCameras: ${JSON.stringify(O.cam)}\nLight: ${JSON.stringify(O.light)}. Follow the time of day and feeling of the story, keep it steady while the story stays in one moment, and use place when nothing calls for a change. Zoom: 1 for most lines, 1.15 to 1.3 for a reveal.\nTell it like a film. The story moves: each new moment gets its own place, or the same place at another time of day, so p1 to p8 are visited in story order and an outdoor place, a night and a sunset all appear when the story allows it. then is a second view that the line cuts to halfway: give nearly every line one, different from cam, so the picture changes about every two seconds. Good pairs: wide then close, object then detail, medium then object. object shows the whole main object alone and detail shows its focus part very close, both without people: use them on every line that names it. Show reactions: three people laughing, doubting or shocked beat one person talking. In medium shots with one person it stands beside them.\n${STORY_GUIDE}\n${CAST_GUIDE}\nChange place or camera on nearly every line. Space has no people. signs are only seen in a ready place: invented names, two words each, under 9 characters a word.\n\n${p.lines.map((l, i) => `${i + 1}. ${l.text}`).join('\n')}`},
  kit: {schema: obj(Object.fromEntries(KIT.map((k) => [k, S]))),
    ask: (p) => `Write the posting kit for this finished short.\nytTitle: under 100 characters with exactly 3 hashtags. ytDescription: with exactly 11 hashtags at the end. ytTags: one comma-separated line under 500 characters. caption: for Instagram and Facebook with exactly 5 hashtags. pinned: a pinned comment that asks something. igPoll and fbPoll: question plus two options. notes: which claims are fact, theory or unchecked. If it names someone else's film or characters, the description says it is unofficial commentary with original artwork.\n\nTitle: ${p.title}\n${p.lines.map((l) => l.text).join('\n')}\n\nClaims to check: ${p.facts.join(' | ')}`},
  learn: {schema: obj({lessons: list(S, '0 to 3 lessons, one sentence each')}),
    ask: (p) => `Compare your first draft with the script the user kept. Return up to 3 lasting lessons about how this user likes scripts, not facts about this topic, and nothing the channel memory already says. An empty list is fine.\n\nYour draft:\n${p.draft}\n\nWhat the user kept:\n${p.lines.map((l) => l.text).join('\n')}`},
};
KINDS.change = {schema: obj({summary: {type: 'string', description: 'to the user, in one to three plain sentences: which lines you changed and how, and anything they asked for that you could not do here'}, covers: KINDS.script.schema.properties.covers, ...KINDS.shots.schema.properties, places: {...PLACES, description: '0 to 8 places; keep the ones there are, in the same order'},
    lines: list(obj({...KINDS.shots.schema.properties.lines.items.properties, scene: en([...Object.keys(O.scene), ...O.own])}), 'one entry for every script line, same order')}),
  ask: (p) => `The user watched their video and asks for changes. Change only what they ask for and what follows from it, and return everything else exactly as it is now. Return exactly ${p.lines.length} entries in lines.

What you can change: place, the look, furniture and main object of a designed place, camera, zoom, light, people, actions, faces, what the main object does (move), living details in the air (fx), signs in the place, sounds, characters, music mood and cover words. What you cannot: the narration (they edit it on the Script page and record again), anything that is not in the options of this format, the captions' look, and the loudness. If they ask for one of those, leave it and say so in summary. Never say something changed when it did not. There are no titles or text cards over the picture: if they ask for words, use a sign in the place.
Ready places: ${JSON.stringify(O.scene)}. Places designed for this video are p1 to p8, in the order of places below. When asked for a new or different place, design one.
${PLACE_GUIDE}
${STORY_GUIDE}
${CAST_GUIDE}
Cameras: ${JSON.stringify(O.cam)}
Light: ${JSON.stringify(O.light)}

What they ask for:
${p.request}

The lines, with the second each one starts:
${p.lines.map((l, i) => `${i + 1}. ${p.times?.[i] != null ? `[${p.times[i].toFixed(1)}s] ` : ''}${l.text}`).join('\n')}

The video now:
${JSON.stringify({covers: p.covers, mood: p.mood, cast: p.cast, signs: p.signs, places: p.places, lines: p.lines.map(({text, card, ...l}) => l)})}`};
const SYSTEM = `You are the writer and shot planner inside Faceless Studio, an app that makes narrated 9:16 animated shorts with flat 2D cut-out characters in small 3D sets.
Characters, places, signs and logos are always original designs. The narration, titles and signs may name real films and characters when discussing them, but no character on screen is, copies or closely resembles one, and scenes from films are not acted out.
Follow the channel memory the user keeps, given in <channel_memory>.`;
export const isKind = (k) => Object.hasOwn(KINDS, k);
const context = (memory) => `<channel_memory>\n${memory}\n</channel_memory>`;
export const prompt = (kind, p, memory) => `${context(memory)}\n\n${KINDS[kind].ask(p)}`;
export function parseReply(kind, text) {
  let r; try { r = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw new Error('Claude sent an incomplete answer (not JSON). Try again.'); }
  const missing = KINDS[kind].schema.required.filter((k) => !(k in r)); if (missing.length) throw new Error(`That reply is missing: ${missing.join(', ')}.`);
  return r;
}
const CONNECT = 'Claude is not signed in with your Claude plan. See “Connect Claude” on the Channel memory page.';
const BIN = path.join(os.homedir(), '.local/bin', process.platform === 'win32' ? 'claude.exe' : 'claude');
/** run the user's own Claude Code; keys and Console profiles are kept out so requests only ever use the claude.ai plan */
function cli(args, input = '', onLine) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDE)/.test(k)));
  return new Promise((ok, no) => {
    const c = spawn(BIN, args, {cwd: os.tmpdir(), env, windowsHide: true, timeout: 10 * 60e3}); let out = '', err = '', part = ''; c.stdout.setEncoding('utf8'); c.stderr.setEncoding('utf8');   // a neutral folder, so no project instructions are read
    c.stdout.on('data', (b) => { out += b; if (onLine) { const l = (part + b).split('\n'); part = l.pop(); l.forEach(onLine); } }); c.stderr.on('data', (b) => (err += b)); c.stdin.on('error', () => {});
    c.on('error', (e) => no(new Error(e.code === 'ENOENT' ? 'Claude Code is not installed on this computer. See “Connect Claude” on the Channel memory page.' : e.message)));
    c.on('close', (code, signal) => (signal ? no(new Error('Claude took too long. Try again.')) : ok({out, err, code}))); c.stdin.end(input);
  });
}
/** adds up one request's tokens from Claude Code's stream. out is a guess from the text length (about 2 letters a token, measured) until Claude sends the real count; limits = share of the plan used */
export function meter(onChange) {
  const u = {in: 0, out: 0, exact: false, limits: null}; let done = 0, chars = 0;
  const read = (x) => (x.input_tokens ?? 0) + (x.cache_creation_input_tokens ?? 0) + (x.cache_read_input_tokens ?? 0);
  return {u, line(l) {
    let r; try { r = JSON.parse(l); } catch { return; } const e = r.event ?? {}, d = e.delta ?? {};
    if (e.type === 'message_start') { u.in += read(e.message.usage); chars = 0; u.exact = false; }
    else if (e.type === 'content_block_delta') { chars += (d.partial_json ?? d.text ?? d.thinking ?? '').length; u.out = done + Math.round(chars / 2); }
    else if (e.type === 'message_delta') { done += e.usage?.output_tokens ?? 0; u.out = done; u.exact = true; }
    else if (r.type === 'rate_limit_event') { const w = r.rate_limit_info?.unifiedWindows ?? {}, one = (x) => (x?.utilization != null ? {used: x.utilization, resets: x.resetsAt * 1000} : null); u.limits = {session: one(w.five_hour), week: one(w.seven_day)}; }
    else if (r.type === 'result') { const m = Object.values(r.modelUsage ?? {}); if (m.length) { u.in = m.reduce((n, x) => n + x.inputTokens + x.cacheReadInputTokens + x.cacheCreationInputTokens, 0); u.out = m.reduce((n, x) => n + x.outputTokens, 0); u.exact = true; } }
    else return;
    onChange?.(u);
  }};
}
/** Claude Code's --output-format json reply -> the answer, or an error the user can act on */
export function readResult({out, err}) {
  let r; try { r = JSON.parse(out); } catch { throw new Error(`Claude gave no answer. ${err.trim().slice(-300)}`); }
  if (r.is_error || !r.structured_output) {
    const m = String(r.result ?? r.subtype ?? '');
    if (/limit/i.test(m)) throw new Error(`Your Claude plan's limit is reached for now. ${m}`);
    if (/log ?in|auth/i.test(m)) throw new Error(CONNECT);
    throw new Error(`Claude could not finish this. ${m.slice(0, 300)} Try again.`);
  }
  return r.structured_output;
}
export async function ask(kind, p, memory, onUse) {
  let who = {}; try { who = JSON.parse((await cli(['auth', 'status'])).out); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  if (who.authMethod !== 'claude.ai') throw new Error(CONNECT);
  const m = meter(onUse), r = await cli(['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--json-schema', JSON.stringify(KINDS[kind].schema), '--system-prompt', SYSTEM, '--effort', 'medium', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence'], prompt(kind, p, memory), m.line);
  return parseReply(kind, JSON.stringify(readResult({...r, out: r.out.split('\n').findLast((l) => l.startsWith('{') && l.includes('"type":"result"')) ?? ''})));
}
/** put Claude's answer into the project; the caller runs clean() */
export function apply(kind, p, r) {
  if (kind === 'script') return {...p, title: p.title || r.title, mood: r.mood, covers: r.covers, facts: r.facts, draft: r.lines.join('\n'), lines: r.lines.map((text, i) => ({...p.lines[i], text}))};
  if (kind === 'shots') { if (r.lines.length !== p.lines.length) throw new Error(`Claude planned ${r.lines.length} lines but the script has ${p.lines.length}. Try again.`); return {...p, mood: r.mood, cast: r.cast, signs: r.signs, places: reuse(r.places), lines: p.lines.map((l, i) => ({...r.lines[i], text: l.text, card: l.card}))}; }
  if (kind === 'change') { if (r.lines.length !== p.lines.length) throw new Error('Claude lost count of the lines. Nothing was changed; try again.'); return {...p, covers: r.covers, mood: r.mood, cast: r.cast, signs: r.signs, places: reuse(r.places ?? p.places), lines: p.lines.map((l, i) => ({...r.lines[i], text: l.text, card: l.card}))}; }
  if (kind === 'kit') return {...p, kit: r};
  return p;
}
