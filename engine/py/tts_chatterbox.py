# Chatterbox (MIT, expressive local TTS) adapter. Usage: tts_chatterbox.py <text> <out.wav> [exaggeration] [voice_ref.wav]
import sys, torchaudio
from chatterbox.tts import ChatterboxTTS
import torch
dev = "mps" if torch.backends.mps.is_available() else "cpu"
m = ChatterboxTTS.from_pretrained(device=dev)
kw = {"exaggeration": float(sys.argv[3]) if len(sys.argv) > 3 else 0.5}
if len(sys.argv) > 4: kw["audio_prompt_path"] = sys.argv[4]
wav = m.generate(sys.argv[1], **kw)
torchaudio.save(sys.argv[2], wav, m.sr)
