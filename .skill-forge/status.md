# Status: launch-film

- **Job:** new skill
- **Where the skill lives:** user-level skill folder (~/.claude/skills/launch-film), usable in any repo
- **Last updated:** 2026-11-26
- **Current step:** 9 (loop) — v1.1 from the EOAI review: scene kit, palettes, motif, vision + direction board, watchability checks
- **Builder is testing:** v1.1 on the EOAI repo (their run is the eval)
- **Next action:** build v1.2 from .skill-forge/plan-v1.2.md (styles, shaders, kinetic type, transitions, new scenes, grain) — fonts already downloaded
- **Previous next action:** run the 3 evals in a real repo (billed agent runs — ask first); put the skill in a git repo with CI that runs `lf self-test` and rebuilds examples/tiny

## Gates

| Step | Gate | Passed? | Proof |
|---|---|---|---|
| 0 Intake | Brief confirmed or assumptions listed | yes (assumed parts listed in brief.md) | builder's request + in-session taste |
| 1 Great | checkable statements | yes | SKILL.md "What makes the output good", checks.md |
| 2 Failures | ≥ 10 with examples | yes (21) | failures.md |
| 3 Decisions | none left to chance; ≤ 3 asked up front | yes (platform/goal, story, scope; look/voice/music confirmed) | decisions.md, SKILL.md table |
| 4 Idea and workflow | newcomer can follow | yes | SKILL.md workflow 1–7 |
| 5 Engine and examples | two examples build from one command; deterministic | yes | `lf make examples/tiny` → all checks pass; `lf preview examples/visualize-launch` → ok; resolve hashes identical |
| 6 Checks | fail on broken, pass on examples | yes (v1.1: self-test covers 8 fault types; new checks flag the EOAI cut's 2 text-only beats, 59 s vs 45 s, and 2 empty terminals) | `lf self-test` ok; visibility audit caught a real hidden-overlay bug (#21) and an empty title line |
| 7 Evals | skill wins on evals | NOT RUN | evals/ has 3 cases |
| 8 Product surface | stranger gets a result in 5 min | partly | README, LICENSE, CHANGELOG, setup.sh, lint --product passed (1 warn: no CI) |

## Assumed
- Kokoro af_heart default; cloud TTS only with consent.
- Editorial look is the default (builder's final choice in the VISUALIZE film).

## Untested
- Smoke-tested: vertical preset + a real page over http:// (CSP bypass, auto-fit text, real Tune click) — preview + checks pass. Not yet a full make in vertical.
- Flagship final (2×) on the generic engine — preview verified; the original film was made with the bespoke pipeline.
