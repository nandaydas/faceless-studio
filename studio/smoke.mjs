// node smoke.mjs <voice.wav> : makes a real short video in ../smoke-test with the real engine: voice, storyboard, preview, stop, final. No Claude calls.
// The voice says LINES. Used by .github/workflows/check.yml to check Windows; works on a Mac too.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
const LINES = ['The lighthouse went dark at midnight.', 'Nobody had touched the lamp.', 'You see, the tide had moved the café.'];
const voice = path.resolve(process.argv[2]), root = path.dirname(import.meta.dirname), port = 4991, U = `http://127.0.0.1:${port}`, P = '/api/projects/smoke-test';
const s = spawn(process.execPath, ['server.mjs'], {cwd: import.meta.dirname, env: {...process.env, STUDIO_PORT: port, STUDIO_ROOT: root}, stdio: ['ignore', 'pipe', 'inherit']}); await new Promise((r) => s.stdout.once('data', r));
let over = false; s.on('exit', (code, sig) => { if (!over) { console.log(`The server stopped by itself: code ${code} ${sig ?? ''}`); process.exit(1); } });
const call = async (p, method = 'GET', body) => { const r = await fetch(U + p, {method, headers: {origin: U, connection: 'close'}, body}),   // a kept connection can be closed under us while rendering keeps the computer busy
  j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function run(kind) { const t = Date.now(); let j = await call(P + '/run', 'POST', JSON.stringify({kind})); while (j.state === 'running') { await wait(500); j = await call('/api/job'); } if (j.state !== 'done') console.log(process.env.GITHUB_ACTIONS ? '::error::' + j.error.replace(/\n/g, ' ') : '', readFileSync(path.join(root, 'smoke-test/work/log.txt'), 'utf8').slice(-6000)); assert.equal(j.state, 'done', j.error); console.log((process.env.GITHUB_ACTIONS ? '::notice::' : '') + kind, 'ok', Math.round((Date.now() - t) / 1000) + 's', j.notes.join(' ')); }
try {
  const {project} = await call('/api/projects', 'POST', '{"title":"Smoke test"}'), who = [{c: 0, act: 'talk', expr: 'neutral'}];
  await call(P, 'PUT', JSON.stringify({...project, cast: [{name: 'Keeper', hair: 'bun'}], cover: {words: 'DARK?', scene: 'beach', cam: 'medium', light: 'night', who}, lines: LINES.map((text, i) => ({text, scene: ['beach', 'workshop', 'sea'][i], light: ['night', 'place', 'storm'][i], cam: 'medium', sfx: ['boom', 'ding', 'splash'][i], who, fx: [['leaves'], ['sparks'], ['rain']][i]}))}));
  await call(P + '/voice?ext=wav', 'POST', readFileSync(voice)); await run('voice'); console.log((await call(P)).voice);
  await run('board'); assert.equal(Object.keys((await call(P)).stills).length, 3); await run('preview');
  const open = await fetch(`${U}/file/smoke-test/work/preview.mp4`);   // left unread, like a paused player: the next preview must still replace the file
  await call(P + '/run', 'POST', '{"kind":"preview"}'); await wait(12000); await call('/api/job', 'DELETE'); await wait(3000); assert.match((await call('/api/job')).error, /Stopped/); console.log('stop ok');
  await run('preview'); await open.body.cancel(); await run('final');
  const i = await call(P); assert.equal(i.finals.length, 1); assert.equal(i.covers.length, 1); assert.ok(existsSync(path.join(root, 'smoke-test/renders/posting-kit.md'))); console.log('smoke test passed');
} finally { over = true; s.kill(); }
