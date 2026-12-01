// v2 shot runtime (page side). Loads a film's bespoke shot module and drives it from virtual time.
// Contract (see templates/shot.mjs):
//   export const meta = { id, shutterSamples, requiresWebGL, assets: [] }
//   export async function mount(ctx)   — build the scene; timelines PAUSED; no wall-clock
//   export function render(state)      — pure function of state (may return a Promise, e.g. a video seek)
//   export async function unmount(ctx)
(() => {
  const S = window.__LFSHOT; // { shot, view, director, data, words, grid, fps, base }
  const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seedOf = (s) => [...String(s)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 2166136261);
  let mod = null, ctx = null;

  const container = document.getElementById("shot");
  const { w, h, dpr, safe } = S.view;
  const aspectName = typeof S.view.aspect === "string" ? S.view.aspect : null, aspect = w / h; // numeric (w/h): portrait is aspect < 1
  Object.assign(container.style, { position: "fixed", left: "0", top: "0", width: `${w}px`, height: `${h}px`, overflow: "hidden" });

  // fonts named by director.json, served from the skill's font library
  const fontCss = (S.fonts || []).map((f) => `@font-face { font-family: "${f.family}"; src: url(${f.url}) format("woff2"); font-weight: ${f.weights || "100 900"}; font-style: ${f.style || "normal"}; font-display: block; }`).join("\n");
  const st = document.createElement("style"); st.textContent = fontCss; document.head.appendChild(st);

  // director tokens as CSS variables, so shot CSS stays inside the film's art direction
  const d = S.director || {};
  const vars = { "--bg": d.color?.bg, "--ink": d.color?.ink, "--ink2": d.color?.ink2, "--accent": d.color?.accent, "--paper": d.color?.bg,
    "--display": d.type?.display?.family ? `"${d.type.display.family}"` : null, "--text": d.type?.text?.family ? `"${d.type.text.family}"` : null, "--mono": d.type?.mono?.family ? `"${d.type.mono.family}"` : null };
  (d.color?.data || []).forEach((c, i) => (vars[`--data${i + 1}`] = c));
  for (const [k, v] of Object.entries(vars)) if (v) document.documentElement.style.setProperty(k, v);
  document.documentElement.style.background = d.color?.bg || "#000";

  const beatsIn = (S.shot.beats || []);
  const wordsIn = (S.words || []).filter((x) => x.t0 >= S.shot.t0 - 0.01 && x.t0 < S.shot.t1);
  const grid = S.grid || { beats: [], downbeats: [], energy: [], fps: S.fps };

  function stateAt(t) {
    const shot = S.shot, dur = Math.max(1e-6, shot.t1 - shot.t0);
    const beat = beatsIn.find((b) => t >= b.t0 && t < b.t1) || beatsIn[beatsIn.length - 1] || null;
    let active = null, idx = -1;
    for (let i = 0; i < wordsIn.length; i++) { const x = wordsIn[i]; if (t >= x.t0 && t < x.t1 + 0.12) { active = x; idx = x.index; } }
    let last = -1e9; for (const bt of grid.beats) { if (bt <= t) last = bt; else break; }
    const isDown = grid.downbeats.some((db) => Math.abs(db - last) < 1e-3) && t - last < 1 / S.fps;
    const ei = Math.max(0, Math.min((grid.energy?.length || 1) - 1, Math.round(t * (grid.fps || S.fps))));
    return {
      t, shotTime: t - shot.t0, shotProgress: Math.min(1, Math.max(0, (t - shot.t0) / dur)),
      beatId: beat?.id ?? null, beatProgress: beat ? Math.min(1, Math.max(0, (t - beat.t0) / Math.max(1e-6, beat.t1 - beat.t0))) : 0,
      beatStart: beat?.t0 ?? shot.t0, beatEnd: beat?.t1 ?? shot.t1,
      activeWord: active ? active.w : null, wordIndex: idx, wordStart: active?.t0 ?? null,
      audioEnergy: grid.energy?.length ? grid.energy[ei] : 0, beatPulse: last > -1e8 ? Math.exp(-(t - last) / 0.18) : 0, isDownbeat: isDown,
      viewport: { width: w, height: h, aspect, aspectName, safeZone: safe, dpr }, data: S.data, director: d, cues: S.cues || {},
    };
  }

  window.__lfMountShot = async () => {
    // fonts are fetched lazily on first use; force every director face to load before frame one (v1 rule #19)
    await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
    await Promise.all((S.fonts || []).map((f) => document.fonts.load(`${f.style === "italic" ? "italic " : ""}48px "${f.family}"`).catch(() => {})));
    await document.fonts.ready;
    mod = await import(S.moduleUrl);
    ctx = {
      container, width: w, height: h, dpr, aspect, aspectName, safeZone: safe, director: d, data: S.data,
      assets: Object.fromEntries((mod.meta?.assets || []).map((a) => [a, `${S.base}/film/${a}`])),
      asset: (p) => `${S.base}/film/${p}`, rng: mulberry32(seedOf(S.shot.id)), words: wordsIn, beats: beatsIn, cues: S.cues || {},
      shot: { id: S.shot.id, t0: S.shot.t0, t1: S.shot.t1, duration: S.shot.t1 - S.shot.t0, clip: S.shot.clip, params: S.shot.params || {} },
      lib: (name) => import(`${S.base}/lib/${name}/index.js`),
      seekVideo: (v, t) => window.__lfSeekVideo(v, t),
    };
    if (mod.mount) await mod.mount(ctx);
    return { meta: mod.meta || {} };
  };
  window.__shotRender = async (t) => { if (mod?.render) { const r = mod.render(stateAt(t)); if (r && typeof r.then === "function") await r; } };
  window.__shotUnmount = async () => { if (mod?.unmount) await mod.unmount(ctx); };
})();
