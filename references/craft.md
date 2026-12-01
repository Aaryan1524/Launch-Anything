# Craft: the closed set, and the stories behind the rules

## The closed set (editorial)

| Part | Value | Why |
|---|---|---|
| Paper | `#f6f5f0` light (dark `#111317` only for products that are dark by nature) | matches calm product pages, and is printable as a still |
| Captions | Times New Roman 52 px (titles 88, hook 90), no italics, sentence case | editorial and sharp; one font for all captions; the builder chose it over a sans with italic emphasis |
| Wordmark | Playfair Display SC, letters rising one by one | a mark, not a label; it bookends the film |
| Mono | IBM Plex Mono 500 for terminal, code, pins and sheet labels | technical texture without noise |
| Accent | one colour (`#d95a2b` default, or the brand's) for the prompt chevron and pin rings only | accent spent everywhere is accent nowhere |
| Sheet | 32 px dot grid, a crosshair every 128 px, centre kept clear by a radial mask, four registration corners, `FIG.` and spec labels, a scale ruler, slow drift | "minimal technical, not distracting"; it frames the product as a drawing being made |
| Motion | one easing curve, cubic-bezier(0.65, 0, 0.25, 1); text reveals from a mask (125% → 0); exits rise 34% and fade | one curve makes the whole film feel like one hand made it |
| Cursor | dark arrow with a light rim; x leads y; presses at 0.88 scale | readable on any UI; curves around captions |
| Holds | ≥ 1.2 s per caption; 0.55 s of air after each line; 3 s+ on the end card | people read slower than they think |

### Palettes (pick one per film; colour always means something)

| Palette | Paper / ink | Accent | data2 · data3 | When |
|---|---|---|---|---|
| `paper` (default) | warm `#f6f5f0` / `#16171a` | ember `#d95a2b` | slate · stone | most launches; calm, editorial |
| `cobalt` | cool `#f1f1ee` / `#101114` | cobalt `#3355d9` | grey · light stone | developer tools, infra, precise products |
| `ink` | `#111317` / `#f2f2ef` | ember `#f06d42` | blue-grey · umber | products that are dark by nature; night demos |
| `blueprint` | navy `#0e2a47` / `#eaf1f8` | amber `#ffb547` | sky · steel | systems, research, engineering; "the film as a measured drawing" |

- `accent` (= `data1`) is the hero: the series, unit or decision the story is about.
- `data2` and `data3` are the comparisons.
- `good` and `bad` are for pass/fail only.
- A brand colour may replace the accent on `paper` or `cobalt`.

### The scene kit: taste rules

- **One motif per film.** Name it in `film.motif`. Every scene shows the same unit (a run, a request, a file, a frame) in a different situation.
- **≤ 3 scene types.** Repetition with variation beats variety. Two flows and a tiles scene look designed; five different devices look like a template gallery.
- **Motion = change.** A token moves because a run moves; tiles fill because results arrive; a line types because the rule was written. Nothing pulses, floats or glows for its own sake.
- **Numbers carry their uncertainty.** A difference without its interval or p-value is a claim, not a result. `bracket.sub` and `compare.lo/hi` exist for this.
- **Data, never decoration.** Banned:
  - glowing node networks, neon lines, floating particles;
  - hexagon grids, gradient blobs, lens flares, 3D-rotating logos;
  - "AI brain" imagery, typewriter sounds on every caption.
  
  If a picture isn't the repo's data or structure, cut it.
- **Phone-readable.** Scene text is ≥ 15 px at 1080p for labels and ≥ 20 px for content. Check frames at 50% zoom.

Layout uses a unit of `min(W, H) / 1080`, so the same film reflows for vertical and square formats. Safe areas: captions sit in the lower slot (H − 175u), never in the bottom 8% on vertical, and side margins are 84u.

## Stories behind the rules (failures from real films)

- **The popping pill.** A screen-recorded UI jittered and its CSS fades snapped, because capture speed varied from 66 to 335 ms per frame. *Now:* the virtual clock, and CSS motion off.
- **The seam.** Scaling a 3D page's container showed its lighter rectangle against the backdrop. *Now:* transform the canvas only, and flatten the page background.
- **The peeking ascenders.** A line rising from 108% showed the tips of its letters before the reveal. *Now:* start at 125% and fade with the rise.
- **"parts ."** An italic word followed by a roman full stop left a visible gap. *Now:* emphasis swallows trailing punctuation.
- **The caption on the cylinders.** "Built from the ground up" sat on top of a V6 and an orchestrator node. *Now:* one lower caption slot, and the look step checks every beat.
- **The cursor through the caption.** A straight cursor path crossed the centred caption. *Now:* x leads y.
- **The invisible caption.** After a theme toggle, ink captions vanished on dark. The builder then banned theme switches mid-film.
- **The circle pill.** The end card's pill was measured while hidden, so its width was 0. *Now:* measure only when visible.
- **"Two verifiers passed."** The film showed a review step the page had never had. *Now:* claims need proof.
- **The excluded topic.** The end card cycled a topic the founder had cut. *Now:* `brief.json.excluded` is checked.
- **The early caption.** "Not understanding." appeared 1.1 s before it was spoken. *Now:* one timeline from the measured voice.
- **The buried piano and the boomy bass.** The arpeggio sat 40 dB under the pad, and the bass at 49–73 Hz vanished on laptops. *Now:* stems balanced by level, and bass in a range laptop speakers can play.
- **The lost render.** A clip died when its temp folder was retired mid-render. *Now:* everything lives in `launch/<id>/`.
- **The film with no words.** A CSS rule hid the overlay layer, and every check still passed. *Now:* `__lfAudit` checks that due elements are visible, and the look step stays mandatory.
- **The slide deck.** Long sentences on screen read like a pitch deck. *Now:* ≤ 7 words, one idea per beat.

- **The paper with nothing on it.** (EOAI, the first cut) Six of twelve beats were black text on paper, the hero was a static flowchart, and the results were raw JSON floats. Honest and correct, but nobody would watch it. *Now:* the scene kit, palettes, a motif, the direction board in the interview, and checks for text-only beats and empty terminals.

## What the builder liked most

The build-up, where parts appear on the words that name them, with technical pins. The two-line tension hook with the dimming first line and the braking "answers" stream. The real slider drag that visibly reshapes the product. The quiet end line, then the wordmark with the command and the link. Reuse these when they fit the product; don't force them when they don't.
