# lib/legacy

The v1.1 scene kit (`tiles`, `flow`, `diff`, `compare`, `counter`, `stamp`) and overlay elements (captions, titles,
terminal, code card, pins, cursor) still live in `engine/scenes.js` and `engine/runtime.js`, and still work inside
v2 films as overlays on any shot. They are **optional helpers, never defaults**: a v2 film's look comes from its
own `director.json` and `shots/*.mjs`. The overlay picks up the director's fonts and colours automatically.
