# Changelog

## 2.1.0 — 2026-11-29
- **Show, don't tell.** The first two v2 proof films were 0% product, title cards over a beautiful engine, and duller than v1. v2 now has real-footage shots the skill uses wherever the product has the thing to show:
  - `@builtin/page-pins.mjs`: the camera eases onto real elements tracked at capture and labels each with its recorded finding.
  - `@builtin/before-after.mjs`: a wipe between two real states, with numbers read from `data.json` by path.
  - `@builtin/terminal.mjs`: the real recorded output of a command. Time is compressed only as needed and labelled; `anchor` and `highlight` change only what's in view.
- **Capture:** `lf capture` gains `marks` (tracked element rects; each label must cite an existing source file) and `still` mode. `lf term` runs a command for real and records its output with timing.
- **Taste 5 · show, don't tell:** a real-footage share scaled to what `film.filmable` says the product has. It fails both earlier proof films at 0% and passes the new real film at 84%. Provenance checks cover pins, terminal recordings and before/after sources. 24 self-test cases.
- **Proof:** `examples/v2-real` is a 24 s Unslop film made from the real audit run, the four real failures pinned on the real slop page, and the real slop → clean before/after (9 → 0), in 16:9 and 9:16.

## 2.0.0 — 2026-11-28
- **Bespoke films on a locked engine.**
  - Per-film `director.json` (art-direction bible) and `shots/*.mjs` modules (mount/render/unmount, a pure function of state: t, beat, active word, audio energy, beat pulse, viewport, safe zone).
  - v1 films render unchanged.
- **Frame-locked clock v2.**
  - CSS animations and transitions are seeked every frame (they drifted 4× in the Phase 0 probe).
  - `<video>` is seeked frame-exact.
  - CPU raster, compositor-complete capture, and director fonts preloaded.
  - **Proof:** 398/398 frames byte-identical at 1× vs 3.4× capture speed (GSAP SplitText, CSS animation, WebGL, Three.js + video, Shiki magic-move, Rough.js).
- **Sub-frame shutter motion blur** (`shutterSamples`); per-shot segments joined losslessly; fast lossless PNG capture (3.7× faster).
- **`lib/`:**
  - `motion` (GSAP 3.15, all plugins free);
  - `stage3d` (Three.js lit glass/matte screens, camera rig);
  - `shaders` (mesh, grain, halftone, dither);
  - `code` (Shiki + magic-move token morphs);
  - `diagram` (seeded Rough.js, D3);
  - `capture` (Playwright 2× scripted UI with a cursor log; Charm VHS);
  - built-in frame-exact video shot.
- **Blender** headless hero clips (`renderer: "blender"`).
- **Optical finish** (grain, halation, vignette, grade, LUT) and **multi-aspect** renders and masters (16:9, 4:5, 1:1, 9:16 with platform safe zones).
- **Sound:**
  - a beat grid fitted to the cuts (≤ 5 ms), or librosa-measured for external music with cut snapping;
  - a downbeat pulse and an SFX/foley stem;
  - voice modes: `human` (one recording, Whisper-aligned), `command` (any local TTS), `chatterbox`.
- **Taste-first intake** (references → `lf intake`, 3–5 questions), playbooks, `history.json` anti-repeat, and a 3-medium audition.
- **Gates: 24 v1.1 + 4 taste gates** (pacing, cross-film originality, ±60 ms a/v sync, safe zone and WCAG legibility from pixels) + a shot lint.
- **`lf doctor`** (CORE vs POWER-UP).
- **Found and fixed by the Anti-Sameness Proof (two films of one repo):**
  - **3D screens were blank since they were written:** the bezel's bevel sat in front of the video plane. The first determinism proof was byte-identical partly because the texture never showed. Re-proven with the video visible: 398/398 identical frames.
  - **`ctx.aspect` was the string "9:16":** every portrait layout check was false. It is now numeric w/h, with `aspectName` alongside.
  - **Voice match:** respellings like "A.I." / "Q.A." and Whisper's digits ("19") failed the match and word cues. Numbers are now normalised to words in Python and JS.
  - **Beat grid:** voice-driven cuts can't share one tempo (worst miss 142 ms). The procedural score now follows a tempo map with a bar line on every cut (0 ms).
  - **Legibility gate:** judges glyph ink bounds where text rests, not the line box mid-entrance.
  - **Pacing silhouette:** uses ink-occupancy overlap instead of dHash, which grain and vignette fooled on pale films.
  - **Capture:** off-screen click targets are scrolled into view before logging; frames are encoded TV-range `yuv420p`.
  - **`history add`:** reads v2 per-aspect masters; `LF_HISTORY` keeps test films out of the real history.
  - **Optical finish turned a black stage magenta:** halation was screen-blended on YUV planes. It now blends in RGB, and a new finish colour-fidelity gate compares each master with its picture. All other gates had passed; the critic look caught it.
  - **Glass screens:** the clearcoat hotspot washed out captured UI text, so screens are now emissive with a soft sheen. Taste 4 can't see text inside footage, and `checks.md` now says so.
  - **`lf board` on v2:** word cues crashed with voice off; cards are labelled from `director.json`; one aspect per direction.
  - **Taste 2 caught a real repeat:** the first riso hook echoed the v1 Unslop film's opening line, and was rewritten.

## 1.1.0 — 2026-11-26
- **Scene kit** (`engine/scenes.js`): `tiles`, `flow` (travelling tokens that wait for unbuilt nodes, stamps, glass wall), `diff` (typed change + locked scope), `compare` (values with intervals), `counter`, `stamp`. All draw in palette roles, move only on data or state changes, and read numbers from repo files via `$from` (#22).
- **Palettes:** paper, cobalt, ink, blueprint, each with one accent and three data colours. **Motif** field. **Camera** push (≤ 4%) on the scene layer only.
- **Interview:** one open "describe the video you picture" question, two generated follow-ups, and a **direction board** (`lf board`) of real frames before choosing direction, storyboard (with preview layouts), elements and palette. The total question count is unchanged (#24).
- **Checks:** text-only beats ≤ 1/3 and never two in a row; ≤ 3 scene types; typed-in scene numbers fail; raw colours fail; empty or late terminals fail (#23); length against the brief. The visibility audit understands scenes.
- Fixes: scene times were offset twice (nodes landed after their beat); palette accents were overridden by a default.

## 1.0.0 — 2026-11-26
- First release, generalised from the VISUALIZE launch film and thread clips.
- Engine: virtual-clock recorder, editorial runtime (captions, titles, wordmark, terminal, code, image, pins, stream, cursor), real UI actions (click, drag, type, scroll, eval, tween), voice-driven resolver with Whisper word timing, original score, measured loudness master.
- Checks born from real failures: slop and length (#20), excluded topics (#11), unproven claims (#10), voice match (#13), caption timing (#12), page errors and missing targets, visibility audit (#21: a hidden overlay layer passed every check), loudness (#15).
