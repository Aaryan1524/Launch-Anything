# Human voiceover: one recording of the whole script (voice/human.wav|m4a|mp3), aligned with Whisper and cut into one clip per
# spoken beat (voice/own/<beat>.wav). The normal voice pipeline then measures/verifies them like any other line.
import json, os, re, sys, subprocess, tempfile, numpy as np
from scipy.io import wavfile
from faster_whisper import WhisperModel
d, src = sys.argv[1], sys.argv[2]
jobs = json.load(open(os.path.join(d, "voice", "jobs-human.json")))
tmp = tempfile.mktemp(suffix=".wav"); subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-ac", "1", "-ar", "48000", tmp], check=True)
sr, x = wavfile.read(tmp); x = x.astype(np.float32) / (32768.0 if x.dtype == np.int16 else 1.0)
m = WhisperModel("small.en", device="cpu", compute_type="int8")
from scipy.signal import resample_poly
segs, _ = m.transcribe(resample_poly(x, 1, 3).astype(np.float32), beam_size=5, word_timestamps=True, language="en")
W = [(re.sub(r"[^a-z0-9']", "", w.word.lower()), w.start, w.end) for s in segs for w in s.words]
W = [w for w in W if w[0]]
norm = lambda s: [t for t in re.sub(r"[^a-z0-9' ]", " ", s.lower().replace("’", "'")).split() if t]
def lcs(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a)):
        for j in range(len(b)): dp[i + 1][j + 1] = dp[i][j] + 1 if a[i] == b[j] else max(dp[i][j + 1], dp[i + 1][j])
    return dp[-1][-1]
os.makedirs(os.path.join(d, "voice", "own"), exist_ok=True)
cur = 0
for j in jobs:
    want = norm(j["text"]); L = len(want); best = (0, None)
    for s in range(cur, min(len(W), cur + 60)):
        for e in range(s + max(1, int(L * 0.6)), min(len(W), s + int(L * 1.5) + 2) + 1):
            sc = 2 * lcs(want, [w[0] for w in W[s:e]]) / (L + (e - s))
            if sc > best[0]: best = (sc, (s, e))
    if not best[1]: print(f"  {j['id']}: NOT FOUND in the recording"); continue
    s, e = best[1]; a = max(0, int((W[s][1] - 0.06) * sr)); b = min(len(x), int((W[e - 1][2] + 0.18) * sr))
    wavfile.write(os.path.join(d, "voice", "own", f"{j['id']}.wav"), sr, x[a:b])
    print(f"  {j['id']:<22} {W[s][1]:6.2f}–{W[e-1][2]:6.2f}s  match={best[0]:.2f}")
    cur = e
