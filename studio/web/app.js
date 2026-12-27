const $ = (s) => document.querySelector(s);
/** element builder: text always goes in as text, never as HTML */
const h = (tag, at = {}, ...kids) => { const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' '); for (const [k, v] of Object.entries(at)) if (k.startsWith('on')) e[k] = v; else if (k in e && k !== 'list') e[k] = v; else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat(9).filter((x) => x != null && x !== false)); return e; };
const O = await (await fetch('/options.json')).json();
const nice = (s) => s.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase());
let list = [], cur = null, tab = 'script', sel = 0, job = null, page = 'home', busy = '', lessons = null, wish = '', said = '', before = null, used = null;
let timer; const say = (m, good, undo) => { clearTimeout(timer); $('#toast').replaceChildren(h('span', {}, m), undo ? h('button', {onclick: () => { say('', true); undo(); }}, 'Undo') : ''); $('#toast').className = good ? 'good' : ''; $('#toast').hidden = !m; timer = setTimeout(() => ($('#toast').hidden = true), good && !undo ? 3000 : 12000); };
async function api(path, method = 'GET', data) { const raw = data instanceof Blob, r = await fetch('/api/' + path, {method, body: data === undefined ? undefined : raw ? data : JSON.stringify(data)}).catch(() => { throw new Error('The studio is not running. Open Faceless Studio again.'); }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }
const act = (fn) => async (...a) => { try { await fn(...a); } catch (e) { say(e.message); } };
const P = () => cur.project, at = (s = '') => 'projects/' + cur.slug + s;
// ---- autosave: typing changes the project here, then it is sent after a short pause ----
let dirty = false, wait, saving = Promise.resolve();
const saved = (t) => { const e = $('#saved'); if (e) e.textContent = t; };
const edit = () => { dirty = true; saved('Saving…'); clearTimeout(wait); wait = setTimeout(act(flush), 500); };
function flush() { clearTimeout(wait); return (saving = saving.catch(() => {}).then(async () => { if (!dirty || !cur) return; dirty = false; const slug = cur.slug; try { const r = await api('projects/' + slug, 'PUT', P()); if (cur?.slug === slug) { cur.voice = r.voice; cur.blocked = r.blocked; cur.stills = r.stills; if (!dirty) saved('Saved'); head(); } } catch (e) { dirty = true; saved('Not saved'); throw e; } })); }
addEventListener('beforeunload', (e) => { if (dirty) { flush(); e.preventDefault(); } });
async function open(slug) { await flush(); cur = await api('projects/' + slug); page = 'video'; sel = 0; tab = 'script'; lessons = null; wish = said = ''; before = null; draw(); count(); begin(); }
/** do something that throws work away, with an Undo that puts the whole project back */
const restore = (old, slug) => act(async () => { if (cur?.slug !== slug || busy) return say(busy ? 'Wait for Claude to finish first.' : 'Go back to that video first.'); cur.project = old; before = null; said = ''; edit(); await flush(); draw(); });
const risky = (what, fn) => () => { const old = structuredClone(P()), slug = cur.slug; fn(); edit(); draw(); say(what, true, restore(old, slug)); };
async function reload() { await flush(); cur = await api(at()); list = await api('projects'); draw(); }
const run = act(async (kind, line) => { await flush(); job = await api(at('/run'), 'POST', {kind, line}); draw(); poll(); });
const url = (d, f, v = '') => `/file/${cur.slug}/${d}/${f}?${v}`;
// ---- small inputs bound to an object field ----
const text = (label, o, k, x = {}) => h('label', {}, label, h(x.rows ? 'textarea' : 'input', {value: o[k], ...x, oninput: (e) => { o[k] = e.target.value; edit(); x.after?.(); }}));
const pick = (label, o, k, opts, after) => h('label', {}, label, h('select', {onchange: (e) => { o[k] = e.target.value; edit(); after?.(); }}, (Array.isArray(opts) ? opts.map((v) => [v, nice(v)]) : Object.entries(opts)).map(([v, t]) => h('option', {value: v, selected: v === o[k]}, t))));
/** tick boxes for a list with at most max choices */
const ticks = (o, k, opts, max) => h('div.ticks', {}, (Array.isArray(opts) ? opts.map((v) => [v, nice(v)]) : Object.entries(opts)).map(([v, t]) => h('label', {}, h('input', {type: 'checkbox', checked: o[k].includes(v), disabled: !o[k].includes(v) && o[k].length >= max, onchange: (e) => { o[k] = e.target.checked ? [...o[k], v] : o[k].filter((x) => x !== v); edit(); draw(); }}), t)));
const zoom = (l, after, done) => { const t = () => `Zoom ${Math.round(l.zoom * 100)}%`, n = h('span', {}, t()); return h('label', {}, n, h('input', {type: 'range', min: 0.8, max: 1.4, step: 0.05, value: l.zoom, 'aria-label': 'Zoom', oninput: (e) => { l.zoom = Number(e.target.value); n.textContent = t(); edit(); after?.(); }, onchange: () => done?.()})); };
const drop = (label, hint, accept, off, fn) => { const take = act(async (f) => { if (!f) return; if (!accept.split(',').some((x) => f.name.toLowerCase().endsWith(x))) throw new Error(`Use one of these: ${accept.replaceAll(',', ' ')}`); await fn(f); });
  return h('label.drop', {ondragover: (e) => { if (!off) e.currentTarget.classList.add('over'); }, ondragleave: (e) => e.currentTarget.classList.remove('over'), ondrop: (e) => { e.currentTarget.classList.remove('over'); if (!off) take(e.dataTransfer.files[0]); }}, h('b', {}, label), h('span.small.dim', {}, hint), h('input', {type: 'file', accept, disabled: off, onchange: (e) => take(e.target.files[0])})); };
for (const k of ['dragover', 'drop']) addEventListener(k, (e) => e.preventDefault());   // a file dropped beside the box must not replace the page
/** a section that stays open or closed while the page is redrawn */
const opened = new Set(), fold = (key, title, hint, ...kids) => h('details.panel', {open: opened.has(key), ontoggle: (e) => opened[e.target.open ? 'add' : 'delete'](key)}, h('summary', {}, h('h2', {}, title), h('span.dim.small', {}, hint)), h('div.lines', {}, kids));
const running = () => job?.state === 'running';
// ---- Claude ----
const claude = (kind) => act(async () => { await flush(); const old = structuredClone(P()), slug = cur.slug; busy = kind; draw(); try { const r = await api(at('/claude'), 'POST', {kind, request: wish}); if (cur?.slug === slug) took(kind, r, old); } finally { busy = ''; draw(); count(); begin(); } });
const took = (kind, r, old) => { if ({script: old.lines.length, shots: old.cast.length, kit: old.kit.ytTitle}[kind]) say('Claude replaced your earlier version.', true, restore(old, cur.slug)); if (kind === 'learn') lessons = r.lessons; else cur = r; if (kind === 'change') { before = old; said = r.said || 'Done.'; wish = ''; } };
// each part Claude makes starts by itself the first time you reach it empty; the button is for trying again
const tried = new Set();
function begin() {
  if (busy || page !== 'video') return; const p = P(), kind = tab === 'script' ? !p.lines.length && 'script' : cur.blocked ? '' : tab === 'scenes' ? !p.cast.length && 'shots' : tab === 'post' && !p.kit.ytTitle && 'kit', key = cur.slug + ' ' + kind;
  if (kind && !tried.has(key)) { tried.add(key); claude(kind)(); }
}
const num = (n) => n.toLocaleString('en'), working = () => { const l = used?.live; return !l?.out ? 'Claude is working…' : `Claude is working… ${l.exact ? '' : 'about '}${num(l.out)} tokens written`; };
async function count() { try { used = await api('usage' + (page === 'video' && cur ? '?slug=' + cur.slug : '')); } catch { return; } meterBox(); if (busy) for (const b of document.querySelectorAll('[data-busy]')) b.textContent = working(); }
setInterval(() => { if (busy) count(); }, 700);
function meterBox() {
  const box = $('#usage'); if (!box || !used) return; const {live: l, today, video, limits} = used, row = (a, b) => h('div.row', {}, h('span.grow', {}, a), h('b', {}, b)), all = (x) => num(x.in + x.out);
  const when = (t) => new Date(t).toLocaleString([], t - Date.now() < 864e5 ? {hour: 'numeric', minute: '2-digit'} : {weekday: 'short', hour: 'numeric', minute: '2-digit'});
  const limit = (name, x) => { if (!x) return null; const over = x.resets < Date.now(), v = over ? 0 : Math.round(x.used * 100); return h('div', {}, row(name, `${v}%`), h('progress', {max: 100, value: v, 'aria-label': name, className: v >= 90 ? 'high' : ''}), h('small', {}, over ? 'Has reset since your last request' : `Resets ${when(x.resets)}`)); };
  box.replaceChildren(...[h('strong', {}, 'Claude tokens'), l && h('div.now', {}, row('Read now', num(l.in)), row('Written now', (l.exact ? '' : '~') + num(l.out))), page === 'video' && row('This video', all(video)), row('Today', all(today)),
    limits && limit('5-hour limit', limits.session), limits && limit('Weekly limit', limits.week), h('small', {}, limits ? `Limits include your Claude chats. Checked ${when(limits.at)}.` : 'Your plan limits show here after the next request.')].filter(Boolean));
}
const ai = (kind, label, main) => h('div.row', {}, h(main ? 'button.main' : 'button', {disabled: !!busy, 'data-busy': busy === kind, onclick: claude(kind)}, busy === kind ? working() : label));
// ---- pages ----
const newLine = () => ({text: '', scene: 'beach', cam: 'medium', then: 'none', light: 'place', zoom: 1, sfx: 'none', who: P().cast.length ? [{c: 0, act: 'talk', expr: 'neutral'}] : [], move: 'none', fx: [], sign: {kind: 'none', a: '', b: ''}, card: {type: 'none', img: ''}});
const copyScript = (main) => h(main ? 'button.main' : 'button', {onclick: act(async () => { await navigator.clipboard.writeText(P().lines.map((l) => l.text).join('\n')); say('Script copied. Paste it into ElevenLabs.', true); })}, 'Copy for ElevenLabs');
const addVoice = async (q, f) => { await flush(); cur = await api(at('/voice?' + q), 'POST', f); draw(); if (cur.from) say(`Added the file saved at ${new Date(cur.from.at).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'})}.`, true); if (!cur.blocked) run('voice'); };
const VIEWS = {
  script() {
    const p = P(), count = h('p.dim'), tally = () => { const n = p.lines.flatMap((l) => l.text.split(/\s+/).filter(Boolean)).length; count.textContent = n ? `${n} words, about ${Math.round(n / 2.7)} seconds` : 'No words yet'; }; tally();
    return [h('.panel', {}, text('What is the video about?', p, 'topic', {rows: 3, placeholder: 'A question people search for, plus anything Claude should know'}), h('div.row', {}, ai('script', p.lines.length ? 'Rewrite with Claude' : 'Write with Claude', !p.lines.length)), p.lines.length > 0 && h('p.small.dim', {}, 'Rewriting replaces the lines below. You can undo it.')),
      h('.panel', {}, h('div.row', {}, h('h2.grow', {}, 'Script'), count, p.lines.length > 0 && copyScript()), h('p.small.dim', {}, 'Each line is one picture.'),
        h('.lines', {}, p.lines.map((l, i) => h('.line', {}, h('span.n', {}, i + 1), h('textarea', {rows: Math.max(1, Math.ceil(l.text.length / 85)), value: l.text, 'aria-label': `Line ${i + 1}`, oninput: (e) => { l.text = e.target.value; edit(); tally(); }}), h('div.row', {}, h('button', {title: 'Add a line below', 'aria-label': `Add a line below line ${i + 1}`, onclick: () => { p.lines.splice(i + 1, 0, newLine()); edit(); draw(); }}, '+'), h('button', {title: 'Delete this line', 'aria-label': `Delete line ${i + 1}`, onclick: risky(`Line ${i + 1} deleted.`, () => { p.lines.splice(i, 1); sel = 0; })}, '×'))))),
        !p.lines.length && !busy && act2('Or write it yourself', () => { p.lines.push(newLine()); edit(); draw(); })),
      p.facts.length > 0 && h('.panel', {}, h('h2', {}, 'Check these before you record'), h('ul', {}, p.facts.map((f) => h('li', {}, f))))];
  },
  voice() {
    const v = cur.voice, script = P().lines.map((l) => l.text).join(' ');
    return [(!v || v.other) && P().lines.length > 0 && h('.panel', {}, h('h2', {}, 'Record it in ElevenLabs'), h('p.dim', {}, 'Copy the script, make the voice in ElevenLabs, then add the file here.'), h('div', {}, copyScript(true))),
      h('.panel', {}, h('h2', {}, 'Your recording'), drop(v ? 'Drop a new recording here to replace it' : 'Drop the recording here, or click to choose it', 'mp3, wav or m4a', '.mp3,.wav,.m4a', running(), (f) => addVoice('ext=' + f.name.split('.').at(-1).toLowerCase(), f)),
        h('div.row', {}, h('button', {disabled: running(), onclick: act(() => addVoice('newest'))}, 'Use my newest download'), h('span.small.dim', {}, 'Takes the last audio file saved in Downloads.')),
      v?.current && h('div', {}, h('audio', {controls: true, src: url('public', 'voice.wav', v.seconds)}), h('p', {}, `${v.seconds} seconds. The timing follows this recording.`)),
      v?.other && !running() && h('p.note.bad', {}, `This recording is for another script. It says: “${v.heard.split(' ').slice(0, 16).join(' ')}…”`),
      v && !v.current && !v.other && !running() && h('p.note', {}, v.text ? 'The script changed after this recording. Record it again, or match it anyway if you only changed punctuation.' : 'This recording has not been matched to the script yet.'),
      v && !v.current && !v.other && h('div.row', {}, h('button.main', {disabled: running(), onclick: () => run('voice')}, 'Match voice to script')),
      v?.current && v.missing.length > Math.max(2, script.split(' ').length * 0.15) ? h('p.note.bad', {}, `Many script words were not heard (${v.missing.slice(0, 12).join(', ')}). Is this the right recording?`) : v?.current && v.missing.length > 0 && h('p.dim.small', {}, `Heard differently: ${v.missing.join(', ')}. Names often are; nothing to fix if the recording is right.`),
      v?.seconds > 60 && h('p.note.bad', {}, 'This is over 60 seconds. Cut a line or two.'))];
  },
  scenes() {
    const p = P(); if (!p.lines.length) return [h('.panel', {}, h('p', {}, 'Write the script first. Every line gets its own picture.'))];
    sel = Math.min(sel, p.lines.length - 1); const l = p.lines[sel], still = cur.stills[sel], names = p.cast.map((c, i) => [i, c.name]);
    const people = h('.lines.people', {}, l.who.map((q, i) => h('.fields', {}, h('label', {}, `Person ${i + 1}`, h('select', {onchange: (e) => { if (e.target.value === '') l.who.splice(i, 1); else q.c = Number(e.target.value); edit(); draw(); }}, h('option', {value: ''}, 'Nobody'), names.map(([n, t]) => h('option', {value: n, selected: n === q.c}, t)))), pick('Action', q, 'act', O.act), pick('Face', q, 'expr', O.expr))), l.who.length < (O.own.includes(l.scene) ? 3 : 2) && p.cast.length > 0 && l.scene !== 'space' && h('div', {}, act2('Add a person', () => { l.who.push({c: Math.min(l.who.length, p.cast.length - 1), act: 'idle', expr: 'neutral'}); edit(); draw(); })), !p.cast.length && h('p.dim.small', {}, 'Add a character below to put someone in this picture.'));
    const card = {
      image: () => [drop('Drop a picture you may use, or click to choose it', 'png, jpg or webp', '.png,.jpg,.jpeg,.webp', false, async (f) => { l.card.img = (await api(at('/image'), 'POST', f)).img; edit(); draw(); }), l.card.img && h('img', {src: url('public', l.card.img), alt: 'Your picture', style: 'max-height:120px;justify-self:start'})]}[l.card.type]?.();
    const move = (n, label, t) => h('button', {disabled: !p.lines[sel + n], 'aria-label': label, title: label, onclick: () => { sel += n; draw(); }}, t), group = (t, ...kids) => h('.group', {}, h('h3', {}, t), kids);
    return [h('.panel.row', {}, h('p.grow', {}, p.cast.length ? 'Pick a line, then change its picture.' : 'Claude picks the cast, places, cameras and actions. You can change any of it after.'), ai('shots', p.cast.length ? 'Plan again with Claude' : 'Plan with Claude', !p.cast.length)),
      h('.scenes', {}, h('.list', {}, p.lines.map((x, i) => h('button', {'aria-current': i === sel ? 'true' : null, onclick: () => { sel = i; draw(); }}, cur.stills[i] ? h('img', {src: url('work', `still-${i}.jpg`, cur.stills[i].at), alt: '', loading: 'lazy'}) : h('span.blank', {}, i + 1), h('span', {}, `${i + 1}. ${x.text}`)))),
        h('.shot', {}, h('.phone', {}, still ? h('img', {src: url('work', `still-${sel}.jpg`, still.at), alt: `Picture for line ${sel + 1}`}) : h('p', {}, cur.voice ? 'Not drawn yet' : 'Pictures can be drawn once the voice is in.'), h('span.flag', {id: 'stale'})),
          h('div.row', {}, move(-1, 'Previous line', '‹'), h('button.grow', {disabled: running() || !cur.voice || cur.voice.other, onclick: () => run('still', sel)}, still ? 'Draw again' : 'Draw this line'), move(1, 'Next line', '›'))),
        h('.panel', {}, h('p.quote', {}, l.text), group('Picture', h('.fields', {}, pick('Place', l, 'scene', {...Object.fromEntries(p.places.map((q, i) => [O.own[i], `${q.name} (made for this video)`])), ...O.scene}, draw), pick('Camera', l, 'cam', O.cam), pick('Then cut to', l, 'then', {none: 'Nothing, one view for this line', ...O.cam}), pick('Light', l, 'light', O.light), zoom(l))), l.scene !== 'space' && group('People', people), group('Action and air', h('.fields', {}, pick('Main object', l, 'move', O.move), pick('Sound', l, 'sfx', O.sfx)), ticks(l, 'fx', O.fx, 3)), O.own.includes(l.scene) && group('Sign in the place', h('.fields', {}, pick('Sign', l.sign, 'kind', O.sign, draw), l.sign.kind !== 'none' && [text('Main words', l.sign, 'a', {maxLength: 40}), text('Second line', l.sign, 'b', {maxLength: 60})])), group('Your own picture on top', pick('Picture', l.card, 'type', O.card, draw), card))),
      fold('cast', 'Characters', names.map(([, t]) => t).join(', ') || 'None yet', p.cast.length < 6 && h('div', {}, act2('Add a character', () => { const n = p.cast.length; p.cast.push({name: `Character ${n + 1}`, hair: ['crop', 'bob', 'curly', 'bun', 'swoop', 'long'][n], fit: ['jacket', 'tunic', 'longcoat', 'gown', 'overalls', 'crossrobe'][n], hat: 'none', hatCol: '#5a4030', size: 'average', pattern: 'plain', wear: [], specs: 'none', beard: 'none', stache: 'none', hairCol: ['#5a3a2a', '#d2783c', '#2e2a3a', '#c9a24a', '#8a4a2c', '#1f1a1a'][n], main: ['#2f7a8c', '#b8483c', '#4a5a8c', '#6a8a4a', '#8a5a9a', '#3a7a6a'][n], second: '#fbf6ec', accent: '#f0b63a', pants: '#2c3350'}); edit(); draw(); })),
        h('.cast', {}, p.cast.map((c, i) => h('.group', {}, h('div.row', {}, h('div.grow', {}, text('Name', c, 'name', {maxLength: 40})), h('button', {'aria-label': `Remove ${c.name}`, title: 'Remove this character', onclick: risky(`${c.name} removed.`, () => { p.cast.splice(i, 1); for (const x of p.lines) x.who = x.who.filter((q) => q.c !== i).map((q) => ({...q, c: q.c > i ? q.c - 1 : q.c})); })}, '×')), h('.fields', {}, ['fit', 'pattern', 'hat', 'hair', 'size', 'specs', 'beard', 'stache'].map((k) => pick({fit: 'Clothes', specs: 'Glasses', stache: 'Moustache', hat: 'Headgear', size: 'Build'}[k] ?? nice(k), c, k, O[k]))), ticks(c, 'wear', O.wear, 4), h('.fields.tint', {}, [['hairCol', 'Hair'], ['main', 'Clothes'], ['hatCol', 'Headgear'], ['second', 'Shirt'], ['accent', 'Details'], ['pants', 'Trousers']].map(([k, t]) => text(t, c, k, {type: 'color'}))))))),
      fold('extras', 'Music and ready-place signs', nice(p.mood), h('.fields', {}, pick('Music', p, 'mood', O.mood)), h('.fields', {}, text('Workshop sign, top', p.signs.works, 0, {maxLength: 14}), text('Workshop sign, bottom', p.signs.works, 1, {maxLength: 14}), text('Pod sign, top', p.signs.pod, 0, {maxLength: 14}), text('Pod sign, bottom', p.signs.pod, 1, {maxLength: 14})))];
  },
  board() {
    const p = P(); if (!p.lines.length) return [h('.panel', {}, h('p', {}, 'Write the script first. Every line gets its own picture.'))];
    const marks = [], mark = act(async () => { await flush(); marks.forEach((f) => f()); }), due = h('button.main', {onclick: () => run('board')}), old = () => p.lines.filter((_, i) => !cur.stills[i]?.fresh).length;
    marks.push(() => { const n = old(); due.textContent = !n ? 'All pictures are up to date' : n === p.lines.length ? 'Draw all pictures' : `Draw ${n} changed ${n > 1 ? 'pictures' : 'picture'}`; due.disabled = running() || !cur.voice || cur.voice.other || !!cur.blocked || !n; });
    const cards = p.lines.map((l, i) => { const s = cur.stills[i], flag = h('span.flag'), img = s && h('img', {src: url('work', `still-${i}.jpg`, s.at), alt: `Picture for line ${i + 1}`, loading: 'lazy'}), size = () => { if (img) img.style.scale = l.zoom / s.zoom; };
      size(); marks.push(() => { flag.textContent = cur.stills[i] && !cur.stills[i].fresh ? 'Changed, draw again' : ''; });
      return h('.frame', {}, h('button.phone', {'aria-label': `Edit the scene for line ${i + 1}`, title: 'Edit this scene', onclick: () => { sel = i; go('scenes'); }}, img || h('p', {}, 'Not drawn yet'), flag), h('p.small', {}, `${i + 1}. ${l.text}`), pick('Light', l, 'light', O.light, mark), zoom(l, size, mark)); });
    marks.forEach((f) => f());
    return [h('.panel.row', {}, h('p.grow', {}, cur.voice?.other ? 'The recording is for another script. Add the right one on the Voice page; then the pictures can be drawn.' : cur.voice ? 'Change the light or zoom here, or click a picture to edit the whole scene.' : 'Add the voice recording first; then every picture can be drawn here.'), due), h('.board', {}, cards)];
  },
  render() {
    const why = cur.blocked || (!cur.voice && 'Add the voice recording first.') || (cur.voice.other && 'The recording is for another script. Add the right one on the Voice page.');
    return [why && h('p.note', {}, why), !why && !cur.voice.current && !cur.voice.other && !running() && h('p.note', {}, 'The script changed after the recording. Rendering matches them again, but new or removed words need a new recording.'), h('.split', {}, h('.phone', {}, cur.preview ? h('video', {controls: true, src: url('work', 'preview.mp4', cur.preview)}) : h('p', {}, 'The preview shows here')), h('.lines', {},
      h('.panel.two', {}, h('div.lines', {}, h('h2', {}, 'Preview'), h('p.dim.small', {}, 'Small and quick, to check timing, pictures and sound.'), h('button' + (cur.preview ? '' : '.main'), {disabled: !!why || running(), onclick: () => run('preview')}, cur.preview ? 'Make a new preview' : 'Make a preview')), h('div.lines', {}, h('h2', {}, 'Final video'), h('p.dim.small', {}, 'Full size, with covers and the posting kit. Older versions are kept.'), h('button' + (cur.preview ? '.main' : ''), {disabled: !!why || running(), onclick: () => run('final')}, 'Render the final video'))),
      (cur.preview || cur.finals.length > 0) && h('.panel', {}, h('h2', {}, 'Ask for changes'), h('label', {}, 'Watched it? Say what to change, with the time or the words if you can', h('textarea', {rows: 4, value: wish, disabled: !!busy, placeholder: 'At 0:12 make it night and move closer. The helper should look worried when the narrator says "one face left".', oninput: (e) => (wish = e.target.value)})), ai('change', 'Change it with Claude'),
        said && h('p.note', {}, said), before && h('div.row', {}, h('button', {disabled: !!why || running(), onclick: () => run('preview')}, 'Preview the changes'), h('button', {onclick: () => go('board')}, 'See the storyboard'), h('button', {disabled: !!busy, onclick: () => restore(before, cur.slug)()}, 'Undo'))),
      h('.panel', {}, h('h2', {}, 'Cover words'), P().covers.map((c, i) => h('.fields', {}, text(`Cover ${i + 1}, white line`, c, 0, {maxLength: 30}), text('Yellow line', c, 1, {maxLength: 30})))))),
      cur.finals.length > 0 && h('.panel', {}, h('div.row', {}, h('h2.grow', {}, 'Finished files'), h('button', {onclick: act(() => api(at('/open'), 'POST', {}))}, 'Open the folder')), h('.covers', {}, h('video', {controls: true, src: url('renders', cur.finals[0]), style: 'height:360px;border-radius:10px'}), cur.covers.map(([f, v]) => h('img', {src: url('renders', f, v), alt: f}))), h('p.small.dim', {}, cur.finals.join(', ')))];
  },
  post() {
    const k = P().kit, f = (label, key, rows, max) => { const n = h('span.small.dim'), c = () => { n.textContent = max ? `${k[key].length} of ${max}` : ''; n.classList.toggle('over', k[key].length > max); }; c(); return h('.copy', {}, text(label, k, key, {rows, after: c}), n, h('button', {'aria-label': `Copy ${label}`, onclick: act(async () => { await navigator.clipboard.writeText(k[key]); say('Copied.', true); })}, 'Copy')); };
    return [h('.panel.row', {}, h('p.grow', {}, k.ytTitle ? 'Copy each part into the app you post from.' : 'Claude writes the titles, captions, hashtags and polls from your script.'), ai('kit', k.ytTitle ? 'Write it again with Claude' : 'Write the posting kit with Claude', !k.ytTitle)),
      h('.half', {}, h('.panel', {}, h('h2', {}, 'YouTube'), f('Title', 'ytTitle', 2, 100), f('Description', 'ytDescription', 12), f('Tags', 'ytTags', 4, 500), f('Pinned comment', 'pinned', 2)), h('.panel', {}, h('h2', {}, 'Instagram and Facebook'), f('Caption', 'caption', 8), f('Instagram poll', 'igPoll', 3), f('Facebook poll', 'fbPoll', 3), f('Facts and notes (for you)', 'notes', 5))),
      P().draft && h('.panel', {}, h('h2', {}, 'Teach Claude from this video'), h('p.dim', {}, 'Claude compares its first draft with the script you kept and suggests what to remember.'), ai('learn', 'Find lessons'), lessons && (lessons.length ? lessons.map((x) => h('div.row', {}, h('p.grow', {}, x), h('button', {onclick: act(async (e) => { const b = e.target; b.disabled = true; await api('memory', 'POST', {note: x}); b.textContent = 'Remembered'; })}, 'Remember'))) : h('p', {}, 'Nothing new to learn from this one.')))];
  },
};
const act2 = (label, fn) => h('button', {onclick: fn}, label);
const go = act(async (t) => { await flush(); tab = t; draw(); $('#main').scrollTop = 0; begin(); });
async function memoryPage() {
  const m = await api('memory'); let t = m.text; const note = h('input', {placeholder: 'For example: end more videos on a question', 'aria-label': 'Something to remember'});
  return [h('h1', {}, 'Channel memory'), h('p.dim', {}, 'Claude reads this before every script, shot plan and posting kit. It also sees the names of your past videos, so topics do not repeat.'),
    h('form.row', {onsubmit: act(async (e) => { e.preventDefault(); if (!note.value.trim()) return; await api('memory', 'POST', {note: note.value}); say('Claude will remember that.', true); draw(); })}, h('div.grow', {}, note), h('button.main', {}, 'Remember')),
    h('.panel', {}, h('label', {}, 'Everything it knows', h('textarea', {rows: 22, value: t, oninput: (e) => (t = e.target.value)})), h('div', {}, h('button', {onclick: act(async () => { await api('memory', 'PUT', {text: t}); say('Memory saved.', true); })}, 'Save memory'))),
    h('.panel', {}, h('h2', {}, 'Connect Claude'), h('p', {}, 'The Claude buttons use your own Claude plan through Claude Code on this computer, and count toward the same limits as your chats. If they stop working, sign in again in Terminal:'), h('p', {}, h('code', {}, '~/.local/bin/claude auth login --claudeai')), h('p.small.dim', {}, 'This connection is for you only: do not share the app with it.'))];
}
function home() {
  const o = {topic: ''}; return [h('h1', {}, 'Your videos'), h('form.panel.row', {onsubmit: act(async (e) => { e.preventDefault(); const r = await api('projects', 'POST', {title: o.topic.trim().slice(0, 80), topic: o.topic}); list = await api('projects'); await open(r.slug); })}, h('div.grow', {}, h('input', {required: true, maxLength: 500, autofocus: true, 'aria-label': 'What is the new video about?', placeholder: 'What is the new video about? Claude starts writing right away', oninput: (e) => (o.topic = e.target.value)})), h('button.main', {}, 'Create video')),
    list.length ? h('.board', {}, list.map((x) => { const n = nextOf(x); return h('button.tile', {onclick: act(async () => { await open(x.slug); if (n) go(n); })}, h('.phone', {}, x.covers[0] ? h('img', {src: `/file/${x.slug}/renders/${x.covers[0][0]}?${x.covers[0][1]}`, alt: '', loading: 'lazy'}) : x.stills[0] ? h('img', {src: `/file/${x.slug}/work/still-0.jpg?${x.stills[0].at}`, alt: '', loading: 'lazy'}) : h('p', {}, 'No picture yet')), h('b', {}, x.project.title), h('span.small.dim', {}, n ? `Next: ${STEPS[n].toLowerCase()}` : 'Ready to post')); })) : h('p.dim', {}, 'Say what your first video is about. Claude writes the script, you add a voice, Claude plans the pictures, then you render. Your videos stay on this computer.')];
}
const STEPS = {script: 'Script', voice: 'Voice', scenes: 'Scenes', board: 'Storyboard', render: 'Render', post: 'Posting'};
const doneOf = (c) => ({script: !c.blocked, voice: !!c.voice?.current, scenes: c.project.cast.length > 0, board: c.project.lines.length > 0 && c.project.lines.every((_, i) => c.stills[i]?.fresh), render: c.finals.length > 0, post: !!c.project.kit.ytTitle});
const nextOf = (c) => { const ok = doneOf(c); return Object.keys(STEPS).find((k) => !ok[k] && !(k === 'board' && ok.render)); };   // a finished video no longer needs its storyboard
function head() {   // steps and the way forward, kept right while you type
  const ok = doneOf(cur), keys = Object.keys(STEPS), next = keys[keys.indexOf(tab) + 1]; if (!$('.steps')) return;
  if ($('#stale')) $('#stale').textContent = cur.stills[sel] && !cur.stills[sel].fresh ? 'Changed, draw again' : '';
  $('.steps').replaceChildren(...keys.map((k) => h('button', {'aria-current': k === tab ? 'step' : null, onclick: () => go(k)}, STEPS[k], ok[k] && h('span.ok', {title: 'Done'}, '✓'))), h('span.gap'), next ? h(ok[tab] ? 'button.main.next' : 'button.next', {onclick: () => go(next)}, `Next: ${STEPS[next].toLowerCase()}`) : '');
  const now = $('.steps [aria-current]'); $('.steps').scrollLeft = now.offsetLeft - $('.steps').offsetLeft - 60;
}
let turn = 0, drawn = '';
async function draw() {
  const me = ++turn, top = $('#main').scrollTop, inner = $('.list')?.scrollTop ?? 0;
  $('#side').replaceChildren(h('.brand', {}, h('img', {src: '/icon.svg', alt: ''}), 'Faceless Studio'), h('button', {'aria-current': page === 'home' ? 'page' : null, onclick: act(async () => { await flush(); list = await api('projects'); page = 'home'; draw(); })}, 'All videos'), ...list.map((x) => h('button', {'aria-current': page === 'video' && x.slug === cur?.slug ? 'page' : null, title: x.project.title, onclick: act(() => open(x.slug))}, x.project.title)), h('.gap'), h('div', {id: 'usage'}), h('button', {'aria-current': page === 'memory' ? 'page' : null, onclick: act(async () => { await flush(); page = 'memory'; draw(); })}, 'Channel memory')); meterBox();
  let body;
  if (page === 'home') body = home(); else if (page === 'memory') { try { body = await memoryPage(); } catch (e) { return say(e.message); } if (me !== turn) return; }
  else { const p = P(); body = [h('header.top', {}, h('div.row', {}, h('input.name', {value: p.title, maxLength: 80, 'aria-label': 'Name of this video', title: 'Click to rename', onchange: act(async (e) => { const t = e.target.value.trim(); if (!t) return void (e.target.value = p.title); p.title = t; edit(); await reload(); })}), h('span.small.dim', {id: 'saved', role: 'status'}, dirty ? 'Saving…' : 'Saved')), h('.steps')), VIEWS[tab]()]; }
  const el = document.activeElement, all = () => [...document.querySelectorAll('nav button, main :is(button,input,textarea,select,summary)')], n = all().indexOf(el), view = page + cur?.slug + tab, caret = el?.type === 'text' || el?.tagName === 'TEXTAREA' ? [el.selectionStart, el.selectionEnd] : null;
  $('#main').replaceChildren(h('.page', {}, body)); if (page === 'video') head(); $('#main').scrollTop = top; if ($('.list')) $('.list').scrollTop = inner; bar();
  const same = view === drawn && n >= 0 && all()[n]; drawn = view; if (same && same.tagName === el.tagName) { same.focus({preventScroll: true}); if (caret) same.setSelectionRange(...caret); }   // redrawing must not take the keyboard away
  $('.list [aria-current]')?.scrollIntoView({block: 'nearest'});
}
function bar() { document.title = running() ? `${job.pct != null ? job.pct + '% ' : ''}${job.step}` : 'Faceless Studio'; $('#job').replaceChildren(...(running() ? [h('span', {}, `${job.slug !== cur?.slug ? (list.find((x) => x.slug === job.slug)?.project.title ?? job.slug) + ': ' : ''}${job.step}${job.pct != null ? ` ${job.pct}%` : '…'}`), h('progress', job.pct != null ? {max: 100, value: job.pct} : {}), h('button', {onclick: act(async () => { job = await api('job', 'DELETE'); })}, 'Stop')] : [])); }
let ticking = false, known = null;
async function poll() {
  if (ticking) return; ticking = true; const was = job?.state;
  try { job = await api('job'); if (job && job.state !== 'running' && was === 'running' && known !== job.id) { known = job.id; if (job.state === 'failed') say(job.error); else if (job.notes.length) say(job.notes.join('\n')); else say('Done.', true); if (page === 'video') await reload(); else draw(); } else bar(); } catch (e) { say(e.message); }
  ticking = false;
}
setInterval(() => poll(), 1500);
await act(async () => { list = await api('projects'); job = await api('job'); })(); draw(); count();
