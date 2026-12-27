// Claude inside the app: writes the script, plans the shots, writes the posting kit and learns the channel. memory.md goes with every request.
import {spawn} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {O, KIT} from './project.mjs';
const S = {type: 'string'}, en = (o) => ({type: 'string', enum: Array.isArray(o) ? o : Object.keys(o)}), list = (items, description) => ({type: 'array', items, ...(description && {description})});
const obj = (properties) => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
const pair = list(S, 'exactly two strings'), hex = {type: 'string', description: 'colour as #rrggbb'};
const KINDS = {
  script: {schema: obj({title: S, tag: {type: 'string', description: 'red corner label such as THEORY, SPOILERS or TRUE STORY; empty string if none is needed'}, mood: en(O.mood), lines: list(S, 'the narration, one sentence or beat per item'), covers: list(pair, 'two covers, each [small line, big line], under 16 characters a line'), facts: list(S, 'every factual claim in the script that the user must check, with how sure you are')}),
    ask: (p) => `Write a new short.\nTopic: ${p.topic || p.title}\n\nAbout 125-150 words in 8-14 lines, 45-55 seconds when read. Line 1 is a one-sentence hook. Then evidence against the expected answer, "You see," with an everyday comparison, and an ending on impact. Only state what you are sure of; list the claims in facts.${p.lines.length ? `\n\nThe current draft, to improve on:\n${p.lines.map((l) => l.text).join('\n')}` : ''}`},
  shots: {schema: obj({mood: en(O.mood), cast: list(obj({name: S, hair: en(O.hair), hairCol: hex, fit: en(O.fit), main: hex, second: hex, accent: hex, pants: hex, hat: en(O.hat), specs: en(O.specs), beard: en(O.beard), stache: en(O.stache)}), '2 to 4 original characters'),
      signs: obj({works: pair, pod: pair}), lines: list(obj({scene: en(O.scene), cam: en(O.cam), light: en(O.light), zoom: {type: 'number', description: 'camera zoom from 0.8 (further back) to 1.4 (tighter); 1 is normal'}, who: list(obj({c: {type: 'integer', description: 'index into cast, from 0'}, act: en(O.act), expr: en(O.expr)}), '0 to 2 people'), card: obj({type: en(['none', 'headline', 'stamp', 'rows']), a: S, b: S, rows: list(pair, 'up to 3 [small label, big fact]')}), sfx: en(O.sfx)}), 'one entry for every script line, same order')}),
    ask: (p) => `Plan the pictures for this script. There are ${p.lines.length} lines, so return exactly ${p.lines.length} entries in lines.\n\nPlaces: ${JSON.stringify(O.scene)}\nCameras: ${JSON.stringify(O.cam)}\nLight: ${JSON.stringify(O.light)}. Follow the time of day and feeling of the story, keep it steady while the story stays in one moment, and use place when nothing calls for a change. Zoom: 1 for most lines, 1.15 to 1.3 for a reveal.\nCards: headline uses a and b (under 18 characters each), stamp uses a (under 14), rows uses rows (big fact under 22). Line 1 needs a headline. Put a card on about half the lines, never a repeat of the caption. Change place or camera on nearly every line. Space has no people. signs.works is the workshop sign and signs.pod the sign on the pod's ship: invented names, two words each, under 9 characters a word.\n\n${p.lines.map((l, i) => `${i + 1}. ${l.text}`).join('\n')}`},
  kit: {schema: obj(Object.fromEntries(KIT.map((k) => [k, S]))),
    ask: (p) => `Write the posting kit for this finished short.\nytTitle: under 100 characters with exactly 3 hashtags. ytDescription: with exactly 11 hashtags at the end. ytTags: one comma-separated line under 500 characters. caption: for Instagram and Facebook with exactly 5 hashtags. pinned: a pinned comment that asks something. igPoll and fbPoll: question plus two options. notes: which claims are fact, theory or unchecked. If it names someone else's film or characters, the description says it is unofficial commentary with original artwork.\n\nTitle: ${p.title}\n${p.lines.map((l) => l.text).join('\n')}\n\nClaims to check: ${p.facts.join(' | ')}`},
  learn: {schema: obj({lessons: list(S, '0 to 3 lessons, one sentence each')}),
    ask: (p) => `Compare your first draft with the script the user kept. Return up to 3 lasting lessons about how this user likes scripts, not facts about this topic, and nothing the channel memory already says. An empty list is fine.\n\nYour draft:\n${p.draft}\n\nWhat the user kept:\n${p.lines.map((l) => l.text).join('\n')}`},
};
KINDS.change = {schema: obj({summary: {type: 'string', description: 'to the user, in one to three plain sentences: which lines you changed and how, and anything they asked for that you could not do here'}, tag: S, covers: KINDS.script.schema.properties.covers, ...KINDS.shots.schema.properties,
    lines: list(obj({...KINDS.shots.schema.properties.lines.items.properties, card: obj({...KINDS.shots.schema.properties.lines.items.properties.card.properties, type: en(O.card)})}), 'one entry for every script line, same order')}),
  ask: (p) => `The user watched their video and asks for changes. Change only what they ask for and what follows from it, and return everything else exactly as it is now. Return exactly ${p.lines.length} entries in lines.

What you can change: place, camera, zoom, light, people, actions, faces, text cards, sounds, characters, signs, music mood, corner label (tag) and cover words. What you cannot: the narration (they edit it on the Script page and record again), anything that is not in the options of this format, the captions' look, and the loudness. If they ask for one of those, leave it and say so in summary. Never say something changed when it did not. A card of type image keeps the user's own picture.
Places: ${JSON.stringify(O.scene)}
Cameras: ${JSON.stringify(O.cam)}
Light: ${JSON.stringify(O.light)}

What they ask for:
${p.request}

The lines, with the second each one starts:
${p.lines.map((l, i) => `${i + 1}. ${p.times?.[i] != null ? `[${p.times[i].toFixed(1)}s] ` : ''}${l.text}`).join('\n')}

The video now:
${JSON.stringify({tag: p.tag, covers: p.covers, mood: p.mood, cast: p.cast, signs: p.signs, lines: p.lines.map(({text, ...l}) => l)})}`};
const SYSTEM = `You are the writer and shot planner inside Faceless Studio, an app that makes narrated 9:16 animated shorts with flat 2D cut-out characters in small 3D sets.
Characters, places, signs and logos are always original designs. The narration, titles and cards may name real films and characters when discussing them, but no character on screen is, copies or closely resembles one, and scenes from films are not acted out.
Follow the channel memory the user keeps, given in <channel_memory>.`;
export const isKind = (k) => Object.hasOwn(KINDS, k);
const context = (memory) => `<channel_memory>\n${memory}\n</channel_memory>`;
/** the same request as text, for pasting into Claude by hand */
export const prompt = (kind, p, memory) => `${SYSTEM}\n\n${context(memory)}\n\n${KINDS[kind].ask(p)}\n\nReply with only one JSON object that matches this schema:\n${JSON.stringify(KINDS[kind].schema)}`;
export function parseReply(kind, text) {
  let r; try { r = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw new Error('That reply is not complete JSON. Copy the whole answer from Claude and paste it again.'); }
  const missing = KINDS[kind].schema.required.filter((k) => !(k in r)); if (missing.length) throw new Error(`That reply is missing: ${missing.join(', ')}.`);
  return r;
}
const CONNECT = 'Claude is not signed in with your Claude plan. See “Connect Claude” on the Channel memory page, or use “Copy for Claude”.';
const BIN = path.join(os.homedir(), '.local/bin', process.platform === 'win32' ? 'claude.exe' : 'claude');
/** run the user's own Claude Code; keys and Console profiles are kept out so requests only ever use the claude.ai plan */
function cli(args, input = '', onLine) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDE)/.test(k)));
  return new Promise((ok, no) => {
    const c = spawn(BIN, args, {cwd: os.tmpdir(), env, windowsHide: true, timeout: 5 * 60e3}); let out = '', err = '', part = ''; c.stdout.setEncoding('utf8'); c.stderr.setEncoding('utf8');   // a neutral folder, so no project instructions are read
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
  const m = meter(onUse), r = await cli(['-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--json-schema', JSON.stringify(KINDS[kind].schema), '--system-prompt', SYSTEM, '--effort', 'medium', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence'], `${context(memory)}\n\n${KINDS[kind].ask(p)}`, m.line);
  return parseReply(kind, JSON.stringify(readResult({...r, out: r.out.split('\n').findLast((l) => l.startsWith('{') && l.includes('"type":"result"')) ?? ''})));
}
/** put Claude's answer into the project; the caller runs clean() */
export function apply(kind, p, r) {
  if (kind === 'script') return {...p, title: p.title || r.title, tag: r.tag, mood: r.mood, covers: r.covers, facts: r.facts, draft: r.lines.join('\n'), lines: r.lines.map((text, i) => ({...p.lines[i], text}))};
  if (kind === 'shots') { if (r.lines.length !== p.lines.length) throw new Error(`Claude planned ${r.lines.length} lines but the script has ${p.lines.length}. Try again.`); return {...p, mood: r.mood, cast: r.cast, signs: r.signs, lines: p.lines.map((l, i) => ({...r.lines[i], text: l.text, card: l.card.type === 'image' ? l.card : r.lines[i].card}))}; }
  if (kind === 'change') { if (r.lines.length !== p.lines.length) throw new Error('Claude lost count of the lines. Nothing was changed; try again.'); return {...p, tag: r.tag, covers: r.covers, mood: r.mood, cast: r.cast, signs: r.signs, lines: p.lines.map((l, i) => ({...r.lines[i], text: l.text, card: {...r.lines[i].card, img: l.card.img}}))}; }
  if (kind === 'kit') return {...p, kit: r};
  return p;
}
