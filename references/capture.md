# Filming real products

The recorder opens each shot's page in headless Chrome with a **virtual clock**: `requestAnimationFrame`, timers, `performance.now` and `Date.now` only move when the recorder advances one frame (1/30 s). Every frame is therefore exact, whether the capture takes 30 ms or 300 ms, and WebGL never stutters. CSS transitions and animations run on the compositor clock instead, so the runtime turns them off. That's fine: the app's own state changes land instantly, and the film's motion comes from the overlay and from actions interpolated per frame.

## Starting the product

- **Web app:** start the dev server in the background (`npm run dev`, `pnpm dev`, `python -m http.server` in a build folder), wait for the URL, and set `source` to it with `wait` set to a selector that only exists once the app is ready.
- **Static build:** build it (`npm run build`), then point `source` at the HTML file. File URLs load with file access allowed.
- **Repo examples:** many repos ship example pages or generated outputs. Build them and film those; they're real.
- If the product won't start after two tries, tell the user what failed and move the shot down the ladder (SKILL.md). Don't fake it.

## Making the page film-ready

- `hide` cookie banners, "drag to orbit" hints, dev tool overlays, toasts, chat widgets and update prompts.
- `setup` puts the app in its starting state: pick the tab, close panels, set the theme, clear demo noise. This is plain JS run in the page.
- Use seed or demo data, never real user data. Ask for a demo account if a login is required.
- To transform a canvas (e.g. slide the 3D stage aside for a terminal), set `flattenBg: true` and transform **only the canvas** with `tween`, never its container. Otherwise its edge shows as a seam against the page background.

## App internals (preload hooks)

When a beat needs something the UI doesn't expose (reveal parts, move a camera, read a part's screen position), add a `preload` script that captures the app's object **before its scripts run**. For example, a property trap on the global the app assigns:

```js
(() => { let v; Object.defineProperty(globalThis, "STUDIO_SCENE", { configurable: true, get: () => v,
  set(x) { const m = x.mount; v = { ...x, mount(...a) { const c = m(...a); window.__ctrl = c; return c; } }; } }); })();
```

Other options: a dev-only `window.__app = app` the repo already has, a state store on `window`, or `__REACT_DEVTOOLS_GLOBAL_HOOK__`. Prefer the app's public API when it has one.

## Virtual-clock caveats

- **Network is real time.** Fetches resolve on the wall clock, not the film's. Load data before frame one (`wait` on a selector that needs the data), or mock the endpoint in `preload`.
- **Websockets and streaming** arrive in wall time too. Film recorded or seeded states rather than live streams.
- **Audio and video elements** are paused by the clock (the film has its own sound).
- **Lazy images** may need a `scroll` pass during `setup`, or `wait` on the image.
- Heavy WebGL is fine: frames take longer to capture but stay exact.

## CLIs and libraries

- Run the real command in the repo, then copy its real output into a `terminal` element's `rows`. Shorten long output to the lines that matter and keep them verbatim.
- Show the API with a `code` card of real lines from the source or README, 3–8 lines.
- If the library renders something (a chart, a page, an image), build an example and film it as a page.

## Vertical and square

Use the `vertical` or `square` preset and give the shot a page that is responsive at that viewport. If the product isn't responsive, film it on the stage as a centred `image` or a desktop page scaled with `tween` `s`. Keep captions above the bottom 20% (`captionOpts.y`).

## v2: marks, stills and real terminal output

- **Marks.** `lf capture` with `"marks": [{ "id", "sel", "label", "source" }]` tracks each element's on-screen rect into `assets/<name>.marks.json`.
  - `sel` is CSS, or `text=<exact words>`, which measures the words themselves.
  - `source` must exist on disk.
  - A selector that matches nothing fails the capture.
  - `"still": true` takes one 2× screenshot instead of a video.
- **Terminal.** `lf term <dir> spec.json` with `{ "name", "cmd", "cwd", "env", "timeout", "show" }` runs the command for real, in `cwd`, and records every output chunk with its time and the exit code into `assets/<name>.term.json`.
  - `show` may only tidy what's displayed, e.g. hide a long temp path; it must still be the command that ran.
  - A failing command is recorded as failing.
