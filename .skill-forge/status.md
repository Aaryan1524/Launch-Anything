# Status: launch-film v2.1.0, 2026-11-29

**v2.1 (show, don't tell):** real-footage shots page-pins / before-after / terminal, `lf term`, capture marks, taste 5. `examples/v2-real`: `make` → all gates pass (taste 5: 84% real), −16 LUFS; determinism 716/716 identical (37 s vs 132 s); self-test 24 taste cases; v1 examples ok; lint 0/0, description 1,018 chars.

## v2.0.0 (earlier)

**Job:** upgrade v1.1 → v2.0. **Step reached:** 9 (loop). Merged to main as v2.0.0.

## Gates passed (command → result)
- Determinism: `node det.mjs v2-proof` → 398/398 frames byte-identical at 23 s vs 76 s wall time (GSAP, CSS animation, WebGL shader, Three.js + live seeked video, Shiki morph, Rough.js).
- `lf self-test` → v1 gates ok; taste self-test ok (20 cases: every taste gate fails its broken input and passes a clean one).
- Anti-Sameness Proof: one repo (UnslopAI), two films:
  - `examples/v2-riso`: riso-print · Fraunces + Instrument Sans · riso-warm; 16:9 + 4:5; 17.1 s.
  - `examples/v2-glass`: glass-studio · Geist + Geist Mono · signal-black; 16:9 + 9:16; 17.6 s.
  - Both `lf make` → `check all`: all 24 v1.1 gates + 4 taste gates + shot lint + finish fidelity pass; −16 LUFS, peak −2 dBFS. Glass was judged against riso via the scratch history.
  - Frames inspected from the finished masters (`proof/anti-sameness.jpg`).
- v1 regression: tiny / visualize-launch / kit-demo `check spec` ok; tiny `preview` renders on the legacy path, and `check preview` ok.
- `lint-skill` → 0 fail, 0 warn.
- `lf board` on v2 directions (riso + glass as A/B) → real frames side by side, labelled by medium. This found and fixed a crash: word cues with voice off. An empty `directions/` now errors instead of rendering a blank board.
- Glass screen material: emissive display with a soft clearcoat. The key-light hotspot that washed out the captured headline is gone in both aspects; glass re-made, and `check all` passes.
- SFX: stems peak at −6.8 dB (riso) and −10.8 dB (glass), summed into the mix at `py/score.py:209`.

## Assumed / untested
- **Evals not run** (billed); v2 vs v1 has not been compared blind.
- **Not run end to end:**
  - ACE-Step and Chatterbox adapters (not installed, per approval);
  - `human` voice mode (needs a real recording);
  - VHS capture;
  - the board as a full 3-direction audition on a fresh repo (only A/B smoke-tested).
- **Blender:** the hook rendered a 1.2 s test clip, not inside a full film.
- **Film length:** both proof films are about 17 s (the brief said 15 s). The x-format length warning is expected for feature-drop length.

## Next
- Run a real repo through the full v2 flow, including the 3-medium audition.
- Blind comparison against v1.
