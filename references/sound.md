# Voice, score and mix

## Voice

- Default: Kokoro `af_heart` at speed 0.95. It's local and offline after a one-time model download, and it is the highest-rated Kokoro voice. Others worth offering: `af_bella`, `am_michael`, `bf_emma`, `bm_george`. Set `"voice": { "voice": "...", "speed": 0.9–1.0 }`.
- **Each beat's `say` is one clip.** Lines are cached by text, voice and speed, so revising one line regenerates only that one.
- **Verification:** Whisper (small.en) transcribes every clip, and `lf check voice` fails below a 0.9 word match. Fix a mishearing by respelling the word in `say`, never by changing the caption:
  - "A.I." for AI;
  - "V six";
  - "six thousand";
  - "S-Q-L" or "sequel", whichever the team says.
- **Human voice:** put the user's recordings in `voice/own/<beat-id>.wav` (any sample rate, mono or stereo). They replace TTS for that beat, and are trimmed, measured and verified the same way. Give the user a per-line script with the file names.
- **Cloud TTS (ElevenLabs and others):** only with the user's explicit go-ahead and their key, because the script leaves the machine. Export one file per line into `voice/own/`.

Voice writing:
- Short sentences.
- A comma where a person breathes.
- Numbers spelled as spoken.
- No parentheses or symbols (Kokoro reads them oddly).

## Score

`py/score.py` writes an original score from the film's own timeline. It uses no samples, so there's nothing to license.

| Tag on a beat | Sound |
|---|---|
| `intro` | warm pad only, filtered dark |
| `build` | felt-piano arpeggio enters (quarters, then eighths) |
| `main` | arpeggio + bass + open pad |
| `quiet` | arpeggio stops, pad opens: use under the closing line |
| `outro` | chord resolves home, bell bloom on the end card |

- Chords change on beat starts and cycle Dmaj9 → Bm9 → Gmaj9 → Aadd9. Beats under 2.2 s ride the previous chord.
- `accent: true` blooms a chord at that beat.
- `"music": { "mood": "bright" }` raises the tempo to 104; `"minimal"` drops the arpeggio.
- `key` transposes everything.
- Actions with `"tick": "part"` get a soft tick, so each part placed in a build-up is felt. Clicks and drags get a quiet UI click.
- Stems are balanced by measured level: piano about 1.4 dB under the pad, bass 6 dB under, and bass fundamentals kept audible on laptop speakers.

## Mix and master

- The voice is high-passed at 80 Hz, gets a light 2.5–5.5 kHz presence lift, and a 7% small-room reverb, so it doesn't sound like dry TTS.
- The music ducks 6 dB under the voice (80 ms attack, 500 ms release).
- `lf master` compresses gently, **measures** integrated loudness, gains to **−16 LUFS**, limits with 4× oversampling (true peak ≤ −1.5 dBFS), and then measures again. `lf check audio` enforces −16 ± 1 LUFS and peaks ≤ −1 dBFS.
- `web-hero` films are delivered silent.

## Listen before posting

The score and mix are checked by measurement (levels, spectrum, loudness), not by ear. Always tell the user to listen to the final once before posting, and offer the stems (`audio/voice.wav`, `audio/music.wav`) for a licensed track instead.
