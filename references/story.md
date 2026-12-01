# Story, pacing and copy

## Spines (pick one; each beat is about 3–4 s)

| Spine | Beats | Best for |
|---|---|---|
| **The turn** (flagship) | mark → tension hook (2 lines) → one command → built from the ground up → it teaches (2–3 steps) → you play → the line → end card | launches of tools that make things |
| **Show, then tell** | cold open on the hero moment → title → how (3 steps) → proof → install | visual products; vertical |
| **Before and after** | the old way (slow, painful, true) → the cut → the new way, same task → the difference as a number → CTA | dev tools, performance |
| **One feature** | "New in v2" kicker → the problem in one line → the feature doing it → the edge case it handles → how to get it | release clips |
| **Tour** | title → 3–4 features, each one beat with a real interaction → one line → card | demos, YouTube |
| **Question** | a question the viewer has → the product answers it visually → "now ask yours" → card | education, explainers |
| **The honest twist** | the viewer's question → how it was tested (the machine, with its boundary) → the result *with its uncertainty* as the hero → what was safe → check it yourself → card | research, evals, benchmarks; audiences who distrust hype |
| **Silent loop** | 4–5 beats of pure product motion with captions, no voice, loops cleanly | website hero |

## Hooks (first 2 seconds decide the reach)

- ≤ 8 words a line, at most two lines. True, and about the viewer's world, not your product's name.
- Shapes:
  - **Tension:** "AI gave us infinite answers. / Not understanding."
  - **Cost:** "This took a day. / Now it's one command."
  - **Question:** "How does a jet engine actually work?"
  - **Cold open:** the hero moment with no text, then the title at 2 s.
- On vertical, the hook is on screen in the very first frame. On X and LinkedIn, the first frame is the thumbnail, so make it read as a still.

## Pacing

- One idea per beat. A beat that needs two captions is two beats.
- Voice lines are 4–14 words. Leave 0.5 s of air after each line (`pad`), and 0.8 s after a punchline.
- The hero beat is the longest: let the product move for 1–2 s with no new text.
- Every 6–8 s something new must happen on screen: a part, a step, an interaction or a cut.
- End-card hold: at least 3 s. The last voice line ends before the card, so the card breathes with music only.
- Total length should be at the low end of the platform target. Cutting a beat almost always helps.

## Copy rules

- On screen, use **≤ 7 words**, in sentence case, ending with a full stop. The caption is the headline of the beat; the voice is the sentence around it.
- The voice never reads the caption word for word unless it's the hook or the final line, where saying it is the point.
- Use the product's own nouns ("Tune", "bypass ratio", "studio"), never "solution", "platform" or "experience".
- Prefer verbs about what the product does to verbs about what it means ("builds the engine from nothing", not "empowers learning").
- **No-slop list** (`lf check spec` fails on these): revolutionize, game-changer, unleash, supercharge, seamless, cutting-edge, next-level, harness the power, fast-paced world, elevate your, unlock the power, skyrocket, 10x your, magic, effortless, blazing fast, world-class, state-of-the-art.
- Numbers are written as people say them in the voice ("thirty times"), and as digits on screen ("30×").

## Honesty rules

- A claim is anything that could be false: speed, accuracy, "checked", "verified", a count or a comparison. Each needs a `proof` file and a matching entry in `brief.json.claims`.
- Show compressed time honestly. A build that takes minutes can be shown in 6 s, but never say "in 6 seconds". Say in the hand-over what was compressed.
- Never show other people's products, logos or data without permission.

## Recuts

To cut a second format from the same film, copy `film.json` to a new folder, change `format`, and adjust:
- **Vertical:** fewer beats, caption `size` 64–72, `y` for captions above the bottom 20%, and the terminal at `scale` 1.0.
- **Web-hero:** `"voice": false`, `"music": false`, and loop the last beat into the first.

Then run `lf voice` (cached) and `lf preview`.

## Posts (when the user wants copy)

- **X:** the first post is "Introducing <Name>", then a one-line promise, three short bullets of real features, and an install line. Keep it ≤ 280 characters. Follow-ups carry one clip each, and the link goes in the last post.
- **LinkedIn:** the same opener, then "Why I built it", then "How it works" in plain prose, then a feature list, open source and licence, the link, and 3–5 hashtags. Only one video per post; extra clips go in the first comment.
- Count characters with a script before presenting.
