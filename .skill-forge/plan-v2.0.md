# launch-film v1.1 → v2.0 migration plan (Phase 0 audit, 2026-11-28)

Status: AWAITING BUILDER SIGN-OFF. No v1.1 engine file has been modified.

## Audit facts

**Inventory (v1.1):** SKILL.md (178 lines) · engine: lf, resolve, voice (+py/voice.py), record, clock, runtime, scenes, storyboard, board, score (py/score.py), master, check, presets (~1,900 lines) · 7 references · 3 examples (tiny, visualize-launch, kit-demo) · 3 eval cases · 11 fonts already in engine/assets/fonts (5 v1.1 + 6 downloaded for v1.2). Not a git repo. lf commands: doctor, init, resolve, script, voice, preview, stills, final, score, master, check, make, board, self-test.

**The 24 rules (must not regress):**
1. CSS transitions disabled; all motion from virtual t
2. Virtual clock (rAF, timers, performance.now, Date.now)
3. Transform canvas only; flat page background
4. Mask reveals start at 125%
5. Emphasis swallows trailing punctuation
6. Captions in one slot, clear of the subject
7. Cursor moves x-first
8. No mid-film theme switch
9. Measure only visible elements
10. Claims need proof (`claim` + `proof`)
11. `brief.excluded` is checked
12. One timeline from measured voice durations
13. Whisper match ≥ 0.9
14. Stems balanced by RMS; bass ≥ ~98 Hz
15. −16 LUFS, TP ≤ −1.5
16. Everything lives in `launch/`, never temp
17. Relative `at` expressions, resolved times
18. Look at frames from the FINAL file
19. Fonts loaded before frame 0
20. ≤ 7 words, one idea per beat, ≥ 1.2 s hold
21. `__lfAudit` visibility audit
22. Kit scenes from data; text-only ≤ 1/3, never two in a row; ≤ 3 scene types
23. Terminal output prompt and ≥ 1.5 s
24. Vision question, follow-ups and direction board in the interview

Implemented checks today: spec (slop, length, excluded, claim/proof, text-only, scene count, typed-in data, raw colour, empty terminal, brief length), voice, timing (captions, terminals), render (errors, missing targets, visibility, fonts), deliverable, audio. `lf self-test` covers 8 fault types.

**Determinism probe** (virtual 500 ms over 3,750 ms of wall time):
| Medium | v1.1 behaviour | Fix proven in probe |
|---|---|---|
| CSS animations / transitions | DRIFT (x = 1000 px, expected 250); v1.1 hides this by disabling all animation, which also kills the product's own motion | each frame: `document.getAnimations()` → pause + `currentTime = t` → x = 250 exactly |
| WebGL via rAF | LOCKED (500 ms) | none needed |
| `<video>` | FROZEN at 0 (clock pauses play) | `pause(); currentTime = t; await seeked` → 0.500 exactly |
| CDP `HeadlessExperimental.beginFrame` | not in Google Chrome (new headless) | Playwright chrome-headless-shell 1243 has it, but the target closed on the first call (needs `Target.createTarget({enableBeginFrameControl:true})`). Phase 3 investigates; the proven fallback stays the default |

**Local tools:** node, ffmpeg, python3 (venv with numpy, scipy, faster-whisper), Chrome, Playwright browsers present. Missing (all free): librosa (pip), gsap, three, shiki, shiki-magic-move, roughjs, d3, tone, playwright (npm), VHS (brew), Blender (brew cask), ACE-Step (pip/git, multi-GB).

## Risks and recommended adjustments to the mission

1. **Bespoke shot modules move the slop risk from presets into code.** Guard it with:
   - `director.json` "never do" rules, checked by a lint on shot modules (no raw hex outside director tokens, no `Math.random` without the seeded `ctx.rng`, no wall-clock APIs, no network);
   - the taste gates;
   - history anti-repeat;
   - all 24 gates.
2. **±60 ms transient sync gate.** Whisper word timestamps are only accurate to about ±50–100 ms, so a measured ±60 ms gate would be flaky. Recommendation: gate the resolver's *scheduled* cue times (deterministic) against word and beat times at ±60 ms, and only warn on measured offsets.
3. **Beat snapping.** With the procedural score, the music can be *fitted to the cuts* (tempo and phase solved from cut times), which is better than moving cuts. Snap ±120 ms only when an external track (ACE-Step or the user's file) dictates the grid.
4. **Guaranteed music fallback.** The numpy score is proven (−16 LUFS, balanced stems). Recommendation: keep it as the guaranteed fallback, extend it with beat-grid export and SFX, and add Tone.js offline rendering (in headless Chrome) and ACE-Step as POWER-UPs. Replacing a working engine with an untested one is a regression risk.
5. **Backward compatibility.** Existing films (EOAI guard-study, Unslop, examples) use v1 `film.json`. A shot without `module` runs the v1.1 runtime unchanged (the legacy path).
6. **Staging.** `git init` the skill, tag `v1.1`, build on branch `v2`, and merge only when all 24+4 gates and the anti-sameness test pass.

## File plan

**Untouched (v1.1 core, kept bit-for-bit until merge):** voice.mjs, py/voice.py, master.mjs (extended later via a new finish step), storyboard.mjs, board.mjs, presets.mjs, check.mjs (gates are added, never removed), clock.js (extended in a v2 file), all examples and evals.

**Extended:**
- `resolve.mjs`: `shot.module` / `renderer`, `sfx` cues, beat snapping, aspect list.
- `record.mjs`: shot-module path, WAAPI and video seek, shutter samples, beginFrame attempt, multi-aspect.
- `py/score.py`: export `beats.json`, SFX stem, `director.sound`.
- `lf.mjs`: new commands.
- `SKILL.md` and references: Creative Director workflow.

**New:**
- `engine/doctor.mjs` (CORE vs POWER-UP, install lines)
- `engine/intake.mjs` (URL screenshots, ffmpeg keyframe sampler)
- `engine/shotrt.js` (module loader, state, safe zone, seeded rng)
- `engine/finish.mjs` (grain, halation, vignette, LUT or curves)
- `engine/beats.mjs` + `py/beats.py` (librosa, with a JS onset fallback)
- `engine/sfx` (procedural foley, inside score.py)
- `engine/taste.mjs` (the 4 new gates)
- `engine/history.mjs`
- `lib/motion`, `lib/stage3d`, `lib/shaders`, `lib/code`, `lib/diagram`, `lib/capture`, `lib/legacy` (v1.1 scenes)
- `playbooks/` (5 files)
- `fonts/manifest.json`
- `history.json`
- templates: `director.json`, `shot.mjs`

## Schemas (draft)

**director.json:**
```json
{ "medium": "editorial-print | glass-studio | brutalist-terminal | …", "thesis": "one sentence",
  "type": { "display": {"family": "Fraunces", "axes": {"opsz": 144, "wght": 300}}, "text": {...}, "mono": {...}, "scale": [96, 56, 32, 18], "case": "sentence" },
  "color": { "bg": "#…", "ink": "#…", "accent": "#…", "data": ["#…", "#…"], "contrast": "AA" },
  "grid": { "columns": 12, "margin": 0.07, "negativeSpace": "high" },
  "motion": { "eases": { "enter": "expo.out", "move": "power3.inOut", "settle": "elastic(1, 0.6)" }, "tempo": "calm | punchy", "maxSimultaneous": 2 },
  "camera": { "grammar": ["locked", "slow-push", "macro-to-cursor"], "maxPush": 0.06 },
  "texture": { "background": "paper | glass | void", "lighting": "soft key + rim" },
  "optics": { "grain": 0.06, "halation": 0.15, "vignette": 0.2, "lut": null },
  "sound": { "engine": "procedural | ace-step | file", "bpm": 96, "mood": "...", "instruments": [...], "sfx": "tactile" },
  "never": ["gradient blobs", "centered serif on empty paper", "…"] }
```

**history.json:**
```json
{ "films": [{ "id", "repo", "date", "playbook", "visual_medium", "font_pair", "palette_family", "opening_hook", "contact_sheet": "path.png", "hashes": ["dHash…"] }] }
```

**film.json v2 (additive):**
- shot fields: `module: "shots/01_open.mjs"` or `renderer: "blender"` + `script`, plus `shutterSamples`;
- beat fields: `sfx: [{ at, kind, gain }]`, `snap: "beat" | "word" | null`;
- top level: `aspects: ["16:9", "4:5", "9:16"]`, `playbook`, `director: "director.json"`.

## Phases (each ends with proof)
1. **Sign-off** on this plan.
2. **Doctor, playbooks, history, intake, SKILL.md.** Proof: `lf doctor` output and an intake keyframe sheet.
3. **Shot runtime and libs.** Proof: a GSAP + Three.js + video shot renders identically at 2 capture speeds (frame hashes equal), and shutter blur is visible on a whip.
4. **Finish and multi-aspect.** Proof: one film in 16:9, 4:5 and 9:16, with no clipping.
5. **Voice, score, beats, SFX.** Proof: `beats.json`, the SFX stem, −16 LUFS.
6. **Taste gates and the anti-sameness test.** Two 15 s films, all 28 gates pass, frames inspected.
