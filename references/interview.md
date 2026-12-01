# The interview

The interview decides the film. A great launch film is a handful of specific decisions:
- who it's for;
- the one thing they should feel;
- the **picture in the user's head**;
- the **signature motif**;
- the hero moment.

Keep the total around **16 multiple-choice questions plus one open question**. Every option is drafted from this repo, never generic, and your recommended option goes first, marked "(Recommended)". Never ask what the repo already answers.

Before round 1, send one short message, so the user sees you read the repo:
- what the product is, in one line;
- 3–6 features, each with the file that proves it;
- what you can film for real, and what you can't;
- the provable numbers you found;
- **2–3 visual ideas the data suggests**, e.g. "90 runs per arm → every run could be a tile", or "the loop has a trust boundary → a glass wall".

## Round 1: Purpose, platform, audience (AskUserQuestion, 4 questions)

1. **What is this video for?** Launch · Feature or release · Demo or explainer · Pitch.
2. **Where is it mainly posted, and how long?** Merge platform and length into one option each:
   - X · 16:9 · 30–45 s
   - LinkedIn · 16:9 or 4:5 · 45–75 s
   - Reels / Shorts · 9:16 · 20–35 s
   - YouTube or website hero
3. **What should a viewer do right after?** Star or install · Try it now (URL or command) · Waitlist or sign up · Remember the name.
4. **Who is watching?** Developers who'd use it · Technical founders and builders · Non-technical users · A mixed feed (plain words, one technical detail).

## Open question: the picture in their head (plain text, not AskUserQuestion)

Ask it as a normal message and wait for the answer:

> Describe the video you picture, in your own words: a vibe, a moment you can see, a video you loved (links welcome), anything that must be in it, anything you hate in launch videos. A few sentences is plenty, or say "surprise me".

Read the answer for the things the multiple-choice questions can't capture:
- the **tone words** they use;
- the **concrete moment** they can see;
- the **references** they give (take their qualities, never their look);
- **dislikes**, which go into `brief.json.avoid`.

Then write **two follow-up questions that only make sense for this user**, and ask them in round 2. Examples:
- They wrote "like an Apple keynote reveal": ask "Should the hero be revealed in one slow push, or built piece by piece?" (options drafted).
- They wrote "people distrust self-graded results": ask "Should the honest result (not significant) be the twist, or a footnote?"
- They linked a video: ask which of the qualities you found in it they meant (pace, framing or restraint), as a multi-select.
- They said "surprise me": skip the follow-ups. Round 2 then has the hook and the feeling only, and the board carries the choice.

## Round 2: Their vision, sharpened (AskUserQuestion, up to 4 questions)

5–6. **The two follow-ups** generated from their answer.

7. **Which opening hook?** Offer three drafts written for this repo and audience, ≤ 8 words a line, true, about the viewer's world rather than the product name.
   - *Weak:* "Does GUARD make an agent better?" The viewer doesn't know GUARD.
   - *Strong:* "Can an agent improve itself, honestly?"

8. **What should they feel by the end?** I get it (clarity) · I want it (desire) · I trust it (rigour) · That's clever (delight). This sets the music mood and the pacing.

## Direction board (between rounds 2 and 3)

Before asking about look and motif, **show it**. Write 2–3 direction sketches in `launch/<id>/directions/<A|B|C>/film.json`. Each is 1–3 beats, uses the repo's **real data** through `$from`, and has `"voice": false`. Each direction differs in:
- **motif** (the recurring visual idea);
- **scene types**;
- **palette**.

Then run `lf board launch/<id>`. It renders real frames side by side into `renders/board.png` and opens `board.html` in the browser. Tell the user to look at it, then ask round 3.

Good directions differ in idea, not decoration. For example:
- **A, the machine:** a flow where one real unit travels the system.
- **B, count it:** tiles, where one tile is one real item.
- **C, the change:** a diff, where the one edit that matters types itself in, with what's locked around it.

Use the repo's own nouns and numbers in every frame.

## Round 3: Creative direction (AskUserQuestion, 4 questions; use `preview` for ASCII layouts)

9. **Which direction?** A · B · C · Mix, e.g. "A's motif with C's palette". The user describes a mix in Other.
10. **Which storyboard?** Three beat lists in the chosen direction. Use the question's `preview` field to show each as a compact frame-by-frame layout:
    ```
    0:00  ▢ wordmark rises
    0:03  "Can an agent improve itself, honestly?"
    0:08  ● a run travels the loop → PROMOTE
    0:15  ▤ 270 tiles fill three rows (hero)
    0:26  "Not enough to be sure."
    0:32  ▭ terminal: the real command, real output
    0:38  end card
    ```
11. **Which elements must appear?** (multiSelect) The real product UI · Tiles (counts) · Flow (a unit moving through the system) · Diff (the change that matters) · Compare (values with their uncertainty) · Counter (one big number) · Terminal (real output) · Code (real lines). At most 3 scene types make the cut; say so if they pick more.
12. **Palette?** Paper (warm, ember accent) · Cobalt (cool, blue accent) · Ink (dark) · Blueprint (navy and amber, engineering drawing). Or use the brand's accent colour on Paper. Recommend the one the board showed best.

## Round 4: Repo specifics and sound (AskUserQuestion, 4 questions)

13. **Which features must appear?** (multiSelect, ≤ 6 from the dossier, each with "shown via: <surface or scene>") If more than 4 are picked, propose 3 in the film and the rest in the post copy.
14. **Anything that must NOT appear?** (multiSelect + Other) This becomes `brief.json.excluded`, which is checked.
15. **Which claims can we make?** (multiSelect) Only claims you found proof for, each with its file. Each becomes a beat's `claim` + `proof`, and scene numbers are bound with `$from`.
16. **Sound?**
    - Voice (`af_heart`) plus an original score (Recommended).
    - Another voice: offer `am_michael`, `bf_emma` and `bm_george`, and play samples.
    - My own recorded voice.
    - Score only.
    - Silent.

## After the interview

Write `brief.json`, which the checks read:

```json
{ "goal": "launch", "platform": "x", "length": 45, "audience": "builders shipping agents",
  "vision": "<their words, verbatim>", "avoid": ["<dislikes>"], "hook": "...", "feel": "trust",
  "direction": "B", "motif": "every run is a tile", "palette": "paper", "elements": ["tiles", "flow", "terminal"],
  "include": ["..."], "excluded": ["..."], "claims": [{ "text": "...", "proof": "path" }],
  "voice": "af_heart", "music": "calm", "cta": "star on GitHub", "link": "github.com/..." }
```

Also write `brief.md`: the same facts as prose, with the user's own words quoted, and anything assumed marked "assumed".

**If the user says "just go":** pick the recommended options, still render the direction board and pick the strongest one yourself, then list every assumption at the top of the script message.
