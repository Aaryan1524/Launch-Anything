# librosa beat tracking + per-frame RMS energy for an external music file. Usage: beats.py <wav> <fps>  → JSON on stdout
import sys, json, numpy as np, librosa
wav, fps = sys.argv[1], float(sys.argv[2])
y, sr = librosa.load(wav, sr=22050, mono=True)
tempo, frames = librosa.beat.beat_track(y=y, sr=sr, units="frames")
beats = librosa.frames_to_time(frames, sr=sr).tolist()
oenv = librosa.onset.onset_strength(y=y, sr=sr)
strength = [float(oenv[min(len(oenv) - 1, f)]) for f in frames]
ph = int(np.argmax([sum(strength[i::4]) for i in range(4)])) if len(strength) >= 4 else 0  # strongest bar phase = downbeats
hop = int(round(sr / fps)); rms = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop)[0]; rms = rms / (rms.max() or 1)
print(json.dumps({ "bpm": round(float(np.atleast_1d(tempo)[0]), 2), "beats": [round(b, 4) for b in beats], "downbeats": [round(b, 4) for b in beats[ph::4]], "energy": [round(float(e), 3) for e in rms], "fps": fps }))
