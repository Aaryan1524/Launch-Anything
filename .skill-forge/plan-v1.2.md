# Plan: launch-film v1.2 — "styles, imagery, motion" (from the Unslop review, 2026-11-26)

## Review of UnslopAI/launch/unslop-launch (42.8 s)
- The opening is weakest: a wordmark rising on near-empty paper, then centred Times text. Every stage frame looks the same (faint grid, centred serif, paper dissolve).
- Strongest moments are real pictures: the slop page with pins, the measured reference page.
- A design product's film must itself feel designed: type, texture, depth, transitions.

## Research findings (sources to cite to the user)
- HyperFrames (HeyGen, Apache-2.0): HTML+CSS+GSAP → MP4, agent skills, registry of 50+ components incl. 14 WebGL shader transitions. github.com/heygen-com/hyperframes. Our engine is the same idea; borrow patterns, keep our virtual clock + checks.
- GSAP is 100% free incl. SplitText, MorphSVG (Webflow, Apr 2025). npm `gsap` 3.15.1. Usable inside our deterministic clock (seek timelines by t).
- Paper Shaders (mesh gradient, grain gradient, dithering): licence restricts competing tools; write our own small WebGL shaders instead.
- Voice: Kokoro (current), Chatterbox (MIT, expressive, local), Orpheus (Apache, emotion tags); ElevenLabs cloud (consent + key).
- Music: ElevenLabs Music API (licensed data; film/TV may need Enterprise); Stable Audio (instrumental); Suno no official API. Keep local synth default.
- Video gen: Veo 3.1 ($0.05–0.40/s), Kling 3.0 (~$0.03–0.08/s via fal.ai); Sora 2 API sunsetting Sep 2026. Use only for abstract plates/b-roll, never to depict product UI; consent + key; label "generated".
- No API keys set on this machine (FAL/GEMINI/ELEVENLABS/OPENAI) → cloud providers untested.

## Done so far
- Downloaded OFL variable fonts into engine/assets/fonts: geist-var, geist-mono-var, space-grotesk-var, fraunces-var, fraunces-italic-var, instrument-sans-var.

## Build list (priority order)
1. **Styles** (`look.style`): editorial (current) · studio (Geist + Instrument Serif italic, mesh background, soft depth) · swiss (Space Grotesk, huge type, hard cuts, word flashes) · print (Fraunces, paper texture, halftone/dither, riso palette). Each sets fonts, background, transitions, caption rules, master grain.
2. **Background shader layer** (own WebGL, driven by virtual t): grain, mesh gradient (palette roles), ordered dither, dot field, paper fibre.
3. **Kinetic type modes** on title/caption: mask (default), word (stagger), scramble (decode), flash (one word per beat, Linear-style), weight (variable-axis sweep).
4. **Shot transitions** via cover shapes: dissolve, wipe (scan line), iris, shutter; style default.
5. **New scenes:** `browser` (live page/screenshot in browser chrome with 3D tilt), `wall` (grid of N real pages — e.g. the "every site the same" slop wall), `wipe` (before/after reveal), `canvas` (camera fly-through over real screenshots), `explode` action (real DOM layers separated in 3D: built from the ground up for UIs), `redline` (real measured distances/colours from the DOM, Figma-style).
6. **Master finishing:** per-style film grain + vignette (ffmpeg noise/vignette); optional `--motion-blur` (render subframes, average).
7. **`custom` element:** author HTML/CSS + GSAP timeline, seeked by t (escape hatch for bespoke animation), linted for palette roles.
8. **Cloud providers (consent-gated):** `lf gen image|video|music|voice` via fal.ai / ElevenLabs; provenance saved; checks forbid generated assets as product UI.
9. **Docs + interview:** references/styles.md; direction board directions differ by style; spec for all new elements.
10. **Proof:** re-cut the Unslop opening (first ~12 s) in a scratch film using its fixtures: slop wall → explode → redline → wipe to the clean page, studio style; look at final frames.
