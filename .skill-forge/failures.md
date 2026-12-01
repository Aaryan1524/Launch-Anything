# Failures harvested (this session) → what became of each

| # | Failure (reviewer's words) | Example | Became |
|---|---|---|---|
| 1 | CSS transitions pop / jitter in a frame-by-frame capture | page pill and caption fades snapped at 66–335 ms per frame | default: runtime disables all CSS transitions; all motion from virtual t |
| 2 | Screen-recorder timing drifts; WebGL stutters | real-time capture of a 3D page | engine: virtual clock (rAF, timers, performance.now, Date.now) advanced per frame |
| 3 | Seam rectangle when the 3D stage is scaled | transformed `.sd-stage` showed a lighter box edge | rule + default: transform the canvas only; force flat page background equal to the paper colour |
| 4 | Letters peek through the mask before a line rises | ascender tips visible at 108% offset | default: start at 125% and fade with the rise |
| 5 | Italic + sans period leaves a gap ("parts .") | `*moving parts*.` | default: emphasis markup swallows trailing punctuation |
| 6 | Caption collides with the subject | "Built from the ground up" over V6 cylinders / orchestrator node | rule: captions live in one lower slot; check: caption box vs registered subject bounds (look step) |
| 7 | Cursor path crosses the caption | straight line from Fighter button to theme toggle | default: cursor moves x-first then y (curved) |
| 8 | Dark caption invisible after a theme switch | "Then it's yours" ink on dark | rule: captions follow the theme; builder later banned mid-film theme switches |
| 9 | End-card pill width 0 → circle around the prompt | measured while display:none | default: measure only when visible |
| 10 | Claimed something not done | "two fresh verifiers passed" with no review.json | rule: every on-screen/VO claim must be backed by a file or command output; check list in script approval |
| 11 | Showed a topic the user excluded | "an LRU cache" on the end card | rule: scope list from the interview is binding; spec lint checks named topics against brief.excluded |
| 12 | Caption shown before the voice says it / VO overlaps next caption | "Not understanding" appeared 1.1 s before it was spoken | engine: ONE timeline derived from measured VO durations drives picture and sound |
| 13 | TTS mispronunciation risk | "AI", "V6", "6,000 rpm" | check: Whisper transcript must match the script per line |
| 14 | Music buried / boomy | felt-piano 40 dB under pad; bass at 49–73 Hz | default: stems balanced by measured RMS; bass ≥ ~98 Hz fundamentals + harmonics; spectrogram look step |
| 15 | Loudness wrong for platforms | first mix −20.8 LUFS, TP −0.96 | default: compressor → gain → limiter → −16 LUFS, TP ≤ −1.5; check measures it |
| 16 | Final render lost when temp folder was retired | agents clip died mid-render in scratchpad | rule: all film sources and outputs live in the repo's `launch/` folder, never temp |
| 17 | Fixed timings break when copy changes | v1 hard-coded 39.95, 34.35 … | engine: beats + relative `at` expressions; resolver computes absolute times |
| 18 | Preview ≠ final surprises | 1x JPEG preview vs 2x PNG final | rule: look at frames pulled from the FINAL file before handing over |
| 19 | Fonts not loaded on frame 0 | — (prevented) | engine: await document.fonts for every film font; check fails if any is not "loaded" |
| 20 | Text-heavy slop | long sentences on screen | rule: ≤ 7 words per caption, one idea per beat, ≥ 1.2 s hold |
| 21 | Every check passed but the final had no text | a `display:none` rule hit the overlay's container layer | check: runtime `__lfAudit` verifies due elements are visible every 10 frames; and the look step stays mandatory |
| 22 | "Basic, technical, not unique" — a film people won't watch | EOAI cut: 6 of 12 beats text on paper, one palette, static flowchart, raw JSON floats | default: scene kit (tiles, flow, diff, counter, compare, stamp) bound to real data; palettes; motif; check: text-only ≤ 1/3, no two text-only beats in a row, ≤ 3 scene types |
| 23 | A terminal that sits empty | EOAI terminals empty for ~3 s of 4.9 s while a long command typed | check: output must arrive promptly and stay ≥ 1.5 s; default: `typed: false` for later terminals |
| 24 | Interview never asked what the user pictured | EOAI brief chose look as a preset; no motif, elements or storyboard question | default: free-text vision → 2 generated follow-ups → direction board of real frames → motif/storyboard/elements picks |
