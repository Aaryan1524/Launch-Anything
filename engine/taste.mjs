// v2 Taste & Craft gates (added to — never replacing — the 24 v1.1 gates) + a determinism/slop lint for shot modules.
//   1 pacing      no span > 3.5 s with near-zero visual change; no two consecutive shots with the same layout silhouette
//   2 originality director metadata and frame hashes vs the last 3 films in history.json (unless film.series)
//   3 sync        scheduled shot cuts and kinetic cues land within ±60 ms of a beat (beats.json) or a spoken word start
//   4 legibility  every text block inside the platform safe zone, inside the frame, WCAG contrast from real pixels
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { recent, dhashAt, hamming } from "./history.mjs";
import { ASPECTS } from "./presets.mjs";
const readJSON = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : d);
const slug = (a) => a.replace(":", "x");

// tiny grey frames from a video at `sps` samples per second
function greyFrames(video, sps = 6, W = 64, H = 36) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", video, "-vf", `fps=${sps},scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 28 });
  const buf = r.stdout || Buffer.alloc(0), n = Math.floor(buf.length / (W * H));
  return Array.from({ length: n }, (_, i) => buf.subarray(i * W * H, (i + 1) * W * H));
}
const meanAbs = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

export function pacingGate(video, res) {
  const fails = [], warns = [], sps = 6, frames = greyFrames(video, sps);
  let run = 0, start = 0;
  for (let i = 1; i < frames.length; i++) {
    const d = meanAbs(frames[i], frames[i - 1]);
    if (d < 0.35) { if (!run) start = (i - 1) / sps; run++; } else run = 0;
    if (run / sps > 3.5) { fails.push({ what: `dead stretch: almost nothing changes from ${start.toFixed(1)}s for > 3.5 s`, fix: "give the hold a reason to exist (a slow push, a reveal, the product moving) or cut it shorter (taste gate 1)" }); run = -1e9; }
  }
  // consecutive shots: compare where the ink sits at the end of each shot (its settled composition)
  const shots = res.shots.filter((s) => s.t1 - s.t0 > 0.8);
  for (let i = 1; i < shots.length; i++) {
    const a = inkMask(video, shots[i - 1].t1 - 0.35), b = inkMask(video, shots[i].t1 - 0.35);
    const iou = maskIoU(a, b);
    if (iou != null && iou > 0.72) fails.push({ what: `shots ${shots[i - 1].id} → ${shots[i].id} have the same layout silhouette (ink overlap ${(iou * 100).toFixed(0)}%)`, fix: "change scale, axis or composition between consecutive shots" });
  }
  return { fails, warns };
}

// where the ink is: cells that differ from the frame's own background (its median), so grain, vignette and paper texture don't count
export function inkMask(video, t, W = 48, H = 27) {
  const out = spawnSync("ffmpeg", ["-v", "error", "-ss", String(Math.max(0, t)), "-i", video, "-frames:v", "1", "-vf", `scale=${W * 4}:${H * 4}:flags=area,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 }).stdout;
  if (!out?.length) return null;
  const med = [...out].sort((x, y) => x - y)[out.length >> 1], m = new Uint8Array(W * H);
  for (let y = 0; y < H * 4; y++) for (let x = 0; x < W * 4; x++) if (Math.abs(out[y * W * 4 + x] - med) > 40) m[(y >> 2) * W + (x >> 2)] = 1;
  return m;
}
export function maskIoU(a, b) {
  if (!a || !b) return null; let i = 0, u = 0;
  for (let k = 0; k < a.length; k++) { i += a[k] & b[k]; u += a[k] | b[k]; }
  return u < 12 ? null : i / u; // near-empty frames can't be compared
}

export function originalityGate(dir, res, video, { series = false } = {}) {
  const fails = [], warns = [];
  const director = readJSON(join(dir, res.director || "director.json"), {});
  const firstLine = res.voice?.[0]?.text || (res.shots[0]?.elements || []).map((e) => e.text || e.lines?.map((l) => l.text).join(" ")).find(Boolean) || "";
  const me = { visual_medium: director.medium, font_pair: [director.type?.display?.family, director.type?.text?.family].filter(Boolean).join(" + "), palette_family: director.color?.family, opening_hook: firstLine };
  const past = recent(3).filter((f) => f.id !== res.id);
  if (!series) for (const f of past) for (const k of ["visual_medium", "font_pair", "palette_family"]) if (me[k] && f[k] && String(me[k]).toLowerCase() === String(f[k]).toLowerCase())
    fails.push({ what: `${k} "${me[k]}" repeats ${f.id}`, fix: "choose a different medium / font pair / palette, or mark the film as part of a series (film.series: true) (taste gate 2)" });
  if (!series && me.opening_hook) for (const f of past) { const a = me.opening_hook.toLowerCase().split(/\W+/).filter((w) => w.length > 3), b = new Set((f.opening_hook || "").toLowerCase().split(/\W+/).filter((w) => w.length > 3)); const ov = a.filter((w) => b.has(w)).length; if (a.length && ov / a.length > 0.5) fails.push({ what: `opening hook echoes ${f.id}: "${f.opening_hook}"`, fix: "open with a different idea" }); }
  if (!director.medium) warns.push({ what: "director.json has no medium", fix: "name the visual medium so history can protect it" });
  if (video && !series) {
    const d = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", video], { encoding: "utf8" }).stdout);
    const mine = [0.08, 0.24, 0.4, 0.56, 0.72, 0.9].map((f) => dhashAt(video, d * f)).filter(Boolean);
    for (const f of past) { const close = mine.filter((h) => (f.hashes || []).some((g) => g && hamming(h, g) <= 6)).length; if (close >= 4) fails.push({ what: `${close} of 6 contact-sheet frames look like ${f.id}`, fix: "this reads as a template repeat; change composition and medium" }); }
  }
  return { fails, warns, me };
}

export function syncGate(dir, res, tol = 0.06) {
  const fails = [], warns = [];
  const grid = readJSON(join(dir, "audio", "beats.json"), null);
  const V = readJSON(join(dir, "voice", "voice.json"), { lines: {} });
  const words = []; for (const v of res.voice || []) for (const [, a] of V.lines?.[v.id]?.words || []) words.push(v.at + a);
  const marks = [...(grid?.beats || []), ...words];
  if (!marks.length) { warns.push({ what: "no beat grid or word timings to sync against", fix: "run lf beats / lf voice" }); return { fails, warns }; }
  const near = (t) => Math.min(...marks.map((m) => Math.abs(m - t)));
  const events = [...res.shots.slice(1).map((s) => ({ t: s.t0, what: `cut into ${s.id}` }))];
  for (const [beat, cues] of Object.entries(res.cues || {})) for (const [name, t] of Object.entries(cues)) events.push({ t, what: `${beat}.${name}` });
  for (const e of events) { const d = near(e.t); if (d > tol) fails.push({ what: `${e.what} at ${e.t.toFixed(3)}s is ${(d * 1000).toFixed(0)} ms from any beat or word`, fix: "re-run lf beats (the score refits its grid), or anchor the cue to word:<w> (taste gate 3)" }); }
  return { fails, warns, checked: events.length };
}

// relative luminance contrast of the darkest vs brightest pixels inside a text rect
function rectContrast(video, t, r, W, H) {
  const x = Math.max(0, Math.floor(r.x - 4)), y = Math.max(0, Math.floor(r.y - 4)), w = Math.min(W - x, Math.ceil(r.w + 8)), h = Math.min(H - y, Math.ceil(r.h + 8));
  if (w < 4 || h < 4) return null;
  const out = spawnSync("ffmpeg", ["-v", "error", "-ss", String(t), "-i", video, "-frames:v", "1", "-vf", `scale=${W}:${H},crop=${w}:${h}:${x}:${y},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 }).stdout;
  if (!out?.length) return null;
  const v = [...out].sort((a, b) => a - b), lo = v[Math.floor(v.length * 0.04)], hi = v[Math.floor(v.length * 0.96)];
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return (lin(hi) + 0.05) / (lin(lo) + 0.05);
}

export function legibilityGate(dir, res) {
  const fails = [], warns = [];
  const aspects = res.aspects || [null];
  for (const a of aspects) {
    const rep = readJSON(join(dir, "renders", a && res.aspects ? `preview-report-${slug(a)}.json` : "preview-report.json"));
    const video = join(dir, "renders", a && res.aspects ? `preview-${slug(a)}.mp4` : "preview.mp4");
    if (!rep || !existsSync(video)) { fails.push({ what: `no preview render for ${a || "the film"}`, fix: "run lf preview" }); continue; }
    const safe = rep.safe || ASPECTS[a || "16:9"].safe, W = rep.w, H = rep.h, label = a || "16:9";
    const seen = new Set(), best = new Map(), groups = new Map();
    const edges = (rep.shots || res.shots).flatMap((s) => [s.t0, s.t1]);
    const inTransition = (t) => edges.some((e) => Math.abs(t - e) < 0.6);
    // one block = one element in one shot (its text may change, e.g. a scramble); judge where it rests, not mid-entrance
    for (const r of rep.text || []) { if (inTransition(r.t)) continue; const key = `${r.shot}|${r.k ?? r.text}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(r); }
    const clipped = (r) => r.x < -1 || r.y < -1 || r.x + r.w > W + 1 || r.y + r.h > H + 1;
    const unsafe = (r) => r.y < safe.top - 2 || r.y + r.h > H - safe.bottom + 2 || r.x < safe.left - 2 || r.x + r.w > W - safe.right + 2;
    for (const [key, rs] of groups) {
      const rest = rs[rs.length - 1]; // the latest sample: settled after its entrance
      if (clipped(rest)) { fails.push({ what: `[${label}] "${rest.text}" is clipped by the frame at ${rest.t}s`, fix: "fit text to ctx.viewport (taste gate 4)" }); seen.add(key); continue; }
      if (unsafe(rest)) { fails.push({ what: `[${label}] "${rest.text}" enters the platform's UI zone at ${rest.t}s`, fix: "keep text inside state.viewport.safeZone" }); seen.add(key); continue; }
      for (const r of rs) if (r.size >= 13) { const c = rectContrast(video, r.t, r, W, H); if (c != null) { const b = best.get(key); if (!b || c > b.c) best.set(key, { c, r, need: r.size >= 24 ? 3 : 4.5 }); } }
    }
    // a text block passes if it is legible at its best sampled moment (entrances and exits are allowed to be faint)
    for (const [key, { c, r, need }] of best) if (!seen.has(key) && c < need) fails.push({ what: `[${label}] "${r.text}" contrast ${c.toFixed(2)}:1 < ${need}:1 (WCAG AA), best moment ${r.t}s`, fix: "darken/lighten the text or its ground" });
  }
  return { fails, warns };
}

// shot-module lint: determinism + art-direction hygiene
export function lintShots(dir, res) {
  const fails = [], warns = [];
  const director = readJSON(join(dir, res.director || "director.json"), {});
  const tokens = new Set(JSON.stringify(director.color || {}).match(/#[0-9a-fA-F]{3,8}/g)?.map((x) => x.toLowerCase()) || []);
  const sd = join(dir, "shots"); if (!existsSync(sd)) return { fails, warns };
  for (const f of readdirSync(sd).filter((x) => /\.m?js$/.test(x))) {
    const src = readFileSync(join(sd, f), "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    if (/Math\.random\s*\(/.test(src)) fails.push({ what: `shots/${f}: Math.random()`, fix: "use ctx.rng() (seeded per shot): renders must be reproducible" });
    if (/\b(Date\.now|performance\.now|setTimeout|setInterval|requestAnimationFrame)\s*\(/.test(src)) fails.push({ what: `shots/${f}: wall-clock API`, fix: "drive everything from render(state): state.t / state.shotTime" });
    if (/fetch\(\s*["'`]https?:/.test(src)) fails.push({ what: `shots/${f}: network fetch`, fix: "put assets in the film folder; renders are offline" });
    if (/will-change|force3D\s*:\s*true/.test(src)) warns.push({ what: `shots/${f}: will-change / force3D`, fix: "promoted layers re-rasterise on wall-clock heuristics; avoid for determinism" });
    const hexes = (src.match(/#[0-9a-fA-F]{6}\b/g) || []).map((x) => x.toLowerCase()).filter((x) => !tokens.has(x));
    if (hexes.length) fails.push({ what: `shots/${f}: colours outside director.json (${[...new Set(hexes)].slice(0, 4).join(", ")})`, fix: "use var(--accent) etc. or director.color tokens" });
  }
  return { fails, warns };
}

// finish fidelity: the optical finish may darken, soften and add grain, but must not shift hue.
// (A screen blend on YUV planes once turned a black stage magenta; every other gate passed.)
const meanRGB = (video, t) => { const o = spawnSync("ffmpeg", ["-v", "error", "-ss", String(t), "-i", video, "-frames:v", "1", "-vf", "scale=32:18:flags=area,format=rgb24", "-f", "rawvideo", "-"], { maxBuffer: 1 << 20 }).stdout; if (!o?.length) return null; const m = [0, 0, 0]; for (let i = 0; i < o.length; i++) m[i % 3] += o[i]; return m.map((v) => v / (o.length / 3)); };
export function finishGate(dir, res) {
  const fails = [], warns = [];
  const mr = readJSON(join(dir, "renders", "master-report.json"));
  if (!mr?.outputs) return { fails, warns: [{ what: "no master yet", fix: "lf make" }] };
  const director = readJSON(join(dir, res.director || "director.json"), {});
  const warmth = Math.abs(director.optics?.grade?.warmth || 0), lut = !!director.optics?.lut, tol = 8 + 40 * warmth;
  for (const o of mr.outputs) {
    const pic = join(dir, "renders", res.aspects ? `picture-2x-${slug(o.aspect)}.mp4` : "picture-2x.mp4");
    if (!existsSync(pic) || !existsSync(o.out1x)) continue;
    const ts = [0.15, 0.35, 0.55, 0.75, 0.92].map((f) => +(res.meta.total * f).toFixed(2));
    let worst = 0, at = 0;
    for (const t of ts) { const a = meanRGB(pic, t), b = meanRGB(o.out1x, t); if (!a || !b) continue;
      const d = Math.max(Math.abs((b[0] - b[1]) - (a[0] - a[1])), Math.abs((b[2] - b[1]) - (a[2] - a[1]))); if (d > worst) { worst = d; at = t; } }
    if (worst > tol) (lut ? warns : fails).push({ what: `[${o.aspect}] the finished master's colour drifts from the picture (hue shift ${worst.toFixed(1)} levels at ${at}s)`, fix: "check director.optics (halation, grade, LUT); the finish must not tint the film" });
  }
  return { fails, warns };
}

// taste 5 · show, don't tell: when the product HAS something real to film, enough of the runtime must show it.
// film.json declares it from the dossier: "filmable": { "ui": true, "terminal": true, "artifacts": false }.
// Real shots: clip / renderer footage of captures, @builtin page-pins · before-after · terminal · video-shot, or "real": true
// on a custom shot (it must list captured assets). Nothing filmable → nothing required (say so in the script).
export const REAL_BUILTINS = ["@builtin/page-pins.mjs", "@builtin/before-after.mjs", "@builtin/terminal.mjs", "@builtin/video-shot.mjs"];
export function realGate(dir, res) {
  const fails = [], warns = [];
  const film = readJSON(join(dir, "film.json"), {}), F = film.filmable;
  const byId = Object.fromEntries((film.shots || []).map((s) => [s.id, s]));
  const isReal = (s) => (s.clip && !String(s.clip).includes("blender-")) || REAL_BUILTINS.includes(s.module) && s.renderer !== "blender" || byId[s.id]?.real === true;
  const total = res.meta.total, realT = res.shots.filter(isReal).reduce((a, s) => a + (s.t1 - s.t0), 0), share = realT / Math.max(1e-6, total);
  if (!F) { warns.push({ what: `film.json doesn't say what's filmable (${(share * 100).toFixed(0)}% of the film shows the real product)`, fix: 'add "filmable": { "ui", "terminal", "artifacts" } from the dossier so the gate can hold the film to it' }); return { fails, warns, share }; }
  const light = ["deep-explainer", "build-in-public"].includes(film.playbook) ? 0.6 : 1;
  const need = (F.ui ? 0.4 : F.terminal || F.artifacts ? 0.3 : 0) * light;
  if (need && share < need) fails.push({ what: `only ${(share * 100).toFixed(0)}% of the film shows the real product; this product is filmable (${Object.keys(F).filter((k) => F[k]).join(", ")}), so at least ${(need * 100).toFixed(0)}%`, fix: "show it: @builtin/page-pins (real findings on the real page), before-after, terminal (lf term), or a captured clip; cut title cards (taste gate 5)" });
  if (!need) warns.push({ what: "nothing filmable declared: the film is type and diagrams only", fix: "say so plainly in the script and the hand-over" });
  // provenance of what real shots point at
  for (const s of res.shots) {
    const p = s.params || {};
    if (s.module === "@builtin/page-pins.mjs") { const mf = join(dir, p.marks || String(p.source).replace(/\.[a-z0-9]+$/i, ".marks.json")); const M = readJSON(mf);
      if (!M) fails.push({ what: `${s.id}: page-pins has no marks file (${mf})`, fix: "capture the page with marks: lf capture" });
      else for (const m of M.marks || []) { const f = String(m.source || "").split("#")[0]; if (!f || !existsSync(join(dir, f))) fails.push({ what: `${s.id}: pin "${m.id}" has no source on disk`, fix: "every pin label must come from a recorded file" }); } }
    if (s.module === "@builtin/terminal.mjs") { const R = readJSON(join(dir, p.rec || "")); if (!R?.chunks) fails.push({ what: `${s.id}: terminal has no recording (${p.rec})`, fix: "record it for real: lf term <dir> spec.json" }); }
    if (s.module === "@builtin/before-after.mjs") for (const k of ["before", "after"]) if (!p[k]?.src || !existsSync(join(dir, p[k].src))) fails.push({ what: `${s.id}: before-after ${k} source missing`, fix: "both states must be real captures" });
  }
  return { fails, warns, share };
}
