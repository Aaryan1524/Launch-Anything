# director.json: the film's art-direction bible

One per film, written after the audition. Every shot module reads its tokens (as CSS variables and `ctx.director`). The
lint fails any colour a shot uses that isn't in `director.color`. The v1 overlays (captions, terminal, pins) adopt its
fonts and colours automatically.

```json
{
  "medium": "riso-print",                     // a named medium; history.json protects it from repeating
  "thesis": "one sentence",
  "type": {
    "display": { "family": "Fraunces", "weight": 300, "track": "-0.02em" },
    "text":    { "family": "Instrument Sans" },
    "mono":    { "family": "Geist Mono" },
    "scale": [148, 72, 36, 18], "case": "sentence"
  },
  "color": { "family": "riso-warm", "bg": "#f2ebdd", "ink": "#1b1a17", "ink2": "#5d574c", "accent": "#e9472b", "data": ["#e9472b", "#2f5bd3", "#d9cfbb"] },
  "grid": { "columns": 12, "margin": 0.07, "negativeSpace": "high", "baseline": 8 },
  "motion": { "eases": { "enter": "expo.out", "move": "power3.inOut", "settle": "M0,0 C0.2,0 0.1,1.12 0.42,1.02 0.62,0.98 0.8,1 1,1" }, "tempo": "calm", "maxSimultaneous": 2 },
  "camera": { "grammar": ["locked", "slow-push"], "maxPush": 0.06 },
  "texture": { "background": "paper-halftone", "lighting": "flat print" },
  "optics": { "grain": 0.05, "halation": 0, "vignette": 0.12, "grade": { "contrast": 1.03, "warmth": 0.2 } },
  "sound": { "engine": "procedural", "bpm": 84, "key": "F", "mood": "calm", "pulse": false, "sfx": "paper, tactile" },
  "never": ["centred serif on an empty page", "glow", "more than two type sizes on screen", "gradients"]
}
```

Fonts available (all OFL; see `fonts/manifest.json`): Fraunces (variable: opsz, wght, italic), Instrument Serif (and its italic), Playfair Display SC, Geist, Instrument Sans, Space Grotesk, Manrope, Geist Mono, IBM Plex Mono, plus system Times New Roman.

## Mediums: start from these, then make them yours

| Medium | Type | Colour | Motion and camera | Texture / optics | Best for |
|---|---|---|---|---|---|
| **riso-print** | Fraunces 300 + Instrument Sans | warm paper, 2 spot inks | calm, mask reveals, hand-drawn (Rough.js) builds | halftone shader, grain 0.05 | explainers, research, OSS |
| **glass-studio** | Geist 600 tight + Geist Mono | near-black + one hot accent | punchy slams on downbeats, slow orbits around lit 3D screens | glass planes, halation 0.2, vignette | product launches with a real UI |
| **brutalist-terminal** | Space Grotesk 700 huge + Geist Mono | black/white + signal colour | hard cuts on beats, scramble/decode type, flash frames | scanline-free, grain 0.08, high contrast | CLIs, dev tools, infra |
| **swiss-grid** | Geist / Instrument Sans only | white + red | strict grid, objects slide on axis, no rotation | none; crisp | design tools, data products |
| **blueprint** | Space Grotesk + IBM Plex Mono | navy + amber + sky | diagrams draw on, measured camera tracking | dither shader, light grain | systems, architecture deep-dives |
| **editorial-print** (v1) | Playfair SC + Times | paper | mask reveals | drawing sheet | *recently used: blocked by history unless --series* |

## Never-rules that bite

Write them as things a reviewer could point at in a frame: "a gradient behind text", "three type sizes in one frame",
"anything rotating that isn't a real object", "a word appearing without the voice saying it". Avoid vague ones like "no slop".
Copy the user's rejected clichés in verbatim.
