// Faceless Studio: a local server (127.0.0.1 only) that drives the render engine in ../engine. Start: node server.mjs
import http from 'node:http';
import {pipeline} from 'node:stream';
import {spawn} from 'node:child_process';
import {promises as fs, existsSync, createReadStream, statSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {clean, framing, coverShot, folderOf, script, blocked, shotKey, otherScript, lineOutside, newestAudio, noCap} from './project.mjs';
import * as claude from './claude.mjs';
const PORT = Number(process.env.STUDIO_PORT) || 4977, HERE = import.meta.dirname, ROOT = process.env.STUDIO_ROOT || path.dirname(HERE), ENGINE = path.join(path.dirname(HERE), 'engine');
const WIN = process.platform === 'win32', python = (venv) => path.join(os.homedir(), venv, WIN ? 'Scripts/python.exe' : 'bin/python'), PY_VOICE = python('.faceless-shorts/venv'), PY = python('tools/chatterbox-venv'), MEM = path.join(HERE, 'memory.md'), USED = path.join(HERE, 'usage.jsonl');
if (!WIN) process.env.PATH = `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH}`;
process.env.PYTHONUTF8 = '1';   // Windows Python would read our files in the local code page
class Oops extends Error { constructor(m, code = 400) { super(m); this.code = code; } }
const dir = (slug) => { if (!/^[a-z0-9][a-z0-9-]{0,49}$/.test(slug)) throw new Oops('Unknown project.', 404); return path.join(ROOT, slug); };
const load = async (slug) => { const f = path.join(dir(slug), 'studio.json'); if (!existsSync(f)) throw new Oops('Unknown project.', 404); return clean(JSON.parse(await fs.readFile(f, 'utf8'))); };
async function move(a, b, tries = 30) { try { await fs.rename(a, b); } catch (e) { if (!tries || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; await new Promise((r) => setTimeout(r, 100)); await move(a, b, tries - 1); } }   // Windows refuses while a virus scan or the player has the file open
const write = async (f, s) => { await fs.writeFile(f + '.tmp', s); await move(f + '.tmp', f); };   // never leaves half a file
const save = async (slug, p) => { const c = clean(p); await write(path.join(dir(slug), 'studio.json'), JSON.stringify(c, null, 1)); return c; };
const DOWNLOADS = process.env.STUDIO_DOWNLOADS ?? path.join(os.homedir(), 'Downloads');
const ls = (d) => fs.readdir(d).catch(() => []);
async function link(at, to) { if (existsSync(at)) return; await fs.rm(at, {force: true}); await fs.mkdir(path.dirname(at), {recursive: true}); await fs.symlink(to, at, 'junction'); }   // a junction needs no admin rights on Windows
await link(path.join(ENGINE, 'public/polyhaven'), path.join(path.dirname(HERE), 'assets/polyhaven')); await link(path.join(path.dirname(HERE), 'node_modules'), path.join(ENGINE, 'node_modules'));
const json = (f) => fs.readFile(f, 'utf8').then(JSON.parse, () => null);
async function info(slug) {
  const D = dir(slug), p = await load(slug), renders = await ls(path.join(D, 'renders')), v = await json(path.join(D, 'voice/report.json')), drawn = (await json(path.join(D, 'work/stills.json'))) ?? {}, stamp = (f) => (existsSync(f) ? Math.round(statSync(f).mtimeMs) : 0);
  return {slug, project: p, blocked: blocked(p), voice: (await ls(path.join(D, 'voice'))).some((f) => f.startsWith('take.')) ? {...v, current: v?.text === script(p) && !otherScript(v), other: otherScript(v)} : null, preview: stamp(path.join(D, 'work/preview.mp4')), stills: Object.fromEntries((await ls(path.join(D, 'work'))).filter((f) => /^still-\d+\.jpg$/.test(f)).map((f) => Number(f.match(/\d+/)[0])).filter((i) => p.lines[i]).map((i) => [i, {at: stamp(path.join(D, `work/still-${i}.jpg`)), fresh: drawn[i]?.key === shotKey(p, i), zoom: drawn[i]?.zoom ?? 1}])),
    finals: renders.filter((f) => f.endsWith('.mp4')).sort((a, b) => b.localeCompare(a, 'en', {numeric: true})), covers: (renders.includes('cover.jpg') ? ['cover.jpg'] : renders.filter((f) => f.endsWith('.jpg'))).map((f) => [f, stamp(path.join(D, 'renders', f))])};
}
/** the casts of the five newest other projects, so a new story gets new people */
async function casts(slug) {
  const all = (await ls(ROOT)).filter((s) => s !== slug && /^[a-z0-9-]+$/.test(s)).map((s) => path.join(ROOT, s, 'studio.json')).filter(existsSync).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs), out = [];
  for (const f of all) { const p = await json(f); if (p?.cast?.length && out.push({video: p.title, cast: clean(p).cast}) === 5) break; }
  return out;
}
const past = async (slug) => `Videos already made (don't repeat a topic): ${(await Promise.all((await ls(ROOT)).filter((s) => s !== slug && /^[a-z0-9-]+$/.test(s) && ['renders', 'studio.json'].some((f) => existsSync(path.join(ROOT, s, f)))).map(async (s) => (await json(path.join(ROOT, s, 'studio.json')))?.title ?? s.replaceAll('-', ' ')))).join(', ')}`;
// ---- one job at a time: rendering uses the whole computer ----
let job = null;
const view = () => job && {slug: job.slug, kind: job.kind, step: job.step, pct: job.pct, state: job.state, error: job.error, notes: job.notes, id: job.id};
const kill = (c) => { try { WIN ? spawn('taskkill', ['/pid', c.pid, '/T', '/F'], {windowsHide: true}).on('error', console.error) : process.kill(-c.pid, 'SIGTERM'); } catch {} };
/** opt.lost: what the program prints when its work is useless; it is stopped then and the error has lost = true */
function run(cmd, args, {lost, okFail, ...opt} = {}) {
  return new Promise((ok, no) => {
    if (job.stop) return no(new Oops('Stopped.'));
    const c = spawn(cmd, args, {cwd: ENGINE, detached: !WIN, windowsHide: true, ...opt, env: {...process.env, ...opt.env}}); let out = '', bad = false; job.child = c;
    const on = (b) => { const s = b.toString().replace(/\x1b\[[0-9;]*m/g, ''); out = (out + s).slice(-60000); if (lost?.test(s) && !bad) { bad = true; kill(c); } const m = [...s.matchAll(/(?:Rendered|Stitched|Encoded) (\d+)\/(\d+)/g)].at(-1); if (m) job.pct = Math.round((100 * m[1]) / m[2]); };
    c.stdout.on('data', on); c.stderr.on('data', on); c.on('error', no);
    c.on('close', (code) => { fs.appendFile(path.join(dir(job.slug), 'work/log.txt'), `\n$ ${path.basename(cmd)} ${args.join(' ')}\n${out}\n`).catch(() => {}); if (job.stop) return no(new Oops('Stopped.')); if (bad) return no(Object.assign(new Oops('The graphics card ran out of room. Close other programs and browser tabs, then try again.'), {lost: true})); code === 0 || okFail ? ok({out, code}) : no(new Oops(out.trim().split('\n').filter((l) => /error|fail|assert/i.test(l)).slice(-3).join('\n') || `${path.basename(cmd)} stopped with code ${code}.`)); });
  });
}
const step = (s) => { job.step = s; job.pct = null; };
async function build(slug, p) {   // voice timing, then the story folder the engine reads
  const D = dir(slug), S = path.join(D, 'story'), take = (await ls(path.join(D, 'voice'))).find((f) => f.startsWith('take.')), text = script(p), report = path.join(D, 'voice/report.json');
  if (!take) throw new Oops('Add the voice recording first.');
  await fs.mkdir(path.join(D, 'public'), {recursive: true}); await fs.mkdir(path.join(D, 'renders'), {recursive: true});
  if (existsSync(S) && !existsSync(path.join(S, 'project.json'))) throw new Oops('This project has a story folder the app did not make, so it was left alone.');
  await fs.rm(S, {recursive: true, force: true}); await fs.cp(path.join(HERE, 'template'), S, {recursive: true});
  await fs.writeFile(path.join(S, 'script.txt'), text); await fs.writeFile(path.join(S, 'project.json'), JSON.stringify({id: slug, ...p}));
  const heard = await json(report), lost = !heard?.v && ((await json(path.join(D, 'words.json'))) ?? []).some(([, a, z]) => z - a > 3);   // a word of 3 s and more: listened to before align.py was repaired (v)
  if (heard?.text !== text || lost) { step('Listening to the voice'); const {out} = await run(PY_VOICE, [path.join(HERE, 'tools/align.py'), path.join(D, 'voice', take), D]); await write(report, JSON.stringify({...JSON.parse(out.trim().split('\n').at(-1)), text, v: 2})); }
  if (otherScript(await json(report))) throw new Oops('This recording says something else than the script. It looks like the voice of another video. Add the right recording on the Voice page.');
  await run(PY_VOICE, [path.join(ENGINE, 'src/engine/tools/timeline.py'), path.join(S, 'script.txt'), path.join(D, 'words.json'), path.join(D, 'public/voice.wav'), path.join(S, 'timeline.ts'), ...(p.lines.some((l) => l.cap) ? [path.join(S, 'project.json')] : [])]);
  const tl = await fs.readFile(path.join(S, 'timeline.ts'), 'utf8'), out = lineOutside(Object.values(JSON.parse(tl.match(/SHOT_REAL[^=]*= (\{.*?\});/)[1])), Number(tl.match(/VOICE_END = ([\d.]+)/)[1]) - 1);   // the last second is silence
  if (out) throw new Oops(`Line ${out} is not in the recording, or it was read in another order. Record the whole script again, or change the line.`);
  const pub = path.join(ENGINE, 'public', slug); await link(pub, path.join(D, 'public')); if ((await fs.realpath(pub)) !== (await fs.realpath(path.join(D, 'public')))) throw new Oops(`Another video already uses the name ${slug}.`);
  return S;
}
const draw = (S, args) => run(process.execPath, [path.join(ENGINE, 'node_modules/@remotion/cli/remotion-cli.js'), ...args, '--timeout=120000'],   // the default 30 s is too short without a fast graphics card
  {lost: /Shader Error/, env: {VIDEO_DIR: S, REMOTION_LOOK: 'lite'}});
/** when the graphics card is too full it drops the scene and the rest of the pictures come out white: draw again, one picture at a time */
const remotion = (S, args) => draw(S, args).catch((e) => { if (!e.lost) throw e; step('The graphics card was full. Drawing again, slower'); return draw(S, args[0] === 'render' ? [...args, '--concurrency=1'] : args); });
const starts = async (S) => JSON.parse((await fs.readFile(path.join(S, 'timeline.ts'), 'utf8')).match(/SHOT_REAL[^=]*= (\{.*?\});/)[1]), voiceEnd = async (S) => Number((await fs.readFile(path.join(S, 'timeline.ts'), 'utf8')).match(/VOICE_END = ([\d.]+)/)[1]);
async function frameOf(S, i) { const R = await starts(S), a = R[`s${i + 1}`], b = R[`s${i + 2}`] ?? await voiceEnd(S) - 1; return Math.round((a + (b - a) * 0.45) * 30); }
const kitText = (p, file) => `# Posting kit: ${p.title}\n\nFile: ${file}\nThumbnail: cover.jpg\n\n` + [['YouTube title', 'ytTitle'], ['YouTube description', 'ytDescription'], ['YouTube tags', 'ytTags'], ['Instagram / Facebook caption', 'caption'], ['Pinned comment', 'pinned'], ['Instagram poll', 'igPoll'], ['Facebook poll', 'fbPoll'], ['Facts and notes', 'notes']].map(([h, k]) => `## ${h}\n${p.kit[k] || '(not written yet)'}\n`).join('\n');
async function drawLines(slug, p, D, lines) {   // all pictures in one run: the engine starts only once
  if (!lines.length) return; const S = await build(slug, p), out = path.join(D, 'work/board'), log = path.join(D, 'work/stills.json');
  step(lines.length > 1 ? `Drawing ${lines.length} pictures` : `Drawing line ${lines[0] + 1}`); await fs.rm(out, {recursive: true, force: true});
  await remotion(S, ['render', 'src/index.ts', 'Board', out, '--sequence', '--image-format=jpeg', '--image-sequence-pattern=[frame].[ext]', `--props=${JSON.stringify({frames: await Promise.all(lines.map((i) => frameOf(S, i)))})}`]);
  const made = (await ls(out)).sort((a, b) => parseInt(a) - parseInt(b)); if (made.length !== lines.length) throw new Oops('Some pictures were not drawn. Try again.');
  const drawn = (await json(log)) ?? {}; for (const [n, i] of lines.entries()) { await move(path.join(out, made[n]), path.join(D, `work/still-${i}.jpg`)); drawn[i] = {key: shotKey(p, i), zoom: p.lines[i].zoom}; }
  await write(log, JSON.stringify(drawn)); await fs.rm(out, {recursive: true, force: true});
}
/** -14 LUFS, true peak under -1.5; the picture is copied untouched */
async function master(from, to) {
  const lufs = Number((await run('ffmpeg', ['-hide_banner', '-i', from, '-af', 'ebur128', '-f', 'null', '-'])).out.match(/I:\s+(-?[\d.]+) LUFS/g)?.at(-1).match(/-?[\d.]+/)[0]); if (!Number.isFinite(lufs)) throw new Oops('The loudness could not be measured.');
  await run('ffmpeg', ['-y', '-v', 'error', '-i', from, '-c:v', 'copy', '-af', `volume=${(-14 - lufs).toFixed(1)}dB,aresample=192000,alimiter=limit=0.8:level=0:attack=3:release=60,aresample=48000`, '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', to]);
}
const JOBS = {
  async voice(slug, p) { await build(slug, p); },
  still: (slug, p, D, line) => drawLines(slug, p, D, [line]),
  async board(slug, p, D) { const {stills} = await info(slug); await drawLines(slug, p, D, p.lines.map((_, i) => i).filter((i) => !stills[i]?.fresh)); },
  async preview(slug, p, D) { const S = await build(slug, p); step('Mixing music and effects'); await run(PY, [path.join(HERE, 'tools/bed.py'), D]); step('Rendering the preview'); await remotion(S, ['render', 'src/index.ts', 'Preview', path.join(D, 'work/new.mp4')]); await move(path.join(D, 'work/new.mp4'), path.join(D, 'work/preview.mp4')); },
  /** one thumbnail, a picture of its own; Claude designs it the first time */
  async cover(slug, p, D) {
    if (!p.cover) { step('Claude designs the thumbnail'); try { const r = await askClaude(slug, 'cover', p, await fs.readFile(MEM, 'utf8')); p = await save(slug, claude.apply('cover', await load(slug), r)); } catch (e) { job.notes.push(`Claude could not design the thumbnail, so it shows a line of the video. ${e.message}`); } }
    if (job.stop) throw new Oops('Stopped.');
    const q = p.cover ? p : {...p, cover: {...(p.lines.find((l) => l.who.length > 1) ?? p.lines[0]), words: ''}}, S = await build(slug, p); step('Drawing the thumbnail');
    const t = [...Object.values(await starts(S)), await voiceEnd(S)], c = coverShot(q, p.lines.map((_, i) => t[i + 1] - t[i])), jpg = path.join(D, 'work/cover.jpg');
    await build(slug, c.p); await remotion(S, ['still', 'src/index.ts', 'Video', jpg, '--image-format=jpeg', '--jpeg-quality=93', `--frame=${Math.round((t[c.i] + (t[c.i + 1] - t[c.i]) * 0.6) * 30)}`, `--props=${JSON.stringify({exp: 'nocap', words: q.cover.words})}`]); await build(slug, p);
    await move(jpg, path.join(D, 'renders/cover.jpg'));
    for (const f of ['cover_1.jpg', 'cover_2.jpg', 'youtube_1280x720.jpg']) if (existsSync(path.join(D, 'renders', f))) await move(path.join(D, 'renders', f), path.join(D, 'work', f));   // made by older versions of the app
  },
  async final(slug, p, D) {
    const S = await build(slug, p); step('Mixing music and effects'); await run(PY, [path.join(HERE, 'tools/bed.py'), D]);
    step('Checking the framing'); const g = await run(process.execPath, [path.join(ENGINE, 'node_modules/tsx/dist/cli.mjs'), '--tsconfig', path.join(S, 'tsconfig.json'), 'src/engine/check/gates.ts'], {okFail: true, env: {VIDEO_DIR: S}}); if (g.code) job.notes.push(framing(g.out, p.cast) || 'The framing check could not run. See work/log.txt.');
    step('Rendering the final video'); const raw = path.join(D, 'work/raw.mp4'); await remotion(S, ['render', 'src/index.ts', 'Video', raw]);
    step('Setting the loudness'); const n = Math.max(0, ...(await ls(path.join(D, 'renders'))).map((f) => Number(f.match(/_v(\d+)\.mp4$/)?.[1] ?? 0))) + 1, name = `${slug}_v${n}.mp4`; await master(raw, path.join(D, 'work', name)); await move(path.join(D, 'work', name), path.join(D, 'renders', name));
await JOBS.cover(slug, p, D); await fs.writeFile(path.join(D, 'renders/posting-kit.md'), kitText(p, name));
  },
};
/** writes the captions of Hindi lines that have none yet; without them the captions show the Hindi letters */
async function hinglish(slug, p) {
  if (!noCap(p)) return p; step('Claude writes the Hinglish captions');
  try { const {lines} = claude.apply('captions', p, await askClaude(slug, 'captions', p, await fs.readFile(MEM, 'utf8'))), now = await load(slug); return await save(slug, {...now, lines: now.lines.map((l, i) => (l.text === lines[i]?.text && !l.cap ? {...l, cap: lines[i].cap} : l))}); }
  catch (e) { job.notes.push(`Claude could not write the Hinglish captions, so they show Hindi letters. ${e.message}`); return p; }
}
async function start(slug, kind, line) {
  if (job?.state === 'running') throw new Oops('Another job is still running. Wait for it or stop it.', 409);
  const j = job = {id: Date.now(), slug, kind, state: 'running', step: 'Starting', pct: null, error: '', notes: [], stop: false};   // claimed before the first await, so two clicks can't start two jobs
  try { const p = await load(slug), why = blocked(p), D = dir(slug); if (why) throw new Oops(why); if (kind === 'still' && !(line >= 0 && line < p.lines.length)) throw new Oops('Unknown line.'); await fs.mkdir(path.join(D, 'work'), {recursive: true}); await fs.writeFile(path.join(D, 'work/log.txt'), '');
    (async () => JOBS[kind](slug, await hinglish(slug, p), D, line))().then(() => { j.state = 'done'; }, (e) => { j.state = 'failed'; j.error = e.message; });
  } catch (e) { j.state = 'failed'; j.error = e.message; throw e; }
  return view();
}
// ---- Claude tokens: one line per request in usage.jsonl, plus the request running now ----
let live = null;
async function askClaude(slug, kind, p, mem) {
  const me = live = {slug, kind, in: 0, out: 0, exact: false}; let last = null;
  try { return await claude.ask(kind, p, mem, (u) => { last = u; Object.assign(me, {in: u.in, out: u.out, exact: u.exact}); }); }
  finally { if (live === me) live = null; if (last) await fs.appendFile(USED, JSON.stringify({at: Date.now(), slug, kind, in: last.in, out: last.out, limits: last.limits}) + '\n').catch(console.error); }   // a request that failed still used tokens
}
async function usage(slug) {
  const all = (await fs.readFile(USED, 'utf8').catch(() => '')).split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }), day = new Date().setHours(0, 0, 0, 0);
  const sum = (l) => l.reduce((a, x) => ({in: a.in + x.in, out: a.out + x.out, n: a.n + 1}), {in: 0, out: 0, n: 0}), lim = all.findLast((x) => x.limits);
  return {live, today: sum(all.filter((x) => x.at >= day)), video: sum(all.filter((x) => x.slug === slug)), limits: lim ? {...lim.limits, at: lim.at} : null};
}
// ---- web ----
const TYPE = {html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4'};
function body(req, max) { return new Promise((ok, no) => { const b = []; let n = 0; req.on('data', (c) => { n += c.length; if (n > max) { no(new Oops('That file is too big.', 413)); req.destroy(); } else b.push(c); }); req.on('end', () => ok(Buffer.concat(b))); req.on('error', no); }); }
const data = async (req) => { try { return JSON.parse((await body(req, 2e6)).toString() || '{}'); } catch (e) { throw e instanceof Oops ? e : new Oops('Bad request.'); } };
function file(req, res, f) {
  if (!existsSync(f) || !statSync(f).isFile()) throw new Oops('Not found.', 404);
  const n = statSync(f).size, r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? ''), h = {'content-type': TYPE[f.split('.').at(-1)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff'};
  if (!r || (!r[1] && !r[2])) { res.writeHead(200, {...h, 'content-length': n}); return pipeline(createReadStream(f), res, () => {}); }   // pipeline closes the file when the page stops loading it; Windows can't replace an open one
  const a = r[1] ? Number(r[1]) : Math.max(0, n - Number(r[2])), b = r[1] && r[2] ? Math.min(n - 1, Number(r[2])) : n - 1; if (a > b) { res.writeHead(416, {'content-range': `bytes */${n}`}); return res.end(); }
  res.writeHead(206, {...h, 'content-length': b - a + 1, 'content-range': `bytes ${a}-${b}/${n}`}); pipeline(createReadStream(f, {start: a, end: b}), res, () => {});
}
async function api(req, parts, q) {
  const [what, slug, sub] = parts, m = req.method, memory = () => fs.readFile(MEM, 'utf8');
  if (what === 'job') { if (m === 'DELETE' && job?.state === 'running') { job.stop = true; if (job.child) kill(job.child); } return view(); }
  if (what === 'memory') { if (m === 'PUT') await write(MEM, String((await data(req)).text ?? '').slice(0, 60000)); if (m === 'POST') { const note = String((await data(req)).note ?? '').replace(/\s+/g, ' ').trim().slice(0, 500); if (note) await fs.appendFile(MEM, `- ${note}\n`); } return {text: await memory()}; }
  if (what === 'usage') return usage(q.get('slug'));
  if (what === 'ideas' && m === 'POST') { const d = await data(req); return askClaude('', 'ideas', {about: String(d.about ?? '').slice(0, 500), shown: (Array.isArray(d.shown) ? d.shown : []).slice(-40).map((x) => String(x).slice(0, 100))}, `${await memory()}\n${await past()}`); }
  if (what !== 'projects') throw new Oops('Not found.', 404);
  if (!slug) {
    if (m === 'POST') { const d = await data(req), title = String(d.title ?? '').trim(), s = folderOf(title); if (!s) throw new Oops('Give the video a name with letters or numbers.'); if (existsSync(dir(s)) || existsSync(path.join(ENGINE, 'public', s))) throw new Oops('A folder with that name already exists. Pick another name.', 409); await fs.mkdir(dir(s)); await save(s, {title, topic: d.topic, lang: d.lang, lines: [], cast: []}); return info(s); }
    const out = []; for (const s of await ls(ROOT)) if (/^[a-z0-9-]+$/.test(s) && existsSync(path.join(ROOT, s, 'studio.json'))) out.push({...await info(s), at: statSync(path.join(ROOT, s, 'studio.json')).mtimeMs});
    return out.sort((a, b) => b.at - a.at);
  }
  const p = await load(slug), D = dir(slug);
  if (!sub) { if (m === 'PUT') await save(slug, await data(req)); return info(slug); }
  if (m !== 'POST') throw new Oops('Not found.', 404);
  if (sub === 'voice') {
    let ext = q.get('ext'), b, from = null;
    if (job?.state === 'running' && job.slug === slug) throw new Oops('Wait for the running job first.', 409);
    if (q.has('newest')) {   // ElevenLabs gives every download nearly the same name, so the wrong one is easy to pick by hand
      from = newestAudio(DOWNLOADS); if (!from) throw new Oops('No mp3, wav or m4a was found in your Downloads folder. If your computer asked about that folder, allow it and try again.');
      ext = from.name.split('.').at(-1).toLowerCase(); b = await fs.readFile(path.join(DOWNLOADS, from.name));
    } else b = await body(req, 1e8);
    if (!['mp3', 'wav', 'm4a'].includes(ext)) throw new Oops('Use an mp3, wav or m4a file.'); if (b.length < 1000) throw new Oops('That audio file is empty.');
    const V = path.join(D, 'voice'), report = path.join(V, 'report.json'); await fs.mkdir(V, {recursive: true}); const old = (await ls(V)).filter((f) => f.startsWith('take.'));
    if (old[0] && otherScript(await json(report)) && b.equals(await fs.readFile(path.join(V, old[0])))) throw new Oops('That is the same file as before, and it is for another script. Pick the newer download.');
    for (const f of old) await move(path.join(V, f), path.join(V, `old-${Date.now()}.${f.split('.').at(-1)}`));
    await fs.rm(report, {force: true}); await fs.writeFile(path.join(V, `take.${ext}`), b); return {...await info(slug), from};
  }
  if (sub === 'image') { const b = await body(req, 2e7), ext = b.subarray(0, 4).toString('hex') === '89504e47' ? 'png' : b.subarray(0, 2).toString('hex') === 'ffd8' ? 'jpg' : b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : ''; if (!ext) throw new Oops('Use a png, jpg or webp picture.'); await fs.mkdir(path.join(D, 'public'), {recursive: true}); const img = `img-${Date.now().toString(36)}.${ext}`; await fs.writeFile(path.join(D, 'public', img), b); return {img}; }
  if (sub === 'open') { await fs.mkdir(path.join(D, 'renders'), {recursive: true}); spawn(WIN ? 'explorer.exe' : '/usr/bin/open', [path.join(D, 'renders')]).on('error', console.error); return {}; }
  const d = await data(req);
  if (sub === 'run') { if (!Object.hasOwn(JOBS, d.kind)) throw new Oops('Unknown job.'); return start(slug, d.kind, d.line); }
  if (sub === 'claude') {
    if (!claude.isKind(d.kind)) throw new Oops('Unknown request.'); if (d.kind !== 'script' && !p.lines.length) throw new Oops('Write the script first.');
    const mem = `${await memory()}\n${await past(slug)}${d.kind === 'shots' ? `\nCharacters of the newest other videos. Never use one of them again, nor the same mix of cut, hat and colours, unless this story is a part of the same story or has the same theme and period: then bring back exactly those characters, unchanged. ${JSON.stringify(await casts(slug))}` : ''}`;
    const q2 = d.kind !== 'change' ? p : {...p, request: String(d.request ?? '').trim().slice(0, 4000), times: Object.values(JSON.parse((await fs.readFile(path.join(D, 'story/timeline.ts'), 'utf8').catch(() => '')).match(/SHOT_REAL[^=]*= (\{.*?\});/)?.[1] ?? '{}'))};
    if (d.kind === 'change' && !q2.request) throw new Oops('Write what you want changed first.');
    const r = await askClaude(slug, d.kind, q2, mem); if (d.kind === 'learn') return {lessons: r.lessons};
    const now = await load(slug), next = await save(slug, claude.apply(d.kind, now, r)); if (d.kind === 'kit' && existsSync(path.join(D, 'renders/posting-kit.md'))) await fs.writeFile(path.join(D, 'renders/posting-kit.md'), kitText(next, (await info(slug)).finals[0] ?? '')); return {...(await info(slug)), said: r.summary};
  }
  throw new Oops('Not found.', 404);
}
let seen = Date.now();
const server = http.createServer(async (req, res) => {
  seen = Date.now();
  try {
    const own = [`127.0.0.1:${PORT}`, `localhost:${PORT}`], o = req.headers.origin;   // other websites can't talk to the app
    if (!own.includes(req.headers.host) || (o && !own.includes(o.replace('http://', ''))) || (req.method !== 'GET' && !o)) throw new Oops('Not allowed.', 403);
    const u = new URL(req.url, 'http://x'), parts = u.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    if (parts.some((x) => /[\\/:]/.test(x) || x.startsWith('.'))) throw new Oops('Not found.', 404);
    if (parts[0] === 'api') { const r = await api(req, parts.slice(1), u.searchParams); res.writeHead(200, {'content-type': 'application/json', 'cache-control': 'no-store'}); return res.end(JSON.stringify(r ?? null)); }
    if (parts[0] === 'file' && parts.length === 4 && ['renders', 'work', 'public'].includes(parts[2])) return file(req, res, path.join(dir(parts[1]), parts[2], parts[3]));
    if (parts.length <= 1) return file(req, res, path.join(HERE, 'web', parts[0] ?? 'index.html'));
    throw new Oops('Not found.', 404);
  } catch (e) { if (!e.code || typeof e.code !== 'number') console.error(e); if (!res.headersSent) res.writeHead(typeof e.code === 'number' ? e.code : 500, {'content-type': 'application/json'}); res.end(JSON.stringify({error: e.message})); }
});
server.listen(PORT, '127.0.0.1', () => console.log(`Faceless Studio: http://127.0.0.1:${PORT}`));
setInterval(() => { if (job?.state !== 'running' && Date.now() - seen > 15 * 60e3) process.exit(0); }, 60e3).unref();   // the window polls; closed for 15 minutes = quit
