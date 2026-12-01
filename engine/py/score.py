# Original score + voice mix, synthesized from scratch (no samples, no licences), following the film's own timeline.
#   python score.py <film dir>   →  audio/music.wav, audio/voice.wav, audio/mix.wav
# Beat tags drive it: intro (pad, dark) · build (felt-piano arpeggio, quarters→eighths) · main (arp + bass) ·
# quiet (pad, open) · outro (resolve + bloom). Chords change on beat starts; ticks on UI actions; voice ducks the music.
import json, os, sys, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

d = sys.argv[1]
F = json.load(open(os.path.join(d, "film.resolved.json")))
END = F["meta"]["total"]; SR = 48000; N = int(END * SR)
MUS = F.get("music") or False
# v2: director.sound + the planned/measured beat grid (audio/beats.json) + optional external music bed
DIR = {}
if F.get("director") and os.path.exists(os.path.join(d, F["director"])): DIR = json.load(open(os.path.join(d, F["director"])))
SOUND = DIR.get("sound", {})
if MUS and SOUND: MUS = {**MUS, **{k: SOUND[k] for k in ("bpm", "key", "mood") if k in SOUND}}
GRID = json.load(open(os.path.join(d, "audio", "beats.json"))) if os.path.exists(os.path.join(d, "audio", "beats.json")) else None
EXT = SOUND.get("file") if SOUND.get("engine") == "file" else (os.path.join(d, "audio", "music-ext.wav") if SOUND.get("engine") == "ace-step" else None)
rng = np.random.default_rng(7)
tt = np.arange(N) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x, axis=0)
def sm(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def ramp(a, b): return sm((tt - a) / max(1e-6, b - a))
def place(buf, at, sig, pan=0.0, gain=1.0):
    i = int(round(at * SR))
    if i >= N: return
    if i < 0: sig, i = sig[-i:], 0
    n = min(len(sig), N - i); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + n, 0] += sig[:n] * gain * l * 1.414; buf[i:i + n, 1] += sig[:n] * gain * r * 1.414

def pad_voice(f, dur, rel=2.4):
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    env = np.minimum(1, t / 1.6) * np.where(t < dur, 1.0, np.exp(-(t - dur) / (rel / 3))); out = np.zeros(n)
    for det, ph in ((-5, 0.3), (0, 1.7), (5, 2.9)):
        ff = f * 2 ** (det / 1200)
        for h in range(1, 7): out += np.sin(2 * np.pi * ff * h * t + ph * h) * (1 / h) ** 1.35
    return out * (1 + 0.08 * np.sin(2 * np.pi * 0.17 * t + f)) * env / 6.0
def felt(f, vel=1.0, length=3.2):
    n = int(length * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for h in range(1, 11):
        fh = f * h * np.sqrt(1 + 0.00035 * h * h)
        if fh > 9000: break
        out += np.sin(2 * np.pi * fh * t) * (1 / h) ** 1.6 * np.exp(-t * (1.1 + 0.85 * h * (1.2 - 0.5 * vel)))
    out *= 1 - np.exp(-t / 0.004)
    return lp(out + lp(rng.standard_normal(n) * np.exp(-t / 0.012), 420) * 0.15, 2600 + 2600 * vel) * vel
def bass(f, dur):
    n = int((dur + 0.8) * SR); t = np.arange(n) / SR
    env = np.minimum(1, t / 0.09) * (0.75 + 0.25 * np.exp(-t / 0.6)) * np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.25))
    return (np.sin(2 * np.pi * f * t) + 0.38 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)) * env
def tick(freq=1150, length=0.12):
    n = int(length * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.018) + 0.5 * np.sin(2 * np.pi * freq * 2.71 * t) * np.exp(-t / 0.008) + hp(rng.standard_normal(n) * np.exp(-t / 0.002), 3000) * 0.25
def reverb_ir(rt=3.0, seed=1):
    r = np.random.default_rng(seed); n = int(rt * SR); t = np.arange(n) / SR; ir = np.zeros((n, 2))
    for c in range(2):
        noise = r.standard_normal(n) * np.exp(-6.9 * t / rt)
        ir[:, c] = lp(noise, 7000) * np.exp(-t / 0.35) + lp(noise, 2200) * (1 - np.exp(-t / 0.35))
    ir[: int(0.018 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(axis=0))
def conv(x, ir): return np.stack([fftconvolve(x[:, 0], ir[:, 0])[:N], fftconvolve(x[:, 1], ir[:, 1])[:N]], axis=1)

music = np.zeros((N, 2))
beats = F["beats"]
if MUS and beats:
    KEY = {"C": -2, "Db": -1, "D": 0, "Eb": 1, "E": 2, "F": 3, "Gb": 4, "G": 5, "Ab": -6, "A": -5, "Bb": -4, "B": -3}.get(MUS.get("key", "D"), 0)
    mood = MUS.get("mood", "calm"); BPM = MUS.get("bpm", 104 if mood == "bright" else 92); beat_s = 60 / BPM
    PROG = [[50, 57, 61, 64, 66], [47, 54, 57, 61, 62], [43, 50, 54, 57, 59], [45, 52, 59, 61, 64]]  # Dmaj9 Bm9 Gmaj9 Aadd9
    PROG = [[m + KEY for m in c] for c in PROG]
    # sections from beat tags (inherit forward; first = intro, last = outro)
    tags = []; cur = "intro"
    for i, b in enumerate(beats):
        cur = b.get("music") or (cur if i else "intro")
        if i == len(beats) - 1 and not b.get("music"): cur = "outro"
        tags.append(cur)
    # chord changes on beat starts (beats under 2.2 s ride the previous chord); the outro resolves home
    changes = []; ci = 0
    for i, b in enumerate(beats):
        if tags[i] == "outro": changes.append((b["t0"], PROG[0])); continue
        if not changes or b["t0"] - changes[-1][0] >= 2.2: changes.append((b["t0"], PROG[ci % 4])); ci += 1
    segs = [(a, changes[i + 1][0] if i + 1 < len(changes) else END, c) for i, (a, c) in enumerate(changes)]
    def chord_at(t):
        for a, b, c in segs:
            if a <= t < b: return c
        return segs[-1][2]
    def tag_at(t):
        for i, b in enumerate(beats):
            if b["t0"] <= t < b["t1"]: return tags[i]
        return tags[-1]
    pad = np.zeros((N, 2)); keys = np.zeros((N, 2)); low = np.zeros((N, 2)); fx = np.zeros((N, 2))
    for a, b, c in segs:
        for k, m in enumerate(c): place(pad, a, pad_voice(hz(m + 12 if k == 0 else m), b - a + 0.4), pan=(-0.45, -0.2, 0.0, 0.2, 0.45)[k], gain=0.9 if k else 0.55)
    if mood != "minimal":
        pattern = [0, 2, 1, 3, 2, 4, 3, 1]; k = 0
        if GRID and GRID.get("source") == "planned": BPM = GRID["bpm"]; beat_s = 60 / BPM
        # eighth-note slots: from the planned grid (which may be a tempo map that bends at cuts), else a steady tempo
        if GRID and GRID.get("source") == "planned" and GRID.get("beats"):
            bs = GRID["beats"]; slots = []
            for i, a in enumerate(bs):
                nx = bs[i + 1] if i + 1 < len(bs) else a + beat_s
                slots += [(a, True), ((a + nx) / 2, False)]
        else:
            slots = [(i * beat_s / 2, i % 2 == 0) for i in range(int(END / (beat_s / 2)) + 1)]
        first_build = next((b["t0"] for i, b in enumerate(beats) if tags[i] == "build"), 0)
        for t0, on_beat in slots:
            if t0 < 0 or t0 >= END - 1.0: continue
            tg = tag_at(t0)
            if tg not in ("build", "main"): continue
            if not on_beat and not (tg == "main" or t0 > first_build + 4): continue  # quarters early in a build, eighths after
            c = chord_at(t0); tones = [m + 12 for m in c[1:]] + [c[1] + 24]
            vel = (0.45 + 0.15 * rng.random()) * (1.0 if k % 4 == 0 else 0.72)
            place(keys, t0 + rng.normal(0, 0.006), felt(hz(tones[pattern[k % 8] % len(tones)]), vel), pan=0.25 * np.sin(k * 1.3), gain=0.55)
            k += 1
    for i, b in enumerate(beats):
        if b.get("accent") or (i == len(beats) - 1):
            notes = [62, 69, 74, 78] if i == len(beats) - 1 else [74, 78, 81]
            for j, m in enumerate(notes): place(keys, b["t0"] + 0.05 + j * 0.045, felt(hz(m + KEY), 0.8, 5.0), pan=(j - len(notes) / 2) * 0.18, gain=0.5)
    for a, b, c in segs:
        if tag_at(a + 0.01) == "main": place(low, a, bass(hz(c[0] - 12 if c[0] >= 47 else c[0]), b - a), gain=0.5)
    # a soft sub pulse on downbeats in main sections: the cut and the bar line land together
    if GRID and SOUND.get("pulse", True):
        n = int(0.42 * SR); tt_ = np.arange(n) / SR
        kick = np.sin(2 * np.pi * (48 + 70 * np.exp(-tt_ * 22)) * tt_) * np.exp(-tt_ * 9)
        for db in GRID.get("downbeats", []):
            if tag_at(db) == "main": place(low, db, kick, gain=0.55)
    for s in F["shots"]:
        for a in s["actions"]:
            if a.get("tick") or (a.get("do") in ("click", "drag") and a.get("tick") is not False):
                place(fx, a["t"], tick(1900, 0.06), pan=0.1, gain=0.035)
            if a.get("tick") == "part": place(fx, a["t"] + 0.1, tick(1100, 0.12), pan=0.35, gain=0.055)
    bright = np.full(N, 0.3)
    for i, b in enumerate(beats):
        lvl = {"intro": 0.25, "build": 0.55, "main": 0.95, "quiet": 0.6, "outro": 0.85}.get(tags[i], 0.6)
        bright += (lvl - 0.3) * (ramp(b["t0"] - 0.4, b["t0"] + 0.6) - ramp(b["t1"] - 0.4, b["t1"] + 0.6))
    bright = np.clip(bright, 0.1, 1.0)
    pad = lp(pad, 650) * (1 - bright[:, None]) + lp(pad, 3200) * bright[:, None]
    ir = reverb_ir(3.2)
    def verb(x, wet): return x * (1 - wet) + conv(x, ir) * wet * 1.6
    padW, keysW, lowW, fxW = verb(pad, 0.35), verb(keys, 0.32), lp(low, 1200), verb(fx, 0.25)
    def lvl(x): return np.sqrt((x ** 2).mean() + 1e-12)
    ref = lvl(padW)
    if lvl(keysW) > 1e-6: keysW *= (0.85 * ref) / lvl(keysW)
    if lvl(lowW) > 1e-6: lowW *= (0.5 * ref) / lvl(lowW)
    fxW *= (0.85 * ref) / max(lvl(keysW), 1e-6) if lvl(keysW) > 1e-6 else 1
    music = padW + keysW + lowW + fxW
    music = music - 0.3 * sosfilt(butter(2, [220, 480], "band", fs=SR, output="sos"), music, axis=0)
    music = hp(music, 32) * (ramp(-0.2, 0.7) * (1 - ramp(END - 1.2, END - 0.05)))[:, None]

if EXT and os.path.exists(EXT if os.path.isabs(EXT) else os.path.join(d, EXT)):
    import subprocess, tempfile
    src = EXT if os.path.isabs(EXT) else os.path.join(d, EXT); tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-ar", str(SR), "-ac", "2", "-f", "wav", "-acodec", "pcm_f32le", tmp], check=True)
    sr_, ext = wavfile.read(tmp); ext = ext.astype(np.float64)
    if ext.shape[0] < N: ext = np.vstack([ext, np.zeros((N - ext.shape[0], 2))])
    music = ext[:N] * (ramp(-0.2, 0.7) * (1 - ramp(END - 1.6, END - 0.05)))[:, None]
    print("score: external music bed", src)

# ---- SFX / foley stem from film.json sfx cues (procedural, licence-free) ----
def sfx_sig(kind):
    n = lambda s_: int(s_ * SR)
    if kind == "click": return tick(1900, 0.06) * 0.8
    if kind == "tick": return tick(1150, 0.1)
    if kind == "key":
        L = n(0.05); t_ = np.arange(L) / SR; return hp(rng.standard_normal(L) * np.exp(-t_ / 0.006), 1800) * 0.5 + np.sin(2 * np.pi * 2400 * t_) * np.exp(-t_ / 0.004) * 0.2
    if kind == "snap":
        L = n(0.12); t_ = np.arange(L) / SR; return hp(rng.standard_normal(L) * np.exp(-t_ / 0.012), 2500) * 0.7 + np.sin(2 * np.pi * 3200 * t_) * np.exp(-t_ / 0.01) * 0.25
    if kind == "sub":
        L = n(0.6); t_ = np.arange(L) / SR; return np.sin(2 * np.pi * (42 + 50 * np.exp(-t_ * 14)) * t_) * np.exp(-t_ * 5.5)
    if kind == "whoosh":  # soft, filtered and short: a breath of air, never a cartoon swoosh
        L = n(0.45); t_ = np.arange(L) / SR; env = np.sin(np.pi * np.clip(t_ / 0.45, 0, 1)) ** 2
        return lp(hp(rng.standard_normal(L), 400), 3200) * env * 0.35
    if kind == "pop":
        L = n(0.09); t_ = np.arange(L) / SR; return np.sin(2 * np.pi * (900 - 300 * t_ / 0.09) * t_) * np.exp(-t_ / 0.02)
    if kind == "chime": return felt(hz(86), 0.7, 2.0) * 0.6
    return tick(1500, 0.08)
sfx = np.zeros((N, 2))
for c in F.get("sfx", []):
    place(sfx, c["t"], sfx_sig(c.get("kind", "click")), pan=0.0, gain=0.5 * float(c.get("gain", 1)))
if np.abs(sfx).max() > 0: sfx = sfx + 0.12 * conv(sfx, reverb_ir(0.6, seed=9))

voice = np.zeros((N, 2)); active = np.zeros(N)
vpath = os.path.join(d, "voice", "voice.json")
V = json.load(open(vpath))["lines"] if os.path.exists(vpath) else {}
for v in F.get("voice", []):
    f = (V.get(v["id"]) or {}).get("file") or v.get("file")
    if not f or not os.path.exists(f): continue
    sr, x = wavfile.read(f); x = x.astype(np.float64)
    if np.abs(x).max() > 2: x /= 32768.0
    place(voice, v["at"], x)
    active[int(v["at"] * SR):min(N, int((v["at"] + len(x) / SR) * SR))] = 1
if active.any():
    voice = hp(voice, 80); voice = voice + 0.18 * sosfilt(butter(2, [2500, 5500], "band", fs=SR, output="sos"), voice, axis=0)
    voice = voice + 0.07 * conv(voice, reverb_ir(0.45, seed=5))
    # duck music under the voice: 80 ms attack, 500 ms release, −6 dB
    from scipy.signal import lfilter
    att, rel = np.exp(-1 / (0.08 * SR)), np.exp(-1 / (0.5 * SR)); env = np.zeros(N); e = 0.0
    for i in range(N):
        a = active[i]; e = a + (e - a) * (att if a > e else rel); env[i] = e
    music *= (1 - 0.5 * env)[:, None]
    sfx *= (1 - 0.3 * env)[:, None]
def rms(x, m=None):
    x = x if m is None else x[m > 0]
    return np.sqrt((x ** 2).mean() + 1e-12) if len(x) else 0.0
if active.any(): voice *= 0.16 / rms(voice, active)
if np.abs(music).max() > 0: music *= (0.06 if active.any() else 0.12) / max(rms(music), 1e-9)
sfx *= (0.05 / max(np.sqrt((sfx[np.abs(sfx).sum(axis=1) > 1e-4] ** 2).mean()) if np.abs(sfx).max() > 0 else 1, 1e-9)) if np.abs(sfx).max() > 0 else 1
mix = voice + music + sfx
peak = max(np.abs(mix).max(), 1e-9); g = 0.89 / peak
os.makedirs(os.path.join(d, "audio"), exist_ok=True)
for nm, x in (("mix", mix * g), ("music", music * g), ("voice", voice * g), ("sfx", sfx * g)):
    wavfile.write(os.path.join(d, "audio", nm + ".wav"), SR, x.astype(np.float32))
print(f"score: {END:.2f}s  voice lines={sum(1 for v in F.get('voice', []) if v.get('file') or v['id'] in V)}  music={'on' if MUS else 'off'}")
