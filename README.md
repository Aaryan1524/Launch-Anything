# Launch Film

An agent skill that makes a clean, editorial launch video for the repository you're in — filmed from the product's real running UI, with burned-in captions, a verified voiceover and an original score.

```
/launch-film
```

It reads your repo, interviews you (purpose, platform, audience, story, what to show and never show, look and sound), writes a script with a storyboard of **real rendered frames**, takes your changes, then renders a frame-exact 2× master and a 1× delivery, mastered to −16 LUFS, and checks it.

## Install

```sh
git clone <this repo> ~/.claude/skills/launch-film     # or copy the folder
bash ~/.claude/skills/launch-film/scripts/setup.sh      # node deps, python venv (numpy, scipy, faster-whisper), tool check
```

Needs Node.js 20+, Google Chrome, ffmpeg, Python 3.10+. The voice (Kokoro) downloads its model once (~330 MB) and then runs offline.

## Try it

- In any repo: "make a launch video for this repo, mainly for X".
- Examples: `examples/tiny` (12 s, stage only) and `examples/visualize-launch` (42 s, flagship, films a real 3D product page).

```sh
cd ~/.claude/skills/launch-film/engine
node lf.mjs make ../examples/tiny        # voice → 2× picture → score → master → checks
```

## Known gaps

- The score is checked by measurement, not by ear — listen once before posting.
- Fetches and websockets run on wall-clock time while the film runs on a virtual clock; load data before frame one.
- Times New Roman comes from the system (macOS ships it); elsewhere it falls back to Tinos / Liberation Serif.

Fonts: Instrument Serif, Manrope, IBM Plex Mono and Playfair Display SC are under the SIL Open Font License. Code: MIT.
