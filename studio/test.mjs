// node test.mjs : starts the server on a spare port in an empty folder and checks the parts that guard files. No rendering, no Claude calls.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync, existsSync, readFileSync, mkdirSync, writeFileSync, utimesSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {clean, script, slugOf, blocked, shotKey, otherScript, lineOutside} from './project.mjs';
import {parseReply, apply, prompt, readResult, meter, reuse} from './claude.mjs';
assert.equal(slugOf("Why Doom's Café / ../x?"), 'why-dooms-cafe-x');
const c = clean({title: 'x', lines: [{text: 'Hi [s9]\nthere', scene: 'nope', who: [{c: 7}], card: {type: 'image', img: '../../secret.png'}}], cast: [{main: 'red;}'}]});
assert.equal(script(c), '[s1] Hi s9 there\n'); assert.equal(c.lines[0].scene, 'beach'); assert.deepEqual(c.lines[0].who, []); assert.equal(c.lines[0].card.img, ''); assert.equal(c.cast[0].main, '#2f7a8c'); assert.match(blocked(c), /picture/);
const old = clean({tag: 'X', lines: [{text: 'a', scene: 'p1', card: {type: 'rows', a: 'T', rows: [['x', 'y']]}, sign: {kind: 'board', a: 'Inn'}, fx: ['rain', 'rain', 'nope'], move: 'explode'}, {text: 'b', scene: 'p1', sign: {kind: 'board', a: ' '}}], places: [{}], cast: [{wear: ['belt', 'x', 'belt', 'tie', 'fur', 'sash', 'scarf'], hat: 'crown', main: '#112233'}]});
assert.ok(!('tag' in old)); assert.deepEqual(old.lines[0].card, {type: 'none', img: ''}); assert.deepEqual([old.lines[0].fx, old.lines[0].move, old.lines[0].then, old.lines[1].sign.kind], [['rain'], 'none', 'sign', 'none']); assert.deepEqual([old.cast[0].wear, old.cast[0].hatCol, old.cast[0].size], [['belt', 'tie', 'fur', 'sash'], '#112233', 'average']); assert.deepEqual(clean(old), old);   // cards and labels of older projects are gone; a sign is always seen from close by
{ const k = shotKey(old, 1); assert.notEqual(shotKey({...old, lines: [{...old.lines[0], move: 'drop'}, old.lines[1]]}, 1), k); assert.notEqual(shotKey({...old, lines: [{...old.lines[0], sign: {kind: 'board', a: 'Bar', b: ''}}, old.lines[1]]}, 1), k); }
assert.equal(c.lines[0].light, 'place'); assert.equal(c.lines[0].zoom, 1); assert.equal(clean({lines: [{text: 'a', zoom: 9}]}).lines[0].zoom, 1.4);
assert.deepEqual(clean({lines: [{text: 'a', who: [{c: 0, act: 'fall'}, {c: 1, act: 'lie'}, {c: 2, act: 'fly'}]}], cast: [{name: 'A'}, {name: 'B'}, {name: 'C'}]}).lines[0].who.map((w) => w.act).slice(0, 2), ['fall', 'lie']);   // people can go down and stay down
const two = clean({lines: [{text: 'a', who: [{c: 0}]}, {text: 'b'}], cast: [{name: 'Q'}]}), k0 = shotKey(two, 0), k1 = shotKey(two, 1); two.cast[0].hair = 'bun'; assert.notEqual(shotKey(two, 0), k0); assert.equal(shotKey(two, 1), k1);   // a new haircut only dates the pictures that character is in
assert.throws(() => parseReply('script', 'sorry'), /JSON/); assert.throws(() => parseReply('script', '{"title":"a"}'), /missing/); assert.throws(() => apply('shots', c, {lines: []}), /planned 0/);
assert.deepEqual(readResult({out: '{"is_error":false,"structured_output":{"a":1}}', err: ''}), {a: 1}); assert.throws(() => readResult({out: '{"is_error":true,"result":"usage limit reached"}', err: ''}), /limit is reached/); assert.throws(() => readResult({out: '', err: 'x'}), /no answer/);
const ch = apply('change', c, {covers: [], mood: 'calm', cast: [], signs: {}, lines: [{scene: 'sea', card: {type: 'none'}}]}); assert.equal(ch.lines[0].text, c.lines[0].text); assert.equal(ch.lines[0].scene, 'sea'); assert.throws(() => apply('change', c, {lines: []}), /lost count/); assert.match(prompt('change', {...c, request: 'WISH-1', times: [2]}, ''), /WISH-1[^]*\[2\.0s\]/);
const m = meter(), ev = (o) => m.line(JSON.stringify(o)); ev({event: {type: 'message_start', message: {usage: {input_tokens: 2, cache_creation_input_tokens: 98}}}}); ev({event: {type: 'content_block_delta', delta: {partial_json: 'x'.repeat(40)}}}); assert.deepEqual([m.u.in, m.u.out, m.u.exact], [100, 20, false]);
ev({event: {type: 'message_delta', usage: {output_tokens: 14}}}); assert.deepEqual([m.u.out, m.u.exact], [14, true]); ev({type: 'rate_limit_event', rate_limit_info: {unifiedWindows: {five_hour: {utilization: 0.5, resetsAt: 9}}}}); assert.deepEqual(m.u.limits, {session: {used: 0.5, resets: 9000}, week: null}); m.line('not json');
assert.match(prompt('script', c, 'NOTE-1'), /NOTE-1/);
assert.ok(otherScript({text: '[s1] one two three four', missing: ['one', 'two']})); assert.ok(!otherScript({text: '[s1] one two three four', missing: ['one']})); assert.ok(!otherScript(null));
assert.equal(lineOutside([0, 3, 6], 9), 0); assert.equal(lineOutside([0, 3, 9], 9), 3); assert.equal(lineOutside([0, 3, 3], 9), 3);
const pl = clean({lines: [{text: 'a', scene: 'p1', cam: 'object'}, {text: 'b', scene: 'p2'}], places: [{name: 'Court', kind: 'indoors', wall: '../x', items: [{what: 'chinese_stool', spot: 'left'}, {what: 'chinese_armchair', spot: 'left'}, {what: 'nope', spot: 'right'}, {what: 'wall_clock', spot: 'right'}], object: {name: 'Jar', height: 99, parts: [{shape: 'vase', w: 1, h: -4, copies: 500, col: 'x'}]}}]});
assert.equal(pl.lines[0].scene, 'p1'); assert.equal(pl.lines[1].scene, 'beach'); assert.equal(pl.places[0].wall, 'clay_plaster'); assert.deepEqual(pl.places[0].items, [{what: 'chinese_stool', spot: 'left'}]); assert.equal(pl.places[0].object.height, 2.8); assert.equal(pl.places[0].object.parts[0].copies, 16); assert.equal(pl.places[0].object.parts[0].h, 0.01); assert.deepEqual(clean(pl), pl);
assert.doesNotMatch(prompt('shots', pl, ''), /helmets|hangar|smoking pod/); assert.notEqual(shotKey(pl, 0), shotKey({...pl, places: [{...pl.places[0], trim: '#ffffff'}]}, 0));
const twice = reuse([{object: {name: 'Jar', sameAs: 0, height: 2, focus: 0, parts: [{shape: 'vase'}]}}, {object: {name: '', sameAs: 1, height: 1, parts: []}}, {object: {name: 'Gone', sameAs: 9, height: 1, parts: []}}]); assert.deepEqual(twice[1].object.parts, [{shape: 'vase'}]); assert.equal(twice[1].object.height, 1); assert.equal(twice[2].object.parts.length, 0);
const root = mkdtempSync(path.join(tmpdir(), 'studio-')), port = 4990, U = `http://127.0.0.1:${port}`; mkdirSync(path.join(root, 'old-video'));
const dl = path.join(root, 'Downloads'); mkdirSync(dl); for (const [f, t] of [['old.mp3', 100], ['new.MP3', 200], ['newer.txt', 300]]) { writeFileSync(path.join(dl, f), f.padEnd(2000, '.')); utimesSync(path.join(dl, f), t, t); }
const s = spawn(process.execPath, ['server.mjs'], {cwd: import.meta.dirname, env: {...process.env, STUDIO_PORT: port, STUDIO_ROOT: root, STUDIO_DOWNLOADS: dl}, stdio: ['ignore', 'pipe', 'inherit']}); await new Promise((r) => s.stdout.once('data', r));
const call = async (p, method = 'GET', body, headers = {}) => { const r = await fetch(U + p, {method, headers: {origin: U, ...headers}, body}); return [r.status, await r.json().catch(() => null)]; };
try {
  assert.equal((await call('/api/projects', 'POST', '{"title":"Hi"}', {origin: 'http://evil.example'}))[0], 403);
  assert.equal((await call('/api/projects', 'POST', '{"title":"Old video"}'))[0], 409);   // never takes over a folder it did not make
  const [st, p] = await call('/api/projects', 'POST', '{"title":"My test"}'); assert.equal(st, 200); assert.equal(p.slug, 'my-test');
  assert.equal((await call('/api/projects/my-test', 'PUT', JSON.stringify({...p.project, lines: [{text: 'One two.'}]})))[1].project.lines[0].text, 'One two.');
  assert.equal((await call('/api/projects/old-video'))[0], 404); assert.equal((await call('/api/projects/..%2Fx'))[0], 404); assert.equal((await call('/file/my-test/renders/..%2Fstudio.json'))[0], 404); assert.equal((await call('/..%2fserver.mjs'))[0], 404); assert.equal((await call('/x%5C..%5C..%5Cserver.mjs'))[0], 404); assert.equal((await call('/file/my-test/renders/x%5C..%5C..%5Cstudio.json'))[0], 404);   // backslashes are folders on Windows
  await call('/api/projects/my-test/run', 'POST', '{"kind":"preview"}'); await new Promise((r) => setTimeout(r, 200)); assert.match((await call('/api/job'))[1].error, /voice recording/);
  assert.equal((await call('/api/projects/my-test/image', 'POST', 'not a picture'))[0], 400);
  const [vs, vv] = await call('/api/projects/my-test/voice?newest', 'POST'), take = path.join(root, 'my-test/voice/take.mp3'); assert.equal(vs, 200); assert.equal(vv.from.name, 'new.MP3'); assert.match(readFileSync(take, 'utf8'), /^new\.MP3/);
  writeFileSync(path.join(root, 'my-test/voice/report.json'), '{"text":"[s1] One two.","missing":["One","two."]}'); const [again, why] = await call('/api/projects/my-test/voice?newest', 'POST'); assert.equal(again, 400); assert.match(why.error, /same file/); assert.ok(existsSync(take));
  assert.equal((await call('/api/projects/my-test/voice?ext=txt', 'POST', 'x'.repeat(2000)))[0], 400);
  assert.ok(existsSync(path.join(root, 'my-test/studio.json'))); JSON.parse(readFileSync(path.join(root, 'my-test/studio.json'))); console.log('all checks passed');
} finally { s.kill(); }
