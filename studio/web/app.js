const $ = (s) => document.querySelector(s);
/** element builder: text always goes in as text, never as HTML */
const h = (tag, at = {}, ...kids) => { const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' '); for (const [k, v] of Object.entries(at)) if (k.startsWith('on')) e[k] = v; else if (k in e && k !== 'list') e[k] = v; else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat(9).filter((x) => x != null && x !== false)); return e; };
const O = await (await fetch('/options.json')).json();
const nice = (s) => s.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase());
let list = [], cur = null, tab = 'script', sel = 0, job = null, page = 'home', busy = '', lessons = null, wish = '', said = '', before = null, used = null;
let timer; const say = (m, good) => { clearTimeout(timer); $('#toast').textContent = m; $('#toast').className = good ? 'good' : ''; timer = setTimeout(() => ($('#toast').textContent = ''), good ? 3000 : 12000); };
async function api(path, method = 'GET', data) { const raw = data instanceof Blob, r = await fetch('/api/' + path, {method, body: data === undefined ? undefined : raw ? data : JSON.stringify(data)}).catch(() => { throw new Error('The studio is not running. Open Faceless Studio again.'); }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }
const act = (fn) => async (...a) => { try { await fn(...a); } catch (e) { say(e.message); } };
const P = () => cur.project, at = (s = '') => 'projects/' + cur.slug + s;
// ---- autosave: typing changes the project here, then it is sent after a short pause ----
let dirty = false, wait, saving = Promise.resolve();
const edit = () => { dirty = true; clearTimeout(wait); wait = setTimeout(act(flush), 500); };
function flush() { clearTimeout(wait); return (saving = saving.catch(() => {}).then(async () => { if (!dirty || !cur) return; dirty = false; const slug = cur.slug; try { const r = await api('projects/' + slug, 'PUT', P()); if (cur?.slug === slug) { cur.voice = r.voice; cur.blocked = r.blocked; cur.stills = r.stills; } } catch (e) { dirty = true; throw e; } })); }
addEventListener('beforeunload', (e) => { if (dirty) { flush(); e.preventDefault(); } });
async function open(slug) { await flush(); cur = await api('projects/' + slug); page = 'video'; sel = 0; tab = 'script'; lessons = null; wish = said = ''; before = null; draw(); count(); }
async function reload() { await flush(); cur = await api(at()); list = await api('projects'); draw(); }
const run = act(async (kind, line) => { await flush(); job = await api(at('/run'), 'POST', {kind, line}); draw(); poll(); });
const url = (d, f, v = '') => `/file/${cur.slug}/${d}/${f}?${v}`;
// ---- small inputs bound to an object field ----
const text = (label, o, k, x = {}) => h('label', {}, label, h(x.rows ? 'textarea' : 'input', {value: o[k], ...x, oninput: (e) => { o[k] = e.target.value; edit(); x.after?.(); }}));
const pick = (label, o, k, opts, after) => h('label', {}, label, h('select', {onchange: (e) => { o[k] = e.target.value; edit(); after?.(); }}, (Array.isArray(opts) ? opts.map((v) => [v, nice(v)]) : Object.entries(opts)).map(([v, t]) => h('option', {value: v, selected: v === o[k]}, t))));
const zoom = (l, after, done) => { const t = () => `Zoom ${Math.round(l.zoom * 100)}%`, n = h('span', {}, t()); return h('label', {}, n, h('input', {type: 'range', min: 0.8, max: 1.4, step: 0.05, value: l.zoom, 'aria-label': 'Zoom', oninput: (e) => { l.zoom = Number(e.target.value); n.textContent = t(); edit(); after?.(); }, onchange: () => done?.()})); };
const running = () => job?.state === 'running';
// ---- Claude ----
const claude = (kind) => act(async () => { await flush(); const old = structuredClone(P()), slug = cur.slug; busy = kind; draw(); try { const r = await api(at('/claude'), 'POST', {kind, request: wish}); if (cur?.slug === slug) took(kind, r, old); } finally { busy = ''; draw(); count(); } });
const took = (kind, r, old) => { if (kind === 'learn') lessons = r.lessons; else cur = r; if (kind === 'change') { before = old; said = r.said || 'Done.'; wish = ''; } };
const byHand = (kind) => act(async () => { await flush(); const {prompt} = await api(at('/claude'), 'POST', {kind, mode: 'copy', request: wish}); await navigator.clipboard.writeText(prompt);
  const box = h('textarea', {rows: 9, required: true, placeholder: '{ … }'}), d = h('dialog', {onclose: () => d.remove()}, h('form', {onsubmit: act(async (e) => { e.preventDefault(); const r = await api(at('/claude'), 'POST', {kind, mode: 'paste', reply: box.value}); took(kind, r, structuredClone(P())); d.close(); draw(); })}, h('h2', {}, 'Paste this into Claude'), h('p', {}, 'The request, with your channel memory, is on your clipboard. Paste it into a new Claude chat, copy the whole answer and paste it here.'), h('label', {}, "Claude's answer", box), h('div.row', {}, h('button.main', {}, 'Use this answer'), h('button', {type: 'button', onclick: () => d.close()}, 'Cancel')))); document.body.append(d); d.showModal(); });
const num = (n) => n.toLocaleString('en'), working = () => { const l = used?.live; return !l?.in ? 'Claude is working…' : `Claude is working… ${l.exact ? '' : 'about '}${num(l.out)} tokens written`; };
async function count() { try { used = await api('usage' + (page === 'video' && cur ? '?slug=' + cur.slug : '')); } catch { return; } meterBox(); if (busy) for (const b of document.querySelectorAll('[data-busy]')) b.textContent = working(); }
setInterval(() => { if (busy) count(); }, 700);
function meterBox() {
  const box = $('#usage'); if (!box || !used) return; const {live: l, today, video, limits} = used, row = (a, b) => h('div.row', {}, h('span.grow', {}, a), h('b', {}, b)), all = (x) => num(x.in + x.out);
  const when = (t) => new Date(t).toLocaleString([], t - Date.now() < 864e5 ? {hour: 'numeric', minute: '2-digit'} : {weekday: 'short', hour: 'numeric', minute: '2-digit'});
  const limit = (name, x) => { if (!x) return null; const over = x.resets < Date.now(), v = over ? 0 : Math.round(x.used * 100); return h('div', {}, row(name, `${v}%`), h('progress', {max: 100, value: v, 'aria-label': name, className: v >= 90 ? 'high' : ''}), h('small', {}, over ? 'Has reset since your last request' : `Resets ${when(x.resets)}`)); };
  box.replaceChildren(...[h('strong', {}, 'Claude tokens'), l && h('div.now', {}, row('Read now', num(l.in)), row('Written now', (l.exact ? '' : '~') + num(l.out))), page === 'video' && row('This video', all(video)), row('Today', all(today)),
    limits && limit('5-hour limit', limits.session), limits && limit('Weekly limit', limits.week), h('small', {}, limits ? `Limits include your Claude chats. Checked ${when(limits.at)}.` : 'Your plan limits show here after the next request.')].filter(Boolean));
}
const ai = (kind, label, main) => h('div.row', {}, h(main ? 'button.main' : 'button', {disabled: !!busy, 'data-busy': busy === kind, onclick: claude(kind)}, busy === kind ? working() : label), h('button.link', {disabled: !!busy, onclick: byHand(kind)}, 'Copy for Claude'));
// ---- pages ----
const newLine = () => ({text: '', scene: 'beach', cam: 'medium', light: 'place', zoom: 1, sfx: 'none', who: P().cast.length ? [{c: 0, act: 'talk', expr: 'neutral'}] : [], card: {type: 'none', a: '', b: '', rows: [], img: ''}});
const VIEWS = {
  script() {
    const p = P(), count = h('p.dim'), tally = () => { const n = p.lines.flatMap((l) => l.text.split(/\s+/).filter(Boolean)).length; count.textContent = n ? `${n} words, about ${Math.round(n / 2.7)} seconds` : 'No words yet'; }; tally();
    return [h('.panel', {}, text('What is the video about?', p, 'topic', {rows: 3, placeholder: 'A question people search for, plus anything Claude should know'}), h('div.row', {}, ai('script', p.lines.length ? 'Rewrite with Claude' : 'Write with Claude', !p.lines.length)), p.lines.length > 0 && h('p.small.dim', {}, 'Rewriting replaces the lines below.')),
      h('.panel', {}, h('div.row', {}, h('h2.grow', {}, 'Script'), count), h('p.small.dim', {}, 'Each line is one picture.'),
        h('.lines', {}, p.lines.map((l, i) => h('.line', {}, h('span.n', {}, i + 1), h('textarea', {rows: Math.max(1, Math.ceil(l.text.length / 85)), value: l.text, 'aria-label': `Line ${i + 1}`, oninput: (e) => { l.text = e.target.value; edit(); tally(); }}), h('div.row', {}, h('button', {title: 'Add a line below', 'aria-label': `Add a line below line ${i + 1}`, onclick: () => { p.lines.splice(i + 1, 0, newLine()); edit(); draw(); }}, '+'), h('button', {title: 'Delete this line', 'aria-label': `Delete line ${i + 1}`, onclick: () => { p.lines.splice(i, 1); sel = 0; edit(); draw(); }}, '×'))))),
        !p.lines.length && act2('Or write it yourself', () => { p.lines.push(newLine()); edit(); draw(); }),
        p.lines.length > 0 && h('div.row', {}, h('button.main', {onclick: act(async () => { await navigator.clipboard.writeText(p.lines.map((l) => l.text).join('\n')); say('Script copied. Paste it into ElevenLabs.', true); })}, 'Copy for ElevenLabs'), h('button', {onclick: () => go('voice')}, 'Next: voice'))),
      p.facts.length > 0 && h('.panel', {}, h('h2', {}, 'Check these before you record'), h('ul', {}, p.facts.map((f) => h('li', {}, f))))];
  },
  voice() {
    const v = cur.voice, script = P().lines.map((l) => l.text).join(' ');
    return [h('.panel', {}, h('h2', {}, 'Your recording'), h('label', {}, v ? 'Replace it' : 'Add the ElevenLabs file (mp3, wav or m4a)', h('input', {type: 'file', accept: '.mp3,.wav,.m4a', disabled: running(), onchange: act(async (e) => { const f = e.target.files[0]; if (!f) return; await flush(); cur = await api(at('/voice?ext=' + f.name.split('.').at(-1).toLowerCase()), 'POST', f); draw(); if (!cur.blocked) run('voice'); })})),
      v?.current && h('div', {}, h('audio', {controls: true, src: url('public', 'voice.wav', v.seconds)}), h('p', {}, `${v.seconds} seconds. The timing follows this recording.`)),
      v && !v.current && !running() && h('p.note', {}, v.text ? 'The script changed after this recording. Record it again, or match it anyway if you only changed punctuation.' : 'This recording has not been matched to the script yet.'),
      v && !v.current && h('div.row', {}, h('button.main', {disabled: running(), onclick: () => run('voice')}, 'Match voice to script')),
      v?.current && v.missing.length > Math.max(2, script.split(' ').length * 0.15) ? h('p.note.bad', {}, `Many script words were not heard (${v.missing.slice(0, 12).join(', ')}). Is this the right recording?`) : v?.current && v.missing.length > 0 && h('p.dim.small', {}, `Heard differently: ${v.missing.join(', ')}. Names often are; nothing to fix if the recording is right.`),
      v?.seconds > 60 && h('p.note.bad', {}, 'This is over 60 seconds. Cut a line or two.'),
      v?.current && h('div.row', {}, h('button', {onclick: () => go('scenes')}, 'Next: scenes')))];
  },
  scenes() {
    const p = P(); if (!p.lines.length) return [h('.panel', {}, h('p', {}, 'Write the script first. Every line gets its own picture.'))];
    sel = Math.min(sel, p.lines.length - 1); const l = p.lines[sel], still = cur.stills[sel], names = p.cast.map((c, i) => [i, c.name]);
    const people = h('.lines', {}, l.who.map((q, i) => h('.fields', {}, h('label', {}, `Person ${i + 1}`, h('select', {onchange: (e) => { if (e.target.value === '') l.who.splice(i, 1); else q.c = Number(e.target.value); edit(); draw(); }}, h('option', {value: ''}, 'Nobody'), names.map(([n, t]) => h('option', {value: n, selected: n === q.c}, t)))), pick('Action', q, 'act', O.act), pick('Face', q, 'expr', O.expr))), l.who.length < 2 && p.cast.length > 0 && l.scene !== 'space' && h('div', {}, act2('Add a person', () => { l.who.push({c: Math.min(l.who.length, p.cast.length - 1), act: 'idle', expr: 'neutral'}); edit(); draw(); })), !p.cast.length && h('p.dim.small', {}, 'Add a character below to put someone in this picture.'));
    while (l.card.rows.length < 3) l.card.rows.push(['', '']);
    const card = {headline: () => h('.fields', {}, text('White line', l.card, 'a', {maxLength: 40}), text('Yellow line', l.card, 'b', {maxLength: 40})), stamp: () => text('Words', l.card, 'a', {maxLength: 40}), rows: () => l.card.rows.map((r, i) => h('.fields', {}, text(`Row ${i + 1} label`, r, 0, {maxLength: 40}), text('Fact', r, 1, {maxLength: 40}))),
      image: () => [h('label', {}, 'Picture (png, jpg or webp you may use)', h('input', {type: 'file', accept: '.png,.jpg,.jpeg,.webp', onchange: act(async (e) => { if (!e.target.files[0]) return; l.card.img = (await api(at('/image'), 'POST', e.target.files[0])).img; edit(); draw(); })})), l.card.img && h('img', {src: url('public', l.card.img), alt: 'Your picture', style: 'max-height:120px;justify-self:start'})]}[l.card.type]?.();
    return [h('.panel', {}, h('div.row', {}, h('p.grow', {}, 'Claude can pick the cast, places, cameras and cards. You can change any of it after.'), ai('shots', p.cast.length ? 'Plan again with Claude' : 'Plan with Claude', !p.cast.length)), h('.fields', {}, pick('Music', p, 'mood', O.mood), text('Corner label (first 2 seconds)', p, 'tag', {maxLength: 20, placeholder: 'THEORY'}))),
      h('.split', {}, h('.list', {}, p.lines.map((x, i) => h('button', {'aria-current': i === sel ? 'true' : null, onclick: () => { sel = i; draw(); }}, `${i + 1}. ${x.text}`, h('small', {}, `${nice(x.scene)}, ${x.cam}${x.card.type !== 'none' ? ', ' + x.card.type : ''}`)))),
        h('.panel', {}, h('p', {}, l.text), h('.shot', {}, h('div.lines', {}, h('.phone', {}, still ? h('img', {src: url('work', `still-${sel}.jpg`, still.at), alt: `Picture for line ${sel + 1}`}) : h('p', {}, cur.voice ? 'Not drawn yet' : 'Pictures can be drawn once the voice is in.')), h('button', {disabled: running() || !cur.voice, onclick: () => run('still', sel)}, still ? 'Draw again' : 'Draw this line')),
          h('.lines', {}, h('.fields', {}, pick('Place', l, 'scene', O.scene, draw), pick('Camera', l, 'cam', O.cam), pick('Light', l, 'light', O.light), zoom(l)), people, h('.fields', {}, pick('Text card', l.card, 'type', O.card, draw), pick('Sound', l, 'sfx', O.sfx)), card)))),
      h('.panel', {}, h('div.row', {}, h('h2.grow', {}, 'Characters'), p.cast.length < 4 && act2('Add a character', () => { const n = p.cast.length; p.cast.push({name: `Character ${n + 1}`, hair: ['crop', 'bob', 'curly', 'bun'][n], fit: ['hoodie', 'cardigan', 'suit', 'field'][n], hat: 'none', specs: 'none', beard: 'none', stache: 'none', hairCol: ['#5a3a2a', '#d2783c', '#2e2a3a', '#c9a24a'][n], main: ['#2f7a8c', '#b8483c', '#4a5a8c', '#6a8a4a'][n], second: '#fbf6ec', accent: '#f0b63a', pants: '#2c3350'}); edit(); draw(); })),
        h('.cast', {}, p.cast.map((c, i) => h('.panel', {}, h('div.row', {}, h('div.grow', {}, text('Name', c, 'name', {maxLength: 40})), h('button', {'aria-label': `Remove ${c.name}`, onclick: () => { p.cast.splice(i, 1); for (const x of p.lines) x.who = x.who.filter((q) => q.c !== i).map((q) => ({...q, c: q.c > i ? q.c - 1 : q.c})); edit(); draw(); }}, '×')), h('.fields', {}, ['hair', 'fit', 'hat', 'specs', 'beard', 'stache'].map((k) => pick({fit: 'Clothes', specs: 'Glasses', stache: 'Moustache'}[k] ?? nice(k), c, k, O[k]))), h('.fields', {}, [['hairCol', 'Hair'], ['main', 'Clothes'], ['second', 'Shirt'], ['accent', 'Details'], ['pants', 'Trousers']].map(([k, t]) => text(t, c, k, {type: 'color'}))))))),
      h('.panel', {}, h('h2', {}, 'Signs in the sets'), h('.fields', {}, text('Workshop, top', p.signs.works, 0, {maxLength: 14}), text('Workshop, bottom', p.signs.works, 1, {maxLength: 14}), text('Pod, top', p.signs.pod, 0, {maxLength: 14}), text('Pod, bottom', p.signs.pod, 1, {maxLength: 14})))];
  },
  board() {
    const p = P(); if (!p.lines.length) return [h('.panel', {}, h('p', {}, 'Write the script first. Every line gets its own picture.'))];
    const marks = [], mark = act(async () => { await flush(); marks.forEach((f) => f()); }), due = h('button.main', {onclick: () => run('board')}), old = () => p.lines.filter((_, i) => !cur.stills[i]?.fresh).length;
    marks.push(() => { const n = old(); due.textContent = !n ? 'All pictures are up to date' : n === p.lines.length ? 'Draw all pictures' : `Draw ${n} changed ${n > 1 ? 'pictures' : 'picture'}`; due.disabled = running() || !cur.voice || !!cur.blocked || !n; });
    const cards = p.lines.map((l, i) => { const s = cur.stills[i], flag = h('span.flag'), img = s && h('img', {src: url('work', `still-${i}.jpg`, s.at), alt: `Picture for line ${i + 1}`, loading: 'lazy'}), size = () => { if (img) img.style.scale = l.zoom / s.zoom; };
      size(); marks.push(() => { flag.textContent = cur.stills[i] && !cur.stills[i].fresh ? 'Changed, draw again' : ''; });
      return h('.panel.frame', {}, h('.phone', {}, img || h('p', {}, 'Not drawn yet'), flag), h('p.small', {}, `${i + 1}. ${l.text}`), pick('Light', l, 'light', O.light, mark), zoom(l, size, mark), h('button', {onclick: () => { sel = i; go('scenes'); }}, 'Edit this scene')); });
    marks.forEach((f) => f());
    return [h('.panel', {}, h('div.row', {}, h('p.grow', {}, cur.voice ? 'Every picture of the video, in order. Change the light or zoom here, then draw the changed ones again.' : 'Add the voice recording first; then every picture can be drawn here.'), due)), h('.board', {}, cards), h('div.row', {}, h('button', {onclick: () => go('render')}, 'Next: render'))];
  },
  render() {
    const why = cur.blocked || (!cur.voice && 'Add the voice recording first.');
    return [why && h('p.note', {}, why), !why && !cur.voice.current && !running() && h('p.note', {}, 'The script changed after the recording. Rendering matches them again, but new or removed words need a new recording.'), h('.split', {}, h('.phone', {}, cur.preview ? h('video', {controls: true, src: url('work', 'preview.mp4', cur.preview)}) : h('p', {}, 'The preview shows here')), h('.lines', {},
      h('.panel', {}, h('h2', {}, 'Preview'), h('p.dim', {}, 'Small and quick, to check timing, pictures and sound.'), h('div', {}, h('button', {disabled: !!why || running(), onclick: () => run('preview')}, 'Make a preview'))),
      (cur.preview || cur.finals.length > 0) && h('.panel', {}, h('h2', {}, 'Ask for changes'), h('label', {}, 'Watched it? Say what to change, with the time or the words if you can', h('textarea', {rows: 4, value: wish, disabled: !!busy, placeholder: 'At 0:12 make it night and move closer. The helper should look worried when the narrator says "one face left".', oninput: (e) => (wish = e.target.value)})), ai('change', 'Change it with Claude', true),
        said && h('p.note', {}, said), before && h('div.row', {}, h('button', {disabled: !!why || running(), onclick: () => run('preview')}, 'Preview the changes'), h('button', {onclick: () => go('board')}, 'See the storyboard'), h('button', {disabled: !!busy, onclick: act(async () => { cur.project = before; before = null; said = ''; edit(); await flush(); draw(); say('Your version from before is back.', true); })}, 'Undo'))),
      h('.panel', {}, h('h2', {}, 'Cover words'), P().covers.map((c, i) => h('.fields', {}, text(`Cover ${i + 1}, white line`, c, 0, {maxLength: 30}), text('Yellow line', c, 1, {maxLength: 30})))),
      h('.panel', {}, h('h2', {}, 'Final video'), h('p.dim', {}, 'Full size (1080 by 1920) with covers and the posting kit. Every render is kept as a new version.'), h('div', {}, h('button.main', {disabled: !!why || running(), onclick: () => run('final')}, 'Render the final video'))))),
      cur.finals.length > 0 && h('.panel', {}, h('div.row', {}, h('h2.grow', {}, 'Finished files'), h('button', {onclick: act(() => api(at('/open'), 'POST', {}))}, 'Open the folder')), h('.covers', {}, h('video', {controls: true, src: url('renders', cur.finals[0]), style: 'height:360px;border-radius:10px'}), cur.covers.map(([f, v]) => h('img', {src: url('renders', f, v), alt: f}))), h('p.small.dim', {}, cur.finals.join(', ')), h('div', {}, h('button', {onclick: () => go('post')}, 'Next: posting')))];
  },
  post() {
    const k = P().kit, f = (label, key, rows, max) => { const n = h('span.small.dim'), c = () => (n.textContent = max ? `${k[key].length} of ${max}` : ''); c(); return h('div.lines', {}, text(label, k, key, {rows, after: c}), h('div.row', {}, h('button', {onclick: act(async () => { await navigator.clipboard.writeText(k[key]); say('Copied.', true); })}, 'Copy'), n)); };
    return [h('.panel', {}, ai('kit', k.ytTitle ? 'Write it again with Claude' : 'Write the posting kit with Claude', !k.ytTitle)), h('.panel', {}, f('YouTube title', 'ytTitle', 2, 100), f('YouTube description', 'ytDescription', 9), f('YouTube tags', 'ytTags', 3, 500), f('Instagram and Facebook caption', 'caption', 6), f('Pinned comment', 'pinned', 2), f('Instagram poll', 'igPoll', 2), f('Facebook poll', 'fbPoll', 2), f('Facts and notes', 'notes', 5)),
      P().draft && h('.panel', {}, h('h2', {}, 'Teach Claude from this video'), h('p.dim', {}, 'Claude compares its first draft with the script you kept and suggests what to remember.'), ai('learn', 'Find lessons'), lessons && (lessons.length ? lessons.map((x) => h('div.row', {}, h('p.grow', {}, x), h('button', {onclick: act(async (e) => { const b = e.target; b.disabled = true; await api('memory', 'POST', {note: x}); b.textContent = 'Remembered'; })}, 'Remember'))) : h('p', {}, 'Nothing new to learn from this one.')))];
  },
};
const act2 = (label, fn) => h('button', {onclick: fn}, label);
const go = act(async (t) => { await flush(); tab = t; draw(); $('#main').scrollTop = 0; });
async function memoryPage() {
  const m = await api('memory'); let t = m.text; const note = h('input', {placeholder: 'For example: end more videos on a question', 'aria-label': 'Something to remember'});
  return [h('h1', {}, 'Channel memory'), h('p.dim', {}, 'Claude reads this before every script, shot plan and posting kit. It also sees the names of your past videos, so topics do not repeat.'),
    h('form.row', {onsubmit: act(async (e) => { e.preventDefault(); if (!note.value.trim()) return; await api('memory', 'POST', {note: note.value}); say('Claude will remember that.', true); draw(); })}, h('div.grow', {}, note), h('button.main', {}, 'Remember')),
    h('.panel', {}, h('label', {}, 'Everything it knows', h('textarea', {rows: 22, value: t, oninput: (e) => (t = e.target.value)})), h('div', {}, h('button', {onclick: act(async () => { await api('memory', 'PUT', {text: t}); say('Memory saved.', true); })}, 'Save memory'))),
    h('.panel', {}, h('h2', {}, 'Connect Claude'), h('p', {}, 'The Claude buttons use your own Claude plan through Claude Code on this computer, and count toward the same limits as your chats. If they stop working, sign in again in Terminal:'), h('p', {}, h('code', {}, '~/.local/bin/claude auth login --claudeai')), h('p.small.dim', {}, '“Copy for Claude” works without any of this. This connection is for you only: do not share the app with it.'))];
}
function home() {
  const o = {title: '', topic: ''}; return [h('h1', {}, 'New video'), h('form.panel', {onsubmit: act(async (e) => { e.preventDefault(); const r = await api('projects', 'POST', o); list = await api('projects'); await open(r.slug); })}, h('label', {}, 'Name', h('input', {required: true, maxLength: 80, autofocus: true, placeholder: 'Why the lighthouse went dark', oninput: (e) => (o.title = e.target.value)})), h('label', {}, 'What is it about? (you can add this later)', h('textarea', {rows: 3, oninput: (e) => (o.topic = e.target.value)})), h('div', {}, h('button.main', {}, 'Create video'))),
    h('p.dim', {}, 'Script, voice, scenes, render, post. Videos are made and kept on this computer, in the faceless-shorts folder.')];
}
let turn = 0;
async function draw() {
  const me = ++turn, top = $('#main').scrollTop, inner = $('.list')?.scrollTop ?? 0;
  $('#side').replaceChildren(h('.brand', {}, h('img', {src: '/icon.svg', alt: ''}), 'Faceless Studio'), h('button', {'aria-current': page === 'home' ? 'page' : null, onclick: act(async () => { await flush(); page = 'home'; draw(); })}, '+ New video'), ...list.map((x) => h('button', {'aria-current': page === 'video' && x.slug === cur?.slug ? 'page' : null, title: x.title, onclick: act(() => open(x.slug))}, x.title)), h('.gap'), h('div', {id: 'usage'}), h('button', {'aria-current': page === 'memory' ? 'page' : null, onclick: act(async () => { await flush(); page = 'memory'; draw(); })}, 'Channel memory')); meterBox();
  let body;
  if (page === 'home') body = home(); else if (page === 'memory') { try { body = await memoryPage(); } catch (e) { return say(e.message); } if (me !== turn) return; }
  else { const p = P(), ok = {script: !cur.blocked, voice: cur.voice?.current, scenes: p.cast.length > 0, board: p.lines.length > 0 && p.lines.every((_, i) => cur.stills[i]?.fresh), render: cur.finals.length > 0, post: !!p.kit.ytTitle}; body = [h('h1', {}, p.title), h('.steps', {}, Object.entries({script: 'Script', voice: 'Voice', scenes: 'Scenes', board: 'Storyboard', render: 'Render', post: 'Post'}).map(([k, t]) => h('button', {'aria-current': k === tab ? 'step' : null, onclick: () => go(k)}, t, ok[k] && h('span.ok', {title: 'Done'}, '✓')))), VIEWS[tab]()]; }
  $('#main').replaceChildren(h('.page', {}, body)); $('#main').scrollTop = top; if ($('.list')) $('.list').scrollTop = inner; bar();
}
function bar() { $('#job').replaceChildren(...(running() ? [h('span', {}, `${job.step}${job.pct != null ? ` ${job.pct}%` : '…'}`), h('progress', job.pct != null ? {max: 100, value: job.pct} : {}), h('button', {onclick: act(async () => { job = await api('job', 'DELETE'); })}, 'Stop')] : [])); }
let ticking = false, known = null;
async function poll() {
  if (ticking) return; ticking = true; const was = job?.state;
  try { job = await api('job'); if (job && job.state !== 'running' && was === 'running' && known !== job.id) { known = job.id; if (job.state === 'failed') say(job.error); else if (job.notes.length) say(job.notes.join('\n')); else say('Done.', true); if (page === 'video') await reload(); else draw(); } else bar(); } catch (e) { say(e.message); }
  ticking = false;
}
setInterval(() => poll(), 1500);
await act(async () => { list = await api('projects'); job = await api('job'); })(); draw(); count();
