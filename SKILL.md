---
name: launch-film
description: Make a clean, editorial launch or feature video for the repository you're in, filmed from the product's REAL running UI (or its real terminal output and code), with burned-in captions, a verified voiceover and an original score, exported for X, LinkedIn, YouTube, vertical or a website hero. It interviews you in depth first (story, audience, platform, what to show), writes a script with a real-frame storyboard for approval, takes your changes, then renders and checks the final. Use this whenever someone wants a launch video, demo video, product video, feature announcement clip, promo, teaser, explainer video, "a video for X/LinkedIn/Product Hunt", a release trailer or a README hero video for their project, even if they just say "make a video for this repo". Not for editing existing footage, screen-recording a meeting, or animated GIFs of a single diagram.
argument-hint: "[what to make: e.g. a 45 s launch film for X, or describe the video you picture]"
license: MIT
compatibility: macOS or Linux with Node.js 20+, Google Chrome, ffmpeg and Python 3.10+. One-time setup: bash ~/.claude/skills/launch-film/scripts/setup.sh
---

# Launch Film

Turns a repository into a short film that looks designed, not generated: a calm drawing-sheet stage, sharp editorial type, the real product doing the real thing, a voice that says only what is true, and music cut to the picture. The quality bar is `examples/visualize-launch/` (the Visualize launch film, rebuilt on this engine). Open the closest example before you start:

- `examples/tiny/`: 12 s, stage only (wordmark → hook → terminal → end card). The smallest complete film.
- `examples/visualize-launch/`: 42 s, flagship. A product page built part by part on the voice's words, real step seeks, a real click and slider drag, ghosted end card.
- `examples/kit-demo/`: 30 s, scene kit with no product UI. A flow machine with a travelling token and a glass wall, a diff with locked craft, tiles bound to real data, a measured counter. `directions/` holds the 3-direction board it was picked from.

## Starting it

Whatever the user typed after `/launch-film` is their first answer: platform, length, goal, or the video they picture. Use it. Skip any round-1 question it already answers, and treat a description of the video as the open "picture in your head" answer, writing the two follow-up questions from it. If they typed nothing, don't ask "what do you want?" in a vacuum: do step 1 (read the repo, write the dossier), send the short "here is what I found" message with 2–3 visual ideas from the data, and then start round 1.

## The one idea that matters

**Film the real thing, and let one timeline, measured from the voice, drive picture and sound.** People forgive plain design. They don't forgive a fake UI, a claim that isn't true, or a caption that shows up before the words. Go down this capture ladder for every shot and stop at the first rung that fits:

1. **The running product.** A local URL (`npm run dev`, `localhost:3000`), a built HTML file, a docs site, a Storybook. Drive it with real clicks, drags, typing and app hooks.
2. **A real artifact the repo produces.** An example output, a generated report or page, a rendered chart. Build it, then film it as a page.
3. **Real terminal output.** Run the actual command and put its actual lines in a `terminal` element. Never invent output.
4. **The real code.** A `code` card from the actual source: the API call, the config, the three lines that matter.
5. **A scene from the kit, bound to real data.** When the story is in the data or the structure (results, a pipeline, a boundary, the one change that matters), draw it with `tiles`, `flow`, `diff`, `compare` and `counter`. Every number comes from a repo file via `$from`. This is how a repo with no UI still gets a film people watch.
6. **A still image.** A real screenshot or the logo, on the stage. This is the last resort; say so in the script.

Never draw a UI that doesn't exist, and never show a number the repo can't produce. Most films mix rungs: the real product for the hero, and a kit scene for the result.

The two most common failures:
- **Generic copy.** "Revolutionize your workflow." Fix it with the product's own nouns and one concrete action per beat.
- **Text that fights the subject.** Captions over the hero, or before their words are spoken. Fix it with one caption slot, and captions timed from the voice (the engine does this).

## What makes the output good

- **The closed set.** The `editorial` look:
  - paper `#f6f5f0`;
  - Times New Roman captions with no italics;
  - a Playfair Display SC wordmark and IBM Plex Mono for code and labels;
  - one accent (`#d95a2b`);
  - a faint dot-grid "drawing sheet" with registration marks;
  - one easing curve and mask-reveal text.
  
  The `modern` look swaps in Manrope, with serif-italic emphasis. The engine enforces both, so don't restyle per film.
- **One motif, carried through.** Every film names one recurring visual idea (`film.motif`), e.g. "every run is a tile" or "one request crossing the system". Every scene shows that unit in a new situation. This is what makes a film feel designed rather than assembled; the palette and scenes vary per film, the motif ties them together.
- **Dense and true.** Every beat shows the product doing one real thing, and every number on screen or in the voice comes from the repo: a model, a test, a benchmark or a command's output. Write each claim's proof path into the beat (`"claim"` + `"proof"`).
- **Two looks.** Muted on autoplay, the captions alone tell the story. With sound, the voice adds the why, never repeats the caption word for word, and never runs ahead of the picture.

## What this skill decides for you

| Decision | Default | Ask? |
|---|---|---|
| Platform, format, length | from the interview; presets `x`, `linkedin`, `linkedin-portrait`, `youtube`, `vertical`, `square`, `web-hero` | **Ask** (round 1) |
| Goal and call to action | from the interview | **Ask** (round 1) |
| Story spine | you draft 3 options from the repo; they pick | **Ask** (round 2) |
| What to show and never show | candidates from the repo dossier; they pick | **Ask** (round 3) |
| Vision | the user's own words (one open question), plus 2 follow-ups generated from it | **Ask** (open question + round 2) |
| Direction: motif, scenes, palette | 2–3 directions rendered as real frames (`lf board`); they pick or mix | **Ask** (round 3) |
| Voice, music | Kokoro `af_heart` at 0.95, calm D-major score | **Ask** (round 4) |
| Capture source per shot | the ladder above | Decide; show it in the script |
| Caption slot, size, timing | lower slot, ≤ 7 words, on from the voice's start to the beat's end | Decide |
| Theme switches mid-film | none | Decide |
| Loudness | −16 LUFS, true peak ≤ −1.5 dBFS | Decide |
| Resolution | render 2×, deliver 1× plus a 2× master | Decide |
| Where files live | `<repo>/launch/<film-id>/` (never a temp folder) | Decide |

## Workflow

Most of the quality is decided in steps 1–3, before anything renders. Don't skip the interview, even if the request sounds complete. The answers become the film's defaults.

1. **Read the repo, then write a dossier.** Read the README, the package or manifest, docs, examples, the CHANGELOG, any demos or screenshots, the CLI `--help`, and how to run it. Write `launch/<id>/dossier.md` using `templates/dossier.md`:
   - what it is, in one sentence;
   - features, each with the file that proves it;
   - **filmable surfaces** (URLs, commands, example pages) and how to start each;
   - provable numbers;
   - brand assets (name, logo, colours, install line, link);
   - risks (needs auth, needs keys, slow build).
   
   Try to start the product (dev server in the background, or build the examples) so you know what is really filmable.
2. **Interview, in depth.** Follow `references/interview.md`: about 16 questions plus one open one, every option drafted from this repo, recommended option first.
   - **Round 1** (AskUserQuestion): purpose, platform and length, call to action, audience.
   - **The open question** (plain text): "Describe the video you picture…" From the answer, write **two follow-ups that only make sense for this user**.
   - **Round 2:** those follow-ups, then the hook (3 drafts) and the feeling.
   - **Direction board:** write 2–3 direction sketches in `directions/A|B|C/film.json`. They use the repo's real data, differ in motif, scene types and palette, and have no voice. Run `lf board <dir>`, which renders real frames side by side and opens them for the user.
   - **Round 3:** direction (or a mix), storyboard (3 options shown with the question's `preview` layouts), elements (multi-select), palette.
   - **Round 4:** features to include, things never to show, claims allowed, sound.
   
   Write `brief.json` (including `vision`, `avoid`, `motif`, `palette`, `elements`, `excluded`, `claims`, `length`) and `brief.md`, with the user's own words quoted.
3. **Treatment, script and storyboard. This is the approval gate.**
   - Write the film as `launch/<id>/film.json`, starting from `templates/film.json`. `references/spec.md` covers shots, beats, elements, actions and the time grammar, and `references/story.md` has spines, pacing and copy rules.
   - Run these commands:
     ```
     lf check <dir> spec
     lf voice <dir>
     lf preview <dir>
     ```
     `lf voice` generates and Whisper-verifies every line; unchanged lines are cached. `lf preview` renders a 1× animatic plus one real frame per beat in `renders/storyboard.png` and `.html`.
   - Present all of it in one message: a logline, the length, `script.md` (time · shot · on screen · voice · action), the storyboard image, the capture source for each shot, which claims are proven by what, and 2–3 open questions.
   - Then ask with AskUserQuestion: approve, change copy, change structure, or change look and sound.
4. **Revise until approved.** Edit `film.json` only; never hand-edit the outputs. Re-run `lf voice` and `lf preview`, then show what changed, with the storyboard frames that changed. Repeat. Don't start the final render without a clear yes.
5. **Make the final.** Run `lf make <dir>`. It does voice, the 2× frame-exact picture, the score, the loudness master and mux, and `check all`. Every check must pass. `references/checks.md` explains each failure and its fix.
6. **Look like a critic.** Pull 6–8 frames from the **final file** (not the preview) with `ffmpeg -ss <t> -i renders/<id>-<format>.mp4 -frames:v 1`, at each beat's key moment, and open them:
   - Is every caption readable and clear of the subject?
   - Is every UI action visibly happening?
   - Is there nothing half-loaded and no dev overlay?
   - Does the end card read at a glance?
   
   Compare with `examples/visualize-launch`. Fix the problem and re-make if anything fails. A green check run is not this step.
7. **Hand over.** Give the deliverable paths (1×, 2× master, voice and music stems), the length, the loudness, and what's real versus compressed (for example, "the build is shown in 6 s; the real build takes minutes"). Say "listen before posting", because the score is checked by measurement, not by ear. If they want them, give the platform post copy following `references/story.md` §Posts.

**Time budget.** Dossier and interview take about 10 minutes. The first storyboard should come within about 10 minutes of approval of the brief. A preview takes about 1 minute per 40 s of film; a final takes about 4–8 minutes. If a product can't be started after two tries, say so and move that shot down the ladder.

## Rules (short form)

- **Scenes are data, never decoration.** Every tile, bar and counter is bound to a repo file (`$from`). Motion happens only when data or state changes. Glowing networks, particles, gradient blobs and spinning logos are out. *Why:* the builder asked for intrigue without AI slop; truth in motion is the intrigue. Enforced by `lf check spec` (typed-in numbers and raw colours fail).
- **Pictures over paragraphs.** At most 1/3 of beats are text on paper, never two in a row, and at most 3 scene types per film. *Why:* the first EOAI cut was a research paper read aloud. Enforced by `lf check spec`.
- **Real or nothing.** Every UI on screen is the product running; every output line came from a real run. *Why:* one fake frame discredits the whole launch. Enforced by `"claim"`/`"proof"` in the spec check, and by the look step.
- **Scope from the interview is binding.** Topics listed in `brief.json.excluded` never appear. *Why:* a launch film once showed a topic the founder had cut. Enforced by `lf check spec`.
- **One idea per beat, ≤ 7 words on screen.** The voice carries the rest. *Why:* text-heavy frames read as slides, not film. Enforced by `lf check spec` (fails above 12 words).
- **The voice drives time.** Never hard-code a time that depends on a sentence. Use `vo.start`, `vo.end`, `word:<w>` and `end`. *Why:* copy changes break fixed timings, and captions then land before or after their words. Enforced by `lf check timing`.
- **Every spoken line is verified.** Whisper must hear the script (match ≥ 0.9). Respell or record over anything it mishears. Enforced by `lf check voice`.
- **Build from the ground up when the product has parts.** Reveal parts on the words that name them, with transient pins. *Why:* it was the moment the builder called the best part of the Visualize film.
- **The camera holds; the product moves.** No zooms, whooshes, glows, sparkles, emoji or gradient blobs. Motion comes from the product itself and from mask-reveals on one easing curve.
- **Captions stay off the subject.** Use the lower slot, or `captionOpts.y` above an open panel. *Why:* captions once collided with V6 cylinders and an orchestrator node. Checked in the look step.
- **No mid-film theme switch.** *Why:* the builder rejected it.
- **Files live in the repo.** All files go in `launch/<id>/`; `lf init` writes a `.gitignore` for the heavy outputs. *Why:* a render was lost when a temp folder was retired.
- **Look at the final file, not the preview.** *Why:* a CSS rule once hid every caption while every check still passed. `__lfAudit` now catches that class of bug, but nothing replaces looking.

## When something is missing

| Situation | What to do |
|---|---|
| No UI at all (library, CLI) | Use stage shots: terminal with real output, code cards, the README's diagram as an image. Say so in the script. |
| Product needs a server or build | Start it in the background, wait for the URL, and set the shot's `wait` to a selector. If it won't start, ask once, then move down the ladder. |
| Needs login, keys or data | Ask for a demo account or seed script, or film the logged-out or public parts. Never film real user data. |
| Cookie banners, dev overlays, toasts | Add them to the shot's `hide` selectors. |
| App internals needed (3D scene, store) | Use a `preload` script that captures them before the app boots (see `examples/visualize-launch/preload.js`). |
| Whisper unavailable | Voice still works on durations alone. Tell the user the voice is unverified. |
| User wants a human voice | Put their recordings in `voice/own/<beat-id>.wav`; they replace the TTS and are still verified. ElevenLabs or other cloud TTS only with their explicit go-ahead, since the script leaves the machine. |
| No music wanted, or a licensed track | Set `"music": false`, and mix their track under `renders/*-2x.mp4` themselves, or ask for the file and duck it the same way. |
| Vertical format | Use the `vertical` preset. Keep text inside the middle 80%, use bigger captions (`size` 64+), and use one subject per beat. |
| Chrome, ffmpeg or Python missing | Run `lf doctor` and say exactly what to install. Don't claim a render happened. |

## Setup

Setup runs once. `lf` stands for `node ~/.claude/skills/launch-film/engine/lf.mjs`.

```sh
bash ~/.claude/skills/launch-film/scripts/setup.sh
```

| Command | Use it for |
|---|---|
| `lf init launch/<id> --format x` | starter `film.json`, `brief.json`, `.gitignore` |
| `lf script <dir>` | `script.md` from `film.json` (estimated timing until voice exists) |
| `lf voice <dir>` | generate and verify lines, re-time the film |
| `lf preview <dir>` | animatic, plus a still per beat, plus `storyboard.png` |
| `lf make <dir>` | final 2× picture, score, master, all checks |
| `lf check <dir> [spec\|voice\|timing\|preview\|final\|audio\|all]` | gates that exit 1 |
| `lf stills <dir> 3.2,8.5` | extra preview frames at exact times |
| `lf board <dir>` | render `directions/*/film.json` as a side-by-side board of real frames, and open it |
| `lf doctor`, `lf self-test` | environment check; prove the checks catch a broken film |

## References

Read these as you need them:

- `references/interview.md`: read at step 2. Every question, its options, why it matters, and how each answer maps to `brief.json` and `film.json`.
- `references/story.md`: read at step 3. Story spines, hooks, pacing by platform, copy and voice rules, the no-slop list, honesty rules and post copy.
- `references/spec.md`: read at step 3, whenever you write `film.json`. Every field, element, action and time expression, with patterns: build-up, step tour, drag, terminal, end card over a ghosted page, multi-shot.
- `references/capture.md`: read when a shot films a real product. Dev servers, waits, hiding chrome, preload hooks, WebGL, transforms, the virtual-clock caveats (network and websockets), and CLIs.
- `references/sound.md`: read at step 3 for voice choices and respelling, and at step 5 for score tags, the mix and loudness.
- `references/checks.md`: read when a check fails or at step 6. What each check proves, its fix, and the look protocol.
- `references/craft.md`: read before your first film. The closed set in detail, layout safe areas, motion rules, and the failures behind every rule, as stories.
