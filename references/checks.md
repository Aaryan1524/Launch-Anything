# Checks and the look step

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

`lf self-test` proves the spec checks fail on a deliberately broken film (slop, length, excluded topic, unproven claim, text-only run, typed-in data, raw colour, empty terminal) and pass a clean one.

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
