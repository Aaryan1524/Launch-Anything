# film.json reference

**v2 additions:**
- top level:
  - `"version": 2`;
  - `"director": "director.json"`;
  - `"playbook"`;
  - `"aspects": ["16:9", "4:5", "9:16"]`;
  - `"series": true` (allow repeating a past look);
  - `"filmable": { "ui": true, "terminal": true, "artifacts": false }`: what the product really has to film, from the dossier. Taste 5 holds the film to it;
  - `"snap": true` (snap cuts to an external music grid).
- shot:
  - `"module": "shots/01_open.mjs"` (bespoke, see `shots.md`) or `"clip": "assets/app.mp4"` (frame-exact footage, with `params.push` and `params.macro`) or `"renderer": "blender", "script": "hero.py"`;
  - `"shutterSamples": 1–8` (sub-frame motion blur on the final render; 6–8 for whips);
  - module shots get no v1 paper dissolve or drawing sheet unless `coverIn`, `coverOut` or `sheet` are set.
- beat:
  - `"cues": { "slam": "word:never", "cut": "end-0.2" }`: named times shots can read, which the sync gate also checks;
  - `"sfx": [{ "at": …, "kind": "snap", "gain": 1 }]`.
- Everything below (time grammar, voice-driven beats, the v1 overlay elements: caption, title, terminal, pin, kit scenes) still works in v2 shots as overlays styled by the director.


A film is made of **shots**; each shot is one page (the stage, or a product URL) and holds **beats**. A beat is one idea, usually one spoken line. The resolver turns this into absolute times from the measured voice (`film.resolved.json`). Never write absolute times yourself.

## Top level (new in 1.1: `motif`, `look.palette`, scene kit, `$from` data binding, `camera`)

```json
{
  "id": "my-launch",                    // file names: renders/<id>-<format>.mp4
  "format": "x",                        // x | linkedin | linkedin-portrait | youtube | vertical | square | web-hero
  "motif": "every run is a tile",       // the ONE recurring visual idea; every scene serves it (checked: warn if missing)
  "look": { "preset": "editorial", "palette": "paper", "grid": true,   // palette: paper | cobalt | ink | blueprint; "accent" only for a brand colour
            "sheet": { "tr": "FIG. 01 — NAME", "br": "WHAT  ·  HOW", "scale": "0 — 1 M", "ruler": true } },
  "brand": { "wordmark": "Name", "command": "/name do x", "url": "github.com/you/name", "repo": "name" },
  "voice": { "voice": "af_heart", "speed": 0.95 },    // or false
  "music": { "mood": "calm", "key": "D", "bpm": 92 }, // mood: calm | bright | minimal; or false
  "shots": [ ... ]
}
```

## Shot

| Field | Meaning |
|---|---|
| `id` | name |
| `source` | `"stage"` (paper page), a path to an HTML file (relative to the film folder or absolute), or `http://localhost:3000/...` |
| `sheet` | `true` shows the drawing sheet (grid, registration marks, meta labels) for the whole shot; `"left"` shows it on the left only (beside a subject on the right); default true for the stage |
| `cornerMark` | `true` shows the small wordmark top-left for the whole shot |
| `preload` | a JS file run **before** the page's own scripts (capture app internals; see capture.md) |
| `setup` | JS string run after load and boot, before frame one (hide parts, set state, pick a tab) |
| `wait` | a selector to wait for after load |
| `boot` | seconds of virtual time to let the app start (default 1.0) |
| `preroll` | seconds the opening state settles before frame one (default 1.5) |
| `hide` | selectors hidden for the whole shot (cookie banners, dev overlays, hints) |
| `flattenBg` | force the page background to paper (needed when you transform a canvas) |
| `coverIn` / `coverOut` | paper dissolve at the shot's edges (default on between shots) |
| `fadeToBlack` | default true on the last shot |
| `lead` / `tail` | seconds before the first beat and after the last |

## Beat

| Field | Meaning |
|---|---|
| `id` | **unique across the film** (voice files are named by it) |
| `say` | the voice line (4–14 words). Omit for a silent beat. |
| `caption` | shorthand for one caption element; `captionOpts` adds fields (`y`, `size`, `slot`) |
| `title` | shorthand: a string or array of lines, centred |
| `elements` | overlay elements (below) |
| `actions` | page actions (below) |
| `min` | minimum seconds (default 1.6); `pad` is air after the voice (0.55); `gap` is delay before the voice (0.15) |
| `music` | `intro` · `build` · `main` · `quiet` · `outro`; later beats inherit it |
| `accent` | bloom a felt-piano chord at the beat start (use on the hero beat) |
| `cover` | paper over the page: `true`, or `{ "level": 0.9, "from": 0, "to": "end" }` (0.9 leaves the page as a ghost) |
| `sheet` | show the drawing sheet during this beat: `true` or `{ "from", "to" }` |
| `claim` + `proof` | a claim and the repo file that proves it (checked) |
| `camera` | `{ "push": 0.02, "origin": "50% 45%" }`: a slow push on the scene layer over the beat; captions stay still; capped at 0.04 |
| `allowText` | mark a deliberate text-only beat (the check allows ≤ 1/3 text-only beats and never two in a row) |

## Time grammar (beat-relative)

`1.2` (seconds after the beat starts) · `"vo.start"` · `"vo.end"` · `"word:compressor"` · `"word:great#2"` (the second "great") · `"end"` (the beat's end). Each can take `±n`, e.g. `"word:fan-0.12"`, `"vo.end+0.4"`, `"end-0.3"`. For `until` only: `"shot.end-0.6"`, `"film.end"`.

Use **words** for anything that should happen as it is said: parts appearing, a click, a pin. Before `lf voice` the words are estimated by position, and after it they are Whisper's measured times.

## Elements

Every element takes `at` (when it starts) and `until` (when it leaves). Defaults: captions run from `vo.start-0.05` to `end-0.3`; others run from `0.15` to `end`.

| type | Fields | Notes |
|---|---|---|
| `caption` | `text`, `slot` (`low` default · `top` · `mid` · `high`), `y`, `size` (52) | `*word*` marks emphasis (italic only in `modern`) |
| `title` | `lines: [string \| {text, at, size}]`, `y` (centre), `size` (88), `dimPrevious`, `dimAt` | lines stagger by 0.45 s if no `at`; `dimAt` dims the title (e.g. `"end"` as the next line lands) |
| `wordmark` | `text` (brand), `size` (140), `y`, `toCorner` (seconds after start to shrink into the top-left corner) | letters rise one by one |
| `endcard` | `text`, `sub` (HTML; default the brand command), `url` | wordmark + command + link |
| `terminal` | `command`, `title`, `rows: [{k, v, r, at, done, progress: [..], out}]`, `pos` (`center`/`left`), `moveAt`, `scale` (1.2), `y`, `typeDelay` | types like a person; a row's spinner turns into a dot at `done`; `progress` cycles labels; `out` is a plain output line. **Rows must be real output.** |
| `code` | `title`, `lines: [..]`, `x`, `y`, `every` (line stagger) | lines starting `//` or `#` dim as comments |
| `image` | `src` (path in the repo), `w`, `h`, `x`, `y`, `fit`, `kenburns` | screenshots and logos |
| `pin` | `target`, `label`, `dx`, `dy` | a pinned label with a leader line; `target` is a selector, `text=Label`, or `js:<expr returning {x,y}>` |
| `stream` | `brakeAt` (seconds after start) | a faint stream of text-shaped bars for "too much text / infinite answers" hooks |
| `kicker` | `text`, `x`, `y` | small mono label |

## Scene kit: for repos whose story is in data or structure, not a UI

Every scene draws in the palette's roles (`accent`, `data1`, `data2`, `data3`, `good`, `bad`, `ink`, `muted`; raw hex fails the check), uses the one easing curve, and moves only when its data or state changes. **Every number comes from a repo file through `$from`** (typed-in numbers fail the check). Use at most 3 scene types per film. `counter` and `stamp` are accents and don't count.

**Data binding:** anywhere a number goes, write
`{ "$from": "docs/results.json", "$at": "deveval.task_mean_pass_rate.guard", "$scale": 90, "$round": 0 }`.
- The path is relative to the film folder.
- `$at` is a dot path; quote keys with dashes (`comparisons."guard-naive".p_value`) and index arrays as `ci95[0]`.
- The resolver reads the value, records `<field>$src`, and lists everything in `film.resolved.json → provenance`.

| type | Fields | Use it for |
|---|---|---|
| `tiles` | `rows: [{label, sub, value, of, color, decimals}]`, `per` (tile rows per series, e.g. 3 trials), `cols`, `fillAt`, `fillDur`, `stagger`, `legend`, `bracket: {from, to, label, sub, at}`, `highlight: {row, from}`, `focus` (row index coloured in the count), `cell`, `y` | counts out of a total: runs, tests, users, tasks. Few items get big tiles and many get small ones. The count ticks with the fill, and the bracket names the difference **with its uncertainty** |
| `flow` | `nodes: [{id, label, sub, at, s}]`, `layout` (`loop` stadium or `row`), `start`, `tokens: [{path: [ids], at, arrive\|dur, hold, color}]`, `stamps: [{node, text, at, color, dx, dy}]`, `wall: {x, label, at}`, `outside: [{label, sub, at}]`, `area` | a system as a living machine. Nodes appear on the words that name them, edges draw in, and a real unit travels the path, waiting at any node not built yet. Stamps show decisions; a glass wall shows a trust boundary |
| `diff` | `title`, `status`, `slots: [{name, lines, add, active}]`, `typeAt`, `typeDur`, `locked: [{label, sub}]`, `lockedAt`, `y` | the one change that matters, typed in with its scope (what can change, highlighted) and what's locked (hatched, either side) |
| `compare` | `items: [{label, sub, value, lo, hi, note, color}]`, `min`, `max`, `unit`, `decimals`, `growAt`, `growDur`, `stagger`, `y` | values side by side; `lo`/`hi` draw the interval. Never show a difference without its uncertainty |
| `counter` | `value`, `from`, `prefix`, `suffix`, `decimals`, `label`, `sub`, `countAt`, `countDur`, `size`, `color`, `x`, `y` | one number that matters. It counts only from a true start (0 → n); if the value is the point (e.g. 0 incidents), `countDur: 0` |
| `stamp` | `text`, `x`, `y`, `color`, `rotate` | a decision made visible (APPROVED, VETO, PASS) |

Terminal additions: `typed: false` shows the command already typed, so the output is the point (use it for the second and later terminals). `commandOnly: true` is for when typing it is the point. The checks fail a terminal whose output arrives late or never.

## Actions

Every action takes `at` and, for actions with motion, `dur`. Targets: a CSS selector, `text=Label` (button or link text), or `js:<expr>`. Cursor actions (`click`, `drag`, `type`, `hover`) automatically show the cursor, which moves x-first (curving around centred captions) and appears 1 s before the first stop.

| do | Fields | Notes |
|---|---|---|
| `click` | `target` | a real `.click()` plus `pointerdown` |
| `drag` | `target` (range input), `to`, `from`, `dur` | moves the thumb and fires `input`/`change` every frame |
| `type` | `target`, `text`, `dur` | types into an input |
| `hover` | `target` | cursor only |
| `key` | `key` | keydown on the document |
| `scroll` | `y` or `target` (+`offset`), `dur` | smooth on the virtual clock |
| `eval` | `js` | runs once, for app APIs (e.g. `window.__studio.seekStep(2)`, `window.__ctrl.setReveal([...])`) |
| `tween` | `target`, `from`/`to` with `opacity`, `tx`, `ty`, `s`, `dur` | fade the app's own chrome in, or slide a canvas |

Add `"tick": "part"` to an action for a soft tick in the score (for build-ups), or `"tick": false` to silence a click.

## Patterns

**Built from the ground up** (the builder's favourite): hide all parts in `setup`, then reveal them cumulatively on the words that name them, with transient pins.

```json
{ "id": "parts", "say": "A shaft, a compressor, a burner, a turbine. Then the fan, and the air.", "caption": "Built from the ground up.",
  "actions": [ { "do": "eval", "at": "word:shaft-0.12", "js": "reveal(['shaft'])", "tick": "part" },
               { "do": "eval", "at": "word:compressor-0.12", "js": "reveal(['shaft','compressor'])", "tick": "part" } ],
  "elements": [ { "type": "pin", "target": "js:window.__ctrl.getCalloutPos('compressor')", "label": "compressor", "at": "word:compressor+0.2", "until": "word:compressor+2.0" } ] }
```

For a web UI without a scene API, use `tween` with `{ "opacity": 0 }` → `{ "opacity": 1 }` on its sections in order, or `eval` that adds a class.

**Step tour:** one beat per step, with `eval` calling the app's own navigation, or `click` on its real tab or button.

**Live interaction:** a `click` on "Tune", then a `drag` on the input `to` a value, timed `at` the spoken verb (`"word:down"`).

**Real terminal:** run the command yourself, copy the real lines into `rows` (`k` = short label, `v` = the output, `r` = a right-aligned detail), and time `done` to the voice.

**Ghosted end card over the product:** stay on the product shot and add a beat with `"cover": { "level": 0.9 }`, `"sheet": true`, an `endcard`, and pins at the product's parts. Or cut to a stage shot for a clean card.

**Motif carried through (what makes a film feel designed):** pick one unit and let every scene be about it. "Every run is a tile":
1. One tile travels the `flow` loop and gets stamped.
2. The `diff` shows the rule that tile's review produced.
3. 270 tiles fill the `tiles` rows.
4. The end card.

The viewer learns the unit once, then reads every scene for free.

**Honest result as the hero:** `tiles` with `bracket: { "label": "+8 passes", "sub": "p = 0.094" }` and a caption that says what the uncertainty means ("Not enough to be sure."). Rigour reads as confidence.

**Two-line tension hook:** beat A has a title with `dimAt: "end"` and `until: "end+1.4"`; beat B has the second line lower (`y` + 100). Add a `stream` in beat A that brakes as beat B starts.
