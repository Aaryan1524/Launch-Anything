---
name: launch-film
description: Direct and render a launch, feature, release, build-in-public or explainer film for the repository you're in. It is filmed from the product's REAL UI, terminal and code, and art-directed from scratch for this film (bespoke shots in GSAP, Three.js, WebGL, Rough.js and Blender; its own type, colour, motion and sound), on a frame-exact deterministic engine with voice-driven timing and 29 quality gates. It shows the real product wherever there is one: pins on real findings, real before/after, real terminal output. It runs a short taste-first intake (references, the magic moment, clichés to reject), auditions three different visual mediums as real frames, takes your changes, then renders 16:9, 4:5 and 9:16 cuts. Use it whenever someone wants a launch video, product video, demo, feature clip, release trailer, explainer, "a video for X/LinkedIn/Shorts" or a README hero video, even if they just say "make a video for this repo". Not for editing existing footage, screen-recording a meeting, or AI-generated video.
argument-hint: "[what to make, e.g. a 45 s launch film for X, or describe the video you picture; --playbook <name>; --series]"
license: MIT
compatibility: macOS or Linux, Node.js 20+, Chrome, FFmpeg, Python 3.10+. Free and local; no API keys. Optional power-ups (VHS, Blender, librosa, Chatterbox, ACE-Step) are reported by `lf doctor`. Setup: bash ~/.claude/skills/launch-film/scripts/setup.sh
---

# Launch Film (v2)

Every film gets its own art direction and its own shots, on an engine that never lies and never drifts. Two layers:

- **Locked (the engine guarantees it):**
  - factual accuracy: every number comes from `data.json` or a file;
  - real product footage;
  - voice-driven timing;
  - frame-exact capture (byte-identical at any render speed);
  - −16 LUFS loudness;
  - all 29 gates.
- **Bespoke (you design it per film, in `director.json` and `shots/*.mjs`):** visual medium, layout grammar, typography, motion physics, camera, light and texture, optics, sound design.

`history.json` remembers the last films, so film #2 can't be a reskin of film #1.

Read the playbook for the film's purpose before anything else (`playbooks/`):
- `product-launch`: 45–75 s
- `feature-drop`: 15–30 s
- `oss-release`: 30–60 s
- `build-in-public`: 20–45 s
- `deep-explainer`: 60–120 s

## Starting it

Whatever the user typed after `/launch-film` is their first answer: platform, length, goal, a picture in their head, `--playbook <name>`, or `--series` (allows repeating a past film's look on purpose). Use it, and skip any question it already answers. If they typed nothing, start at step 1 and send the "here is what I found" message before asking anything.

## The one idea that matters

**Truth is locked; taste is bespoke.** Film the real thing. Prove every number. Then design this film as if no template existed.

**Show, don't tell.** A number on a black card is weaker than the thing itself. If the product has something to film, film it; use the ready-made real shots in `lib/builtin/` wherever they fit the product, and only where they fit:

| The product has… | Capture it with | Show it with |
|---|---|---|
| a UI with things worth pointing at (findings, states, a feature) | `lf capture` with `"still": true` and `marks` (each mark cites the file its label comes from) | `@builtin/page-pins.mjs`: the camera eases onto each real element, outlines it, labels it |
| two real states (before/after a fix, v1/v2, slow/fast) | two `lf capture` stills or clips | `@builtin/before-after.mjs`: a wipe, with numbers read from `data.json` by path |
| a CLI or a command that tells the story | `lf term`: the command is actually run and its output recorded with timing | `@builtin/terminal.mjs`: typed, then the real output; `anchor` scrolls to the line that matters |
| an interaction to watch | `lf capture` (video, cursor log) or `lf vhs` | `clip:` (`@builtin/video-shot.mjs`, macro zoom on clicks) |

Then, for what can't be filmed:
- real code morphing token by token (`lf code`);
- real data drawn with D3 or Rough.js;
- a Blender hero clip, for physical or architectural ideas only.

Not every product has a UI or a CLI. Declare what's real in `film.json` → `"filmable"` from the dossier, and `taste 5` holds the film to it: at least 40% real footage when there's a UI, 30% for a terminal or artifacts only, and 60% of those for explainers and build-in-public. A library with nothing to film may be all type, and the script must say so.

Never draw a UI that doesn't exist. Never generate footage.

## Workflow

1. **Dossier.** Read the repo: README, manifest, docs, examples, CHANGELOG, CLI `--help`, how to run it. Write `launch/<id>/dossier.md` (`templates/dossier.md`) and `data.json`, which holds every provable fact with its source (file path or command). Start the product if you can. Note what is really filmable (`ui`, `terminal`, `artifacts`) and the moments worth pinning (real findings, real before/after states, a command whose output tells the story). Run `lf doctor` once. Then send one short message:
   - what it is;
   - 3–6 provable features;
   - what's filmable for real;
   - 2–3 visual ideas the data suggests.
2. **Playbook.** Use `--playbook` if given, or infer it from the goal and confirm it in the intake turn. Load `playbooks/<name>.md`; its beat skeleton is the spine.
3. **Taste-first intake.** At most one plain-text turn, then 3–5 sharp questions; see `references/intake.md`.
   - Ask for 0–4 **references** (URLs, images, short clips, or words), optional **raw human inputs** (a voice memo, B-roll, a sketch photo), and **platforms**.
   - Run `lf intake <dir> <refs…>` and open `refs/sheet.jpg`. Study pacing, type and composition, then write what you take from each reference (qualities, never looks).
   - Then ask only what the repo and references can't answer: the thesis in one sentence, the single unforgettable **magic moment**, audience sophistication, clichés to reject.
4. **Anti-repeat.** Run `lf history`. None of the three directions may reuse the `visual_medium`, `font_pair`, `palette_family` or `opening_hook` of the last 3 films, unless `--series`.
5. **Three-medium audition.** Write three genuinely different *mediums*, not palettes, as `directions/A|B|C/` mini-films, each with its own `director.json` and 1–2 real shot modules using real repo assets. Run `lf board <dir>`, which renders real frames side by side and opens them.
   - Examples: editorial print with Rough.js · lit 3D glass stage with real captures · kinetic brutalist terminal cinema · risograph halftone · blueprint diagram.
   - The user picks one or mixes them. Compile the film's **`director.json`**, its art-direction bible (`references/director.md`): type pairing, grid and negative space, eases and motion tempo, camera grammar, light and texture, colour tokens, optics, sound, and **never** rules.
6. **Script, shots, storyboard: the approval gate.**
   - Write `film.json` (v2: `"version": 2`, `"filmable"`, shots with `module: "shots/NN_name.mjs"`, a real built-in such as `@builtin/page-pins.mjs`, or `clip`/`renderer: "blender"`, and beats with `say`, `cues`, `sfx`). Build the magic moment from real footage whenever the product has it.
   - Write one ES module per bespoke shot following the contract in `references/shots.md`, using `lf/motion`, `lf/stage3d`, `lf/shaders`, `lf/code`, `lf/diagram`.
   - Then run, in order: `lf check spec`, `lf voice`, `lf beats`, `lf preview`.
   - Present: the logline, length, `script.md`, `renders/storyboard.png` (real frames), the medium and its never-rules, what's real and what's compressed, and which claims are proven by what. Ask: approve, change copy, change shots, or change look and sound.
7. **Revise until approved.** Edit `film.json`, `director.json` and `shots/*` only. Re-run `lf voice` (cached), `lf preview`, then `lf check <dir> taste`. No final render without a clear yes.
8. **Make.** Run `lf make <dir>`: voice → beats (the score fits the cuts) → score and SFX → measured energy → frame-exact 2× final (shutter blur where shots ask) → optical finish → master, for every aspect → `check all`, the 24 v1.1 gates plus 5 taste gates. When it passes, the film is recorded to `history.json` with a contact sheet.
9. **Look like a critic.** Pull 6–8 frames per aspect from the **final** files and open them:
   - Is it obviously this film, not a template?
   - Is the magic moment unmistakable?
   - Is text legible at phone size?
   - Is nothing half-loaded?
   - Does anything break a never-rule?
   
   A green check is not this step.
10. **Hand over.** Give the paths per aspect (1× and 2× master), the length and loudness, what's real versus compressed, "listen before posting", and post copy if wanted.

## What this skill decides for you

| Decision | Default | Ask? |
|---|---|---|
| Playbook | inferred from the goal | confirm in the intake |
| References, human inputs, platforms | none · none · X 16:9 | **Ask** (one turn) |
| Thesis, magic moment, audience, clichés to reject | drafted from the dossier | **Ask** (3–5 questions) |
| Visual medium and art direction | 3 different mediums auditioned as real frames | **Ask** (pick or mix) |
| Voice | Kokoro `af_heart`; `human` (one recording, aligned by Whisper); `command` (any local TTS); `chatterbox` | ask only if they want their own voice |
| Music | procedural score fitted to the cuts; `file` or `ace-step` if provided or installed | no |
| Aspects | from the platforms: `16:9`, `4:5`, `1:1`, `9:16` | no |
| Loudness, capture, determinism, gates | −16 LUFS · 2× lossless · frame-locked · 29 gates | no |

## Rules (short form)

All 24 v1.1 rules still hold (`references/craft.md` tells their stories). v2 adds:

- **Never reuse the last three films' medium, font pair, palette or hook** (`taste 2`, `history.json`). *Why:* film #2 looked like a reskin of film #1.
- **Something changes every ≤ 3.5 s, and consecutive shots differ in silhouette** (`taste 1`). *Why:* both v1 films had 4–5 dead stretches each.
- **Show the real product when there is one** (`taste 5`). Pin labels must cite a recorded file; terminal shots replay real recorded output, compressed only as needed and labelled as such. *Why:* the first two v2 proof films were 0% product and read as title cards, duller than the v1 films that showed the real pages.
- **Cuts and slams land on the music or a spoken word, within ±60 ms** (`taste 3`). The procedural score fits its tempo to your cuts; external music snaps cuts later by up to 120 ms.
- **Text stays inside the platform safe zone and passes WCAG AA, measured from pixels** (`taste 4`), in every aspect ratio.
- **Shot modules are pure functions of time.**
  - Use `ctx.rng`, not `Math.random`.
  - Use `state.t`, not timers.
  - No network.
  - Only director colours.
  - No `will-change` or `force3D` (promoted layers re-rasterise on wall-clock heuristics).
  
  `lf check taste` lints this. *Why:* the determinism proof found exactly these four sources of drift.
- **No AI-generated video, ever.** Blender, Three.js and shaders build things; they never fake the product.

## When something is missing

| Situation | What to do |
|---|---|
| A POWER-UP is missing | `lf doctor` prints the install line; the fallback is active (JS onsets instead of librosa, terminal element instead of VHS, no Blender shot, Kokoro instead of Chatterbox, procedural score instead of ACE-Step). |
| No UI at all | rungs 3–5: VHS terminal, code morphs, data drawn from `data.json`; say so in the script |
| User has their own voice | put the recording at `voice/human.wav` and set `"voice": {"engine": "human"}`; Whisper aligns and cuts it per beat |
| User has a music track | set `director.sound = {"engine": "file", "file": "audio/track.wav"}` and `"snap": true` in film.json |
| An old v1 film | it still renders on the v1 path unchanged (no `version: 2`) |

## Commands

`lf` stands for `node ~/.claude/skills/launch-film/engine/lf.mjs`.

| Command | Use it for |
|---|---|
| `lf doctor` | CORE vs POWER-UP tools, with install lines |
| `lf intake <dir> <refs…>` | reference URLs, images and clips → frames and `refs/sheet.jpg` |
| `lf history [add <dir>]` | the last films (anti-repeat) |
| `lf board <dir>` | the 3-medium audition from `directions/*` |
| `lf capture <dir> spec.json` · `lf term <dir> spec.json` · `lf vhs <dir> spec.json` · `lf code <dir>` | real UI capture (video, or a still with tracked marks) · a real command run and recorded · VHS terminal video · code morphs |
| `lf voice` · `lf beats [music]` · `lf preview` · `lf make` | the film |
| `lf check <dir> [spec\|voice\|timing\|preview\|final\|audio\|taste\|all]` | gates; exits 1 on FAIL |

## References

- `references/intake.md` (step 3): the taste-first intake. The one turn, how to study references, the 3–5 question bank.
- `references/director.md` (step 5): `director.json`, the medium catalogue, and how to write never-rules that bite.
- `references/shots.md` (step 6): the shot-module contract, `state`, `ctx`, the libraries, patterns, and the determinism rules.
- `references/spec.md`: film.json fields, the time grammar, beats, cues, sfx, and the v1 overlay elements still available.
- `references/sound.md`: voice modes, the beat grid, the score, SFX kinds, ducking, loudness.
- `references/checks.md`: all 29 gates, their fixes, and the look protocol.
- `references/story.md` (step 6): story spines, pacing and copy for the script.
- `references/craft.md`: the stories behind the 24 v1.1 rules. `references/capture.md`: filming real products.
- `playbooks/*.md`: the spine, pacing, aspects and never-dos per film type.
