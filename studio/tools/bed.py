"""Soft music bed + CC0 sound effects chosen per line.  bed.py <project folder>  -> public/bed.wav   (~/tools/chatterbox-venv/bin/python)
Bed ~20 LU under the voice, low-passed, no reverb, ducked under speech; every cut gets a swish. Same recipe and levels as last-stark/tools/sfx_14.py."""
import glob, json, re, subprocess, sys
from pathlib import Path
import numpy as np, pyloudnorm as pyln
from scipy import signal
from scipy.io import wavfile
SR = 48000; R = sys.argv[1].rstrip('/') + '/'; A = str(Path(__file__).resolve().parents[2]) + '/assets/sfx_dl/'; KEN = A + 'kenney_impact/Audio/'; OGA = A + 'oga/'
P = json.load(open(R + 'story/project.json')); tl = open(R + 'story/timeline.ts').read()
SHOT = json.loads(re.search(r'SHOT_REAL[^=]*= (\{.*?\});', tl).group(1)); WORDS = json.loads(re.search(r'WORDS_REAL[^=]*= (\[.*?\]);', tl, re.S).group(1))
rate, voice = wavfile.read(R + 'public/voice.wav'); assert rate == SR and voice.ndim == 1; voice = voice / 32768.0
N = len(voice); meter = pyln.Meter(SR); LV = meter.integrated_loudness(voice); rng = np.random.default_rng(3)
tt = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f: signal.lfilter(*signal.butter(2, f / (SR / 2), 'low'), x)
env = lambda n, a, r: np.exp(-np.linspace(0, r, n)) * np.minimum(1, np.arange(n) / max(1, a * SR))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(buf, x, t, g=1.0):
    i = max(0, int(t * SR)); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n] * g
# music: plucked bass and pads; the mood picks chords and tempo
MOOD = {'mystery': (92, [[45, 52, 57], [41, 53, 57], [48, 52, 55], [43, 50, 59]]), 'playful': (112, [[48, 52, 55], [45, 52, 57], [41, 53, 57], [43, 50, 59]]), 'epic': (84, [[45, 52, 57], [43, 50, 59], [41, 53, 57], [40, 52, 56]]), 'calm': (76, [[48, 55, 64], [41, 53, 60], [45, 52, 60], [43, 50, 59]])}
bpm, chords = MOOD[P['mood']]; beat = 60 / bpm; bed = np.zeros(N); last = WORDS[-1][2]
def pluck(m, d=0.6):
    t = tt(d); f = hz(m); return lp((np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)) * env(len(t), 0.004, 8), 2200)
def pad(ms, d):
    t = tt(d); return lp(sum(np.sin(2 * np.pi * hz(m) * t) for m in ms), 1200) * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
for bar in range(int(N / SR / (beat * 4)) + 1):
    t0 = bar * beat * 4; c = chords[bar % 4]
    if t0 < last - 1: put(bed, pad(c, beat * 4 + 0.3), t0, 0.15)
    for k, m in enumerate([c[0] - 12, c[0] + 12, c[1] + 12, c[0] - 12, c[2] + 12, None, c[1] + 12, c[2] + 12]):
        t = t0 + k * beat / 2
        if m and t < last - 0.6: put(bed, pluck(m), t, 0.4 if m < 50 else 0.22)
sp = np.convolve(np.abs(voice), np.ones(int(0.28 * SR)) / (0.28 * SR), 'same')
bed = lp(bed * np.convolve(np.where(sp > 0.012, 0.25, 1.0), np.ones(int(0.18 * SR)) / (0.18 * SR), 'same'), 2200)
bed *= 10 ** ((LV - 20.0 - meter.integrated_loudness(bed)) / 20)
sfx = np.zeros(N)
def hit(path, t, db, dur=None, r=1.0):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = x[:int(dur * SR)] if dur else x; x = signal.resample_poly(x, 1000, int(1000 * r)) if r != 1 else x; put(sfx, x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20), t)
def synth(x, t, db): put(sfx, x / np.abs(x).max() * 10 ** (db / 20), t)
boom = lambda t, db, f=42, d=1.3: synth(np.sin(2 * np.pi * (f * tt(d) + 14 * (1 - np.exp(-tt(d) * 9)))) * env(int(d * SR), 0.004, 6), t, db)
def rumble(t, db, d=1.6): n = int(d * SR); synth(lp(rng.normal(0, 1, n), 420) * env(n, 0.05, 5), t, db)
SW = sorted(glob.glob(OGA + 'swishes/swishes/*.wav')); DING = OGA + 'bell_ding1/bell_ding1.wav'; assert SW
def noise(t, d, db, lo, hi, a=0.1, rel=0.3):   # steam, brakes
    n = int(d * SR); u = np.arange(n) / SR; synth(signal.lfilter(*signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'), rng.normal(0, 1, n)) * np.minimum(1, u / a) * np.minimum(1, (d - u) / rel), t, db)
def chuffs(t, d, r0, db0, r1, db1):   # steam engine: one puff per quarter turn, r beats a second, coming closer or going away
    u, k = 0.0, 0
    while u < d: q = u / d; noise(t + u, 0.16, db0 + (db1 - db0) * q - (0 if k % 4 == 0 else 4), 180, 1500, 0.008, 0.13); u += 1 / max(1.2, r0 + (r1 - r0) * q); k += 1
def crackle(t, d, db):   # burning wood: many tiny snaps
    n = int(d * SR); x = np.zeros(n); x[rng.integers(0, n, int(d * 26))] = rng.uniform(0.2, 1, int(d * 26)); synth(signal.lfilter(*signal.butter(2, [900 / (SR / 2), 7000 / (SR / 2)], 'band'), signal.fftconvolve(x, rng.normal(0, 1, 500) * np.exp(-np.arange(500) / 90))[:n]), t, db)
PLACE = {f'p{i + 1}': (q.get('object') or {}).get('height', 0) for i, q in enumerate(P.get('places', []))}
standing = {}   # the train of each place, by the same rule as trainAt in template/land.tsx
DOWN = re.compile(r'\W*(drop|fall|fell|collaps|faint|toppl|tumbl|slip|trip|crash|down\b|गिर|फिसल|लुढ|बेहोश)', re.I)
for i, l in enumerate(P['lines']):
    t = SHOT[f's{i + 1}']; end = SHOT.get(f's{i + 2}', last); k = l['sfx']; d = t + (0.35 if i else 0.08) * (end - t)   # d: when the main object starts to move, as in template/alive.tsx
    if i: hit(SW[i % len(SW)], t - 0.2, -29 if P['lines'][i - 1]['scene'] == l['scene'] else -21)   # the camera flies on, or into the next place
    big = PLACE.get(l['scene'], 0) > 2.8
    if l['move'] == 'drop' and not big: hit(KEN + 'impactMetal_medium_002.ogg', d + 0.42, -11); hit(KEN + 'impactMetal_light_001.ogg', d + 0.7, -21)
    if l['move'] == 'drop' and big: boom(d + 0.9, -11, 40, 1.4); rumble(d + 0.9, -15, 1.8)   # a piece of a building, as fallOf in template/alive.tsx
    if any(q['act'] == 'fall' for q in l['who']): w = [a for q, a, _ in WORDS if t - 0.01 <= a < end and DOWN.match(q)]; b = 0.8 + (max(t + 0.15, min(end - 1.1, w[0] - 0.32)) if w else t + 0.24 * (end - t)); boom(b, -14, 58, 0.5); hit(KEN + 'footstep_concrete_001.ogg', b, -13, r=0.7)   # a body hits the floor, as faintAt in template/alive.tsx
    ride, here = l.get('train', 'none'), standing.get(l['scene'], False)
    if ride == 'stop' and not here: D = min(4.2, (end - t) * 0.8); chuffs(t, D, 9, -30, 2, -20); noise(t + 0.3 * D, 0.7 * D, -30, 2600, 6500, 0.3, 0.5); noise(t + D, 1.3, -26, 1500, 7000, 0.02, 1.1); standing[l['scene']] = True
    if ride == 'pass': m = (end - t) / 2; (chuffs(t, 2 * m, 2, -20, 8, -28) if here else (chuffs(t, m, 11, -30, 11, -18), chuffs(t + m, m, 11, -18, 11, -30), rumble(t + m - 0.5, -21, 1.8))); standing[l['scene']] = False
    e = l.get('event', 'none')
    if e == 'fire': crackle(t, end - t + 0.6, -24); noise(t, end - t + 0.6, -26, 90, 700, min(3, end - t), 0.6)
    if e == 'flood': noise(t, end - t + 0.6, -24, 200, 2400, 1.2, 0.6); rumble(t, -20, 2.2)
    if e == 'buckle': rumble(t + 0.3 * (end - t), -18, 1.8); hit(KEN + 'impactMetal_medium_002.ogg', t + 0.3 * (end - t) + 0.3, -17, r=0.6)
    if any(q.get('loop', 'none') == 'none' for q in l.get('shifts', [])): hit(KEN + 'impactMetal_light_001.ogg', d + 0.05, -25); hit(KEN + 'impactMetal_medium_002.ogg', d + min(2.2, max(0.5, 0.85 * (end - d))) - 0.1, -22)
    for q in l['who']:
        if q['act'] == 'hammer':   # the strikes of the pose in engine/src/engine/chars/rig.tsx: every 14 frames
            for n in range(int(np.ceil(t * 30)), int(end * 30)):
                if (n + (5 + q['c'] * 4) * 3) % 14 == 0: hit(KEN + 'impactMetal_light_001.ogg', n / 30, -27, r=1.0 + 0.06 * (n % 3))
            break
    if l['move'] == 'shake': rumble(d, -15, 1.8)
    if k == 'boom': boom(t + 0.05, -9)
    if k == 'impact': hit(KEN + 'impactMetal_heavy_001.ogg', t + 0.05, -13, r=0.75)
    if k == 'ding': hit(DING, t + 0.08, -20, dur=0.9)
    if k == 'rumble': rumble(t + 0.05, -15, 2.0)
    if k == 'footsteps':
        for n in range(5): hit(KEN + f'footstep_concrete_00{n}.ogg', t + 0.2 + n * 0.24, -18)
    if k == 'splash': n = int(max(1, end - t) * SR); synth(lp(rng.normal(0, 1, n), 700) * (0.6 + 0.4 * np.sin(np.arange(n) / SR * 2.1)) * np.minimum(1, np.arange(n) / 9600), t, -25)
sfx *= min(1, 0.38 / (np.abs(sfx).max() + 1e-9)); mix = bed + sfx; mix *= min(1, 0.85 / np.abs(mix).max())
wavfile.write(R + 'public/bed.wav', SR, (np.stack([mix, mix], 1) * 32767).astype(np.int16)); print(f'bed {LV - meter.integrated_loudness(bed):.1f} LU under the voice')
