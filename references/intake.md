# Taste-first intake

The v1 interview asked 16 questions and produced films that all looked alike. v2 asks for **taste anchors** and only
the few things nothing else can tell you. The answers become `brief.json`.

## Before asking: the "here is what I found" message (5–8 lines)

- What it is, in one line.
- 3–6 provable features, each with the file or command behind it.
- What's filmable for real: URLs, commands, artifacts.
- 2–3 visual ideas the data suggests, e.g. "every run is a tile", "the request crosses a trust boundary", "the diff that fixes it".
- The playbook you'd use, and why.

## The one intake turn (plain text)

> To direct this properly I need three things, all optional:
> 1. **References** (0–4): links, images, short clips, or words ("Teenage Engineering manuals", "a Swiss poster", "Apple's AirPods Pro film").
> 2. **Anything human** you'd like in it: a phone voice memo of you explaining it, a B-roll clip, a napkin sketch photo.
> 3. **Where it's going:** X, LinkedIn, YouTube, Shorts or Reels, website. I'll cut every aspect you need from one film.

Then run `lf intake <dir> <each ref>`. It saves URL screenshots, scene-change keyframes from clips, and images, plus `refs/sheet.jpg`. Open the sheet. For each reference, write one line in `brief.md` naming the *quality* you'll take (pacing, how type sits, negative space, camera behaviour, sound texture) and the *look* you won't copy. References inform; they're never traced.

## The 3–5 questions (AskUserQuestion, options drafted from the repo)

Ask only what the repo and references can't answer:

1. **Thesis.** "In one sentence, what should a viewer believe after watching?" Offer 3 drafts from the dossier.
2. **The magic moment.** "Which single moment should people remember?" Offer 3 real candidates, e.g. "the page measuring itself", "a run crossing the oracle wall", "the build going green". This becomes the longest shot, with the accent and the downbeat.
3. **Audience sophistication.** "Who must get it on the first watch?" Options: insiders who know the field · builders in adjacent fields · a general audience.
4. **Clichés to reject** (multiSelect). Pre-fill the ones this category falls into: glowing node networks, a typing cursor on black, "Introducing X" over a gradient, stock-style laptop shots, emoji callouts, a countdown, whooshes on every cut. The user's picks become `director.never` rules.
5. *(only if needed)* **Voice.** Generated (Kokoro), your recorded memo (`human`), or captions only.

If the user says "just go": draft the answers yourself, mark them "assumed" in `brief.md`, still run the audition, and list the assumptions at the top of the storyboard message.

## brief.json (read by the checks and the audition)

```json
{ "playbook": "product-launch", "platforms": ["x", "linkedin"], "aspects": ["16:9", "4:5"], "length": 45,
  "references": [{ "ref": "https://…", "take": "type sits low-left with huge negative space", "avoid": "their palette" }],
  "human": { "voice": "voice/human.m4a", "broll": [] },
  "thesis": "…", "magic_moment": "…", "audience": "builders", "reject": ["glowing node networks", "typing cursor on black"],
  "excluded": ["…"], "claims": [{ "text": "…", "proof": "path" }], "cta": "…", "link": "…" }
```
