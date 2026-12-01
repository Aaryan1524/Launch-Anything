# Checks and the look step

v2 films run all 24 v1.1 gates **plus 5 taste gates, a shot lint and a finish colour-fidelity check** (`lf check <dir> taste`, included in `all`).

Every check exits 1 on a FAIL, and every finding prints its fix. Run them to zero; never hand over with a FAIL.

| Check | Command | Proves | Typical fix |
|---|---|---|---|
| spec | `lf check <dir> spec` | the film resolves; captions ≤ 12 words (warns > 8); ≤ 1 emphasis; title lines ≤ 9 words; no slop phrases; nothing from `brief.json.excluded`; every `claim` has an existing `proof`; length within the platform's limit (warns outside target) | shorten, cut, add proof, or cut the claim |
| spec · watchability | (in spec) | ≤ 1/3 of beats text-only, never two text-only beats in a row; ≤ 3 scene types; every scene number bound with `$from` (or a `proof`); colours are palette roles; no terminal without output; length ≤ the brief's length +10% | turn a text beat into a picture (scene, product, real output); bind the number; use a role; cut a beat |
| voice | `lf check <dir> voice` | every `say` has a fresh clip and Whisper heard it (match ≥ 0.9) | `lf voice`; respell; record over |
| timing | `lf check <dir> timing` | each caption is fully revealed by its line's start + 0.8 s and stays until the line ends; a terminal's output arrives promptly and stays ≥ 1.5 s | keep caption defaults; don't hard-code times |
| preview / final render | `lf check <dir> preview` or `final` | no page errors; every action target found; **every element due on screen is actually visible** (audited every 10 frames); all film fonts loaded | fix the selector, setup or preload; open the still at the reported time |
| deliverable | (in `all`) | 1× and 2× files exist, and their durations match the timeline ±0.15 s | re-render after voice changes |
| audio | (in `all`) | −16 ± 1 LUFS and peak ≤ −1 dBFS on the 1× file | `lf master` |

| taste · shot lint | `lf check <dir> taste` | shot modules are pure functions of time: no `Math.random`, wall-clock APIs or network; colours only from `director.color`; warns on `will-change`/`force3D` | `ctx.rng`, `state.t`, CSS vars |
| taste 1 · pacing | (in taste) | no span > 3.5 s with near-zero visual change (6 samples/s, mean abs diff < 0.35/255); consecutive shots differ in silhouette (dHash distance > 5) | give holds a reason (push, reveal, the product moving) or cut shorter; change scale/axis between shots |
| taste 2 · originality | (in taste) | `director.medium`, font pair, palette family and opening hook differ from the last 3 films in `history.json`; ≤ 3 of 6 contact-sheet frames resemble any of them | a different medium; `film.series: true` (or `LF_SERIES=1`) for a deliberate series |
| taste 3 · a/v sync | (in taste) | every shot cut and named cue is scheduled within ±60 ms of a beat (`audio/beats.json`) or a Whisper word start | `lf beats` (the score refits its tempo and phase to the cuts); anchor cues to `word:<w>` |
| taste 4 · safe zone & legibility | (in taste) | in every aspect: text inside the frame and the platform safe zone; WCAG AA contrast (≥ 4.5:1, or ≥ 3:1 at 24 px+) measured from preview pixels at each text block's best moment, ignoring 0.6 s shot transitions; geometry is judged on glyph ink bounds where the block comes to rest, so entrances from off-frame are allowed | use `state.viewport.safeZone`; fix the ink or the ground |
| taste 5 · show, don't tell | (in taste) | when `film.filmable` says the product has a UI, at least 40% of the runtime is real footage (`clip`, `@builtin` page-pins · before-after · terminal · video-shot, or a shot marked `"real": true`); 30% when there's a terminal or artifacts only; ×0.6 for deep-explainer and build-in-public. Pin labels cite files that exist; terminal shots have a real recording; before/after sources exist. Nothing declared → a warning | film the product: page-pins on real findings, before-after, `lf term` |
| finish · colour fidelity | (in `all`) | the optically finished master keeps the picture's hue: mean chroma shift ≤ 8 levels (more allowed for `grade.warmth`; a LUT only warns) at 5 moments, per aspect | check `director.optics`; halation must blend in RGB |

**Not covered by taste 4:** text *inside* footage or WebGL textures (a captured UI on a 3D screen, a terminal recording). The gate only sees DOM text. Check those by eye at phone size in step 9; that is how a specular hotspot washing out a captured headline was caught.

`lf self-test` also runs `engine/taste-selftest.mjs`: 16 synthetic cases where each taste gate must fail its broken input and pass a clean one. `lf self-test` proves the spec checks fail on a deliberately broken film (slop, length, excluded topic, unproven claim, text-only run, typed-in data, raw colour, empty terminal) and pass a clean one.

## The look step (required; a green check run is not enough)

1. Pull frames from the **final** file at each beat's key moment, plus the first and last frames:
   ```sh
   ffmpeg -ss <t> -i renders/<id>-<format>.mp4 -frames:v 1 /tmp/f-<t>.png
   ```
   The beat times are in `film.resolved.json` → `beats[].t0/t1`. Tile 4 to a sheet with `hstack`/`vstack` to save reads.
2. For each frame, ask:
   - Is the caption readable and clear of the subject?
   - Is the hero obvious at a glance?
   - Is anything half-loaded, blank, or a dev overlay?
   - Did the UI action visibly happen (slider moved, tab changed)?
   - Is the cursor somewhere sensible?
   - Is the end card readable at phone size?
   - **Would someone keep watching?** Does each beat show something move or change? Does the motif recur? Is any frame just words?
3. Compare with `examples/visualize-launch/renders/storyboard.png`. If a frame would embarrass the user on their timeline, fix it and re-make.
4. Report what you looked at ("checked 8 frames from the final: …"). Never claim you looked if you didn't.
