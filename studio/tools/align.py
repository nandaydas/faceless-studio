"""ElevenLabs mp3 -> levelled voice.wav + word times on whole frames.  usage: align.py <mp3> <project folder>   (run with the ~/.faceless-shorts/venv Python)"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'hotel-tv/tools')); from words import align, norm
R = sys.argv[2].rstrip('/') + '/'; TAIL = 1.05   # the picture runs on a beat after the last word
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', sys.argv[1], '-af', f'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,loudnorm=I=-14:TP=-1.5:LRA=11,apad=pad_dur={TAIL}', '-ar', '48000', '-ac', '1', R + 'public/voice.wav'], check=True)
pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', R + 'public/voice.wav', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)   # decoded here: this venv's PyAV is too old for faster_whisper
text = open(R + 'story/script.txt').read(); hi = re.search('[\u0900-\u097f]', text)   # the small model mishears too much Hindi
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', R + 'public/voice.wav', '-af', 'silencedetect=n=-38dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
quiet = list(zip(*[[float(x) for x in re.findall(k + r': ([0-9.]+)', log)] for k in ('silence_start', 'silence_end')]))
def pieces(end, most=12.0):   # Hindi letters fill Whisper's word limit long before its 30 s are over, and it skips the rest: it hears pieces of up to 12 s, cut in the longest pause of their second half
    cuts = [0.0]
    while end - cuts[-1] > most:
        a = cuts[-1]; q = [(e - s, (s + e) / 2) for s, e in quiet if a + most / 2 < (s + e) / 2 < a + most]; cuts.append(max(q)[1] if q else a + most)
    return [round(x, 2) for a, b in zip(cuts, [*cuts[1:], end]) for x in (a, b)]
seg, info = WhisperModel('deepdml/faster-whisper-large-v3-turbo-ct2' if hi else 'small.en', compute_type='int8').transcribe(pcm, word_timestamps=True, **({'language': 'hi', 'condition_on_previous_text': False, 'clip_timestamps': pieces(len(pcm) / 16000)} if hi else {'language': 'en'}))
heard = [(w.word.strip(), w.start, w.end) for s in seg for w in s.words]
script = [w for w in text.split() if w[0] != '[']
T = align(script, heard, 0.0, info.duration - TAIL)
# Whisper smears words over pauses: the first word after a real silence starts exactly where the sound comes back
T = [list(t) for t in T]
for s0, s1 in quiet:
    i = next((i for i, t in enumerate(T) if t[0] > s0 - 0.15), None)
    if i and T[i][0] - s1 < 0.5 and s1 < info.duration - TAIL:
        T[i][0] = s1; T[i - 1][1] = min(T[i - 1][1], s0 + 0.05)
for i in range(1, len(T)): T[i][0] = max(T[i][0], T[i - 1][0] + 0.12)
for i, t in enumerate(T): t[1] = max(t[0] + 0.08, min(t[1], T[i + 1][0] if i + 1 < len(T) else 1e9))
fr = lambda t: round(max(0, round(t * 30) / 30 - (0.0006 if t > 0.02 else 0)), 4)   # whole frames: camera and staging cut on the same one
json.dump([[w, fr(a), fr(b)] for w, (a, b) in zip(script, T)], open(R + 'words.json', 'w'))
h = {norm(x[0]) for x in heard}; print(json.dumps({'seconds': round(info.duration, 1), 'missing': [w for w in script if norm(w) and norm(w) not in h], 'heard': ' '.join(x[0] for x in heard)}))
