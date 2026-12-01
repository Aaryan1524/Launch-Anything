# Trim each voice clip to its speech, resample to 48 kHz, and verify it with Whisper: the transcript must match the
# script (failure #13: TTS mispronunciations like "AI", "V6", "6,000 rpm" are caught here, not by the audience).
import json, sys, re, os, numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from math import gcd
d = sys.argv[1]
jobs = json.load(open(os.path.join(d, "voice", "jobs.json")))
os.makedirs(os.path.join(d, "voice", "trim"), exist_ok=True)
try:
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
except Exception as e:
    model = None; print("voice.py: Whisper unavailable (", e, ") — durations only, no word timings or verification")
NUM = {"0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten", "30": "thirty", "100": "hundred", "300": "three hundred", "1000": "thousand", "6000": "six thousand"}
def words(s):
    s = s.lower().replace("’", "'").replace("-", " ")
    s = re.sub(r"(\d),(\d)", r"\1\2", s)
    s = re.sub(r"\b((?:[a-z]\.){2,})", lambda m: m.group(1).replace(".", ""), s)  # "A.I." / "Q.A." are respellings: compare as "ai" / "qa"
    toks = re.findall(r"[a-z0-9']+", s)
    out = []
    for t in toks:
        out += (NUM.get(t) or (spell(int(t)) if t.isdigit() and len(t) < 7 else t)).split()
    return out
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def spell(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + (" " + ONES[n % 10] if n % 10 else "")
    if n < 1000: return ONES[n // 100] + " hundred" + (" " + spell(n % 100) if n % 100 else "")
    return spell(n // 1000) + " thousand" + (" " + spell(n % 1000) if n % 1000 else "")
def similarity(a, b):
    # word-level LCS ratio
    m, n = len(a), len(b)
    if not m or not n: return 0.0
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m):
        for j in range(n):
            dp[i + 1][j + 1] = dp[i][j] + 1 if a[i] == b[j] else max(dp[i][j + 1], dp[i + 1][j])
    return 2 * dp[m][n] / (m + n)
lines = {}
for j in jobs:
    sr, x = wavfile.read(j["raw"]); x = x.astype(np.float64)
    if x.ndim > 1: x = x.mean(axis=1)
    if np.abs(x).max() > 2: x /= 32768.0
    env = np.convolve(np.abs(x), np.ones(max(1, sr // 100)) / max(1, sr // 100), mode="same")
    idx = np.where(env > max(env.max() * 0.02, 1e-4))[0]
    a = max(0, idx[0] - int(0.04 * sr)); b = min(len(x), idx[-1] + int(0.12 * sr))
    seg = x[a:b]
    g = gcd(48000, sr); y = resample_poly(seg, 48000 // g, sr // g).astype(np.float32)
    f = os.path.join(d, "voice", "trim", j["id"] + ".wav"); wavfile.write(f, 48000, y)
    rec = {"file": f, "dur": round(len(y) / 48000, 3), "text": j["text"], "own": j.get("own", False), "words": [], "heard": None, "match": None}
    if model is not None:
        g2 = gcd(16000, sr); y16 = resample_poly(seg, 16000 // g2, sr // g2).astype(np.float32)
        segs, _ = model.transcribe(y16, beam_size=5, word_timestamps=True, language="en")
        ws = [(w.word.strip(" .,:;?!\"'").lower(), round(w.start, 3), round(w.end, 3)) for s in segs for w in s.words]
        rec["words"] = ws
        rec["heard"] = " ".join(w[0] for w in ws)
        rec["match"] = round(similarity(words(j["text"]), words(rec["heard"])), 3)
    lines[j["id"]] = rec
    flag = "" if rec["match"] is None or rec["match"] >= 0.9 else "   <-- MISMATCH"
    print(f"  {j['id']:<22} {rec['dur']:5.2f}s  match={rec['match']}  heard: {rec['heard']}{flag}")
json.dump({"lines": lines}, open(os.path.join(d, "voice", "voice.json"), "w"), indent=1)
