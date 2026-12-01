# Shot modules: the contract

Each shot in a v2 `film.json` points to one ES module in `launch/<id>/shots/`. The engine imports it inside a page that
already has the director's fonts, colour CSS variables (`--bg --ink --ink2 --accent --data1..3 --display --text --mono`)
and an import map (`gsap`, `three`, `three/addons/`, `roughjs`, `lf/…`).

```js
export const meta = { id: "02_magic", shutterSamples: 1, requiresWebGL: true, assets: ["assets/live-ui.mp4"] };

export async function mount(ctx) {
  // ctx: container, width, height, dpr, aspect (w/h number), aspectName ("9:16"), safeZone {top,right,bottom,left}, director, data (data.json),
  //      assets {path→url}, asset(path), rng() (seeded), words [{w,t0,t1,index}], beats, cues, shot {id,t0,t1,duration,clip,params},
  //      lib(name) → import("lf/<name>"), seekVideo(video, t) → Promise
  // Build DOM / canvas / Three.js here. Create GSAP timelines PAUSED. Await fonts and video readiness.
}

export function render(state) {
  // state: t, shotTime, shotProgress, beatId, beatProgress, beatStart, beatEnd, activeWord, wordIndex, wordStart,
  //        audioEnergy (0..1, measured from the score), beatPulse (decays from each musical beat), isDownbeat,
  //        viewport {width,height,aspect,safeZone,dpr}, data, director, cues
  // A pure function of state. May return a Promise (e.g. await ctx.seekVideo).
}

export async function unmount(ctx) { /* dispose WebGL, remove listeners */ }
```

## Determinism rules (lint-enforced; each one came from a real drift found in testing)

- **No `Math.random`:** use `ctx.rng()`.
- **No `Date.now`, `performance.now`, `setTimeout`, `setInterval` or `requestAnimationFrame`:** use `state.t` and `state.shotTime`.
- **No network:** put assets in the film folder.
- **No `will-change` or `force3D: true`:** promoted layers are re-rasterised on wall-clock heuristics. (`lf/motion` sets `force3D: false`.)
- **Video:**
  - give it `dataset.lfManual = "1"`, then `await ctx.seekVideo(v, t)` in `render`;
  - with Three.js, use `lf/stage3d.screen()`, which copies the frame to a canvas after each seek, then call `.update()`.
- **CSS animations and transitions are fine.** The clock seeks every Animation each frame.
- **Colours come only from `director.color`,** via CSS variables or `ctx.director`.

## Libraries

| Import | What it gives you |
|---|---|
| `lf/motion` | `gsap`, `SplitText`, `MorphSVGPlugin`, `DrawSVGPlugin`, `Flip`, `CustomEase`; `timeline()` (paused), `seek(tl, t)`, `eases(director)`, `split(el)`, `typeIn(tl, el, {style: rise\|chars-rise\|fade-up\|weight\|slam})`, `scramble(el, text, p, rng)` |
| `lf/stage3d` | `stage(ctx)` → `{THREE, renderer, scene, camera, render}`, `studioLights(scene)`, `screen({source: video\|url, material: "glass"\|"matte"})` → rounded lit plane with a bezel, `rig(camera, p, {from, to})` |
| `lf/shaders` | `shaderLayer(ctx, {program: mesh\|grain\|halftone\|dither, colors, amount})` → `.render(t)` |
| `lf/code` | `codeMorph(ctx, {file: "code/x.tokens.json"})` → `.morph(i, p)`, token-by-token between versions (build with `lf code` from `code/x.steps.json`) |
| `lf/diagram` | `sketch(ctx, {seed})` → `{rc, add}` (seeded Rough.js), `drawOn(node, p)`, `d3()` → window.d3 |
| `@builtin/video-shot.mjs` | automatic for `clip:` and `renderer: "blender"` shots; frame-exact playback, `params.push`, `params.macro` (zoom to the cursor log at clicks) |
| `@builtin/page-pins.mjs` | **real** · `params: { source: "assets/x.png"\|.mp4, pins: [{ mark, at: "word:w"\|"cue:b.n"\|secs }], zoom, counter }`: eases onto each tracked mark (from `lf capture` `marks`), outlines it, labels it with the mark's recorded label. Portrait frames are covered, not letterboxed |
| `@builtin/before-after.mjs` | **real** · `params: { before: { src, label }, after: { src, label }, at, dur, stats: [{ label, before: "data.path", after: "data.path" }] }`: a wipe; in portrait, landscape captures stack. Stats are read from `data.json` and throw if missing |
| `@builtin/terminal.mjs` | **real** · `params: { rec: "assets/x.term.json", title, speed (auto), anchor, highlight, cps }`: types the command, then replays its recorded output at real times. The title bar says "real output · played N×" when it is compressed |

## Patterns

- **Show the finding, not the number.** For each finding in `data.json`, ask: is there a real element it lives on? If so, add a capture `mark` with that element's selector and a `source` pointing at the finding (`"data/audit.json#accessibility.contrastFailures[1]"`), then a `page-pins` pin cued to the word that names it.

- **Magic moment on the downbeat:** put `cues: { "slam": "word:never" }` on the beat. In `render`, trigger the slam when `state.t >= state.cues[beatId].slam`. `lf beats` fits the score's grid so a downbeat lands there.
- **Real UI in 3D:** run `lf capture` → `assets/app.mp4` + `app.cursor.json`. Then `screen({source: video, material: "glass"})`, plus a `rig()` move from wide to the cursor's region.
- **Type that listens:** `state.activeWord` / `state.wordIndex` highlights the word being spoken. Never show a word before it's said.
- **Energy-aware texture:** `shaderLayer(...).render(t)` with an `amount` scaled by `state.audioEnergy`, kept subtle.
- **Aspect-aware layout:** compute positions from `ctx.width`, `ctx.height` and `ctx.safeZone`, never fixed pixels. The same module renders 16:9, 4:5 and 9:16.
