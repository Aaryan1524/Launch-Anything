# Changelog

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
