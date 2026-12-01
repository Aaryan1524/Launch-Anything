# Voice, score and mix

## v2 at a glance
- **Voice modes** (`film.voice.engine`):
  - `kokoro` (default, local);
  - `human`: one recording of the whole script at `voice/human.wav|m4a|mp3`. Whisper finds each line and cuts it to `voice/own/<beat>.wav`, then it's verified like any line;
  - `command`: any local TTS, e.g. `"cmd": "pocket-tts --text {text} --out {out}"`;
  - `chatterbox`: expressive local, if installed; `exaggeration` 0–1, optional reference `ref`.
- **Beat grid** (`audio/beats.json`, from `lf beats`):
  - with the procedural score, the grid is *solved so beats land on the shot cuts and named cues*:
    - first one steady tempo (±8% of `director.sound.bpm`);
    - if any cut still misses by more than 30 ms (usual with voice-driven cuts), a **tempo map**: every cut becomes a bar line, and each section takes the whole number of beats closest to one shared tempo, searched within ±15% of the director's bpm and weighted toward it. Cut residuals are then 0 ms. In practice sections bend about ±7% around that tempo; the riso proof film landed at 72 bpm against a requested 84, with sections between 66 and 77. `lf beats` prints the result. The arpeggio, downbeat pulse and `state.beatPulse` all follow the map;
  - with external music (`director.sound.engine: "file"` or `"ace-step"`), librosa measures the grid, and `film.snap: true` moves cuts later onto beats (≤ 120 ms, never clipping speech);
  - after the score renders, `lf energy` replaces the planned energy with measured RMS.
  
  Shots read `state.beatPulse`, `state.isDownbeat` and `state.audioEnergy`.
- **SFX / foley stem:**
  - cue it on beats: `"sfx": [{ "at": "word:ship", "kind": "snap", "gain": 1 }]`;
  - kinds: `click`, `tick`, `key`, `snap` (shutter), `sub` (low hit), `whoosh` (a soft breath of air, never a cartoon swoosh), `pop`, `chime`;
  - SFX duck 3 dB under the voice; music ducks 6 dB.
- **Downbeat pulse:** a soft sub kick on downbeats in `main` sections (`director.sound.pulse: false` to remove it).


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
