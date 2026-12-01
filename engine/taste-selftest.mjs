// Proves each v2 taste gate FAILS on a deliberately broken input and PASSES a clean one (synthetic, ~10 s, no browser).
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
const T0 = mkdtempSync(join(tmpdir(), "lf-taste-"));
process.env.LF_HISTORY = join(T0, "history.json");
writeFileSync(process.env.LF_HISTORY, JSON.stringify({ films: [{ id: "past", visual_medium: "riso-print", font_pair: "Fraunces + Instrument Sans", palette_family: "riso-warm", opening_hook: "Generated websites all share one look.", hashes: [] }] }));
const T = await import("./taste.mjs");
const ff = (args) => spawnSync("ffmpeg", ["-y", "-v", "error", ...args]);
const results = [];
const expect = (name, r, shouldFail) => { const failed = r.fails.length > 0; results.push({ name, ok: failed === shouldFail, got: failed ? r.fails[0].what : "pass" }); };

// fixtures: a 5 s static video (dead), a moving one (alive), and a low-contrast text frame
const dead = join(T0, "dead.mp4"), alive = join(T0, "alive.mp4");
ff(["-f", "lavfi", "-i", "color=c=0x101010:s=320x180:d=5:r=30", "-pix_fmt", "yuv420p", dead]);
ff(["-f", "lavfi", "-i", "testsrc2=s=320x180:d=5:r=30", "-pix_fmt", "yuv420p", alive]);
const shots = [{ id: "a", t0: 0, t1: 2.5 }, { id: "b", t0: 2.5, t1: 5 }];
expect("pacing: 5 s static frame", T.pacingGate(dead, { shots }), true);
const same = join(T0, "same.mp4"), cut = join(T0, "cut.mp4");
ff(["-f", "lavfi", "-i", "color=c=black:s=320x180:d=5:r=30", "-vf", "drawbox=x=40:y=50:w=150:h=60:color=white:t=fill,noise=alls=20:allf=t", "-pix_fmt", "yuv420p", same]);
ff(["-f", "lavfi", "-i", "color=c=black:s=320x180:d=5:r=30", "-vf", "drawbox=x=40:y=50:w=150:h=60:color=white:t=fill:enable='lt(t,2.5)',drawbox=x=200:y=100:w=90:h=60:color=white:t=fill:enable='gte(t,2.5)',noise=alls=20:allf=t", "-pix_fmt", "yuv420p", cut]);
expect("pacing: consecutive shots, same composition", T.pacingGate(same, { shots }), true);
expect("pacing: consecutive shots, new composition", T.pacingGate(cut, { shots }), false);
expect("pacing: moving footage", T.pacingGate(alive, { shots: [{ id: "a", t0: 0, t1: 5 }] }), false);

// originality: a copycat director vs a fresh one
const mk = (name, director, extra = {}) => { const d = join(T0, name); mkdirSync(join(d, "renders"), { recursive: true }); mkdirSync(join(d, "audio"), { recursive: true }); mkdirSync(join(d, "voice"), { recursive: true }); writeFileSync(join(d, "director.json"), JSON.stringify(director)); for (const [k, v] of Object.entries(extra)) writeFileSync(join(d, k), typeof v === "string" ? v : JSON.stringify(v)); return d; };
const copy = mk("copy", { medium: "riso-print", type: { display: { family: "Fraunces" }, text: { family: "Instrument Sans" } }, color: { family: "riso-warm" } });
const fresh = mk("fresh", { medium: "glass-studio", type: { display: { family: "Geist" }, text: { family: "Geist" } }, color: { family: "signal-black" } });
const res = (o = {}) => ({ id: "x", director: "director.json", shots, beats: [], voice: [], cues: {}, ...o });
expect("originality: repeats medium/fonts/palette", T.originalityGate(copy, res(), null), true);
expect("originality: echoes the last hook", T.originalityGate(fresh, res({ voice: [{ id: "v", at: 0, text: "Generated websites all share one look." }] }), null), true);
expect("originality: a new direction", T.originalityGate(fresh, res({ voice: [{ id: "v", at: 0, text: "Nine critical failures on one page." }] }), null), false);
expect("originality: --series allows a repeat", T.originalityGate(copy, res(), null, { series: true }), false);

// sync: a cut 200 ms off the grid vs on it
const grid = { beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5] };
const off = mk("off", {}, { "audio/beats.json": grid }), on = mk("on", {}, { "audio/beats.json": grid });
expect("sync: cut 200 ms from any beat", T.syncGate(off, res({ shots: [{ id: "a", t0: 0, t1: 2.7 }, { id: "b", t0: 2.7, t1: 5 }] })), true);
expect("sync: cut on a beat", T.syncGate(on, res()), false);

// legibility: a dim-grey-on-black block, a block in the 9:16 UI zone, a clipped block, and a clean one
const frame = (name, fg) => { const v = join(name, "renders", "preview.mp4"); ff(["-f", "lavfi", "-i", "color=c=black:s=1920x1080:d=1:r=30", "-vf", `drawbox=x=200:y=400:w=600:h=120:color=${fg}:t=fill`, "-pix_fmt", "yuv420p", v]); };
const lg = (name, fg, rect) => { const d = mk(name, {}); frame(d, fg); writeFileSync(join(d, "renders", "preview-report.json"), JSON.stringify({ w: 1920, h: 1080, safe: { top: 0, right: 0, bottom: 0, left: 0 }, shots: [{ id: "a", t0: -5, t1: 10 }], text: [{ t: 0.5, shot: "a", k: 1, size: 48, text: "words", ...rect }] })); return d; };
const R = { x: 190, y: 390, w: 620, h: 140 };
expect("legibility: grey 0x202020 on black", T.legibilityGate(lg("dim", "0x202020", R), res({ shots: [{ id: "a", t0: -5, t1: 10 }] })), true);
expect("legibility: clipped by the frame", T.legibilityGate(lg("clip", "white", { ...R, x: 1700 }), res({ shots: [{ id: "a", t0: -5, t1: 10 }] })), true);
expect("legibility: white on black, inside", T.legibilityGate(lg("good", "white", R), res({ shots: [{ id: "a", t0: -5, t1: 10 }] })), false);
const ui = lg("ui", "white", { ...R, y: 1000, h: 60 }); writeFileSync(join(ui, "renders", "preview-report.json"), JSON.stringify({ w: 1920, h: 1080, safe: { top: 0, right: 0, bottom: 120, left: 0 }, shots: [{ id: "a", t0: -5, t1: 10 }], text: [{ t: 0.5, shot: "a", k: 1, size: 48, text: "words", ...R, y: 1000, h: 60 }] }));
expect("legibility: inside the platform UI zone", T.legibilityGate(ui, res({ shots: [{ id: "a", t0: -5, t1: 10 }] })), true);

// finish fidelity: the old YUV-plane halation (magenta) vs the RGB one
{ const d = mk("fin", { optics: { halation: 0.25 } }); const pic = join(d, "renders", "picture-2x.mp4"); ff(["-f", "lavfi", "-i", "color=c=0x13171c:s=320x180:d=2:r=30", "-pix_fmt", "yuv420p", pic]);
  const bad = join(d, "renders", "bad.mp4"), good = join(d, "renders", "good.mp4");
  ff(["-i", pic, "-filter_complex", "[0:v]split[a][b];[b]curves=all='0/0 0.72/0 1/1',gblur=sigma=28[g];[a][g]blend=all_mode=screen:all_opacity=0.25,format=yuv420p", bad]);
  const { opticsFilter } = await import("./finish.mjs"); ff(["-i", pic, "-filter_complex", opticsFilter({ halation: 0.25 }), "-map", "[v]", good]);
  const fr = (out) => { writeFileSync(join(d, "renders", "master-report.json"), JSON.stringify({ outputs: [{ aspect: "16:9", out1x: out }] })); return T.finishGate(d, res({ meta: { total: 2 } })); };
  expect("finish: halation blended on YUV planes (magenta)", fr(bad), true);
  expect("finish: halation blended in RGB", fr(good), false); }

// taste 5 · show, don't tell
{ const filmDir = (name, film) => { const d = mk(name, {}); writeFileSync(join(d, "film.json"), JSON.stringify(film)); return d; };
  const sh = [{ id: "t", t0: 0, t1: 8, module: "shots/title.mjs" }, { id: "p", t0: 8, t1: 10, module: "@builtin/page-pins.mjs", params: { source: "assets/p.png" } }];
  const shReal = [{ id: "t", t0: 0, t1: 4, module: "shots/title.mjs" }, { id: "c", t0: 4, t1: 10, clip: "assets/ui.mp4", module: "@builtin/video-shot.mjs" }];
  const ui = filmDir("rg-ui", { filmable: { ui: true }, shots: [] });
  mkdirSync(join(ui, "assets"), { recursive: true }); writeFileSync(join(ui, "assets", "p.marks.json"), JSON.stringify({ marks: [{ id: "a", label: "x", source: "data/audit.json" }] }));
  expect("show-don't-tell: a UI product, 20% real", T.realGate(ui, res({ shots: sh, meta: { total: 10 } })), true);
  expect("show-don't-tell: pin label without a recorded source", T.realGate(ui, res({ shots: [{ id: "p", t0: 0, t1: 10, module: "@builtin/page-pins.mjs", params: { source: "assets/p.png" } }], meta: { total: 10 } })), true);
  expect("show-don't-tell: a UI product, 60% real", T.realGate(ui, res({ shots: shReal, meta: { total: 10 } })), false);
  expect("show-don't-tell: nothing filmable, all type", T.realGate(filmDir("rg-none", { filmable: {}, shots: [] }), res({ shots: [{ id: "t", t0: 0, t1: 10, module: "shots/title.mjs" }], meta: { total: 10 } })), false); }

// shot lint
const lint = (src) => { const d = mk("lint" + Math.random().toString(36).slice(2, 6), { color: { accent: "#ff7a45" } }); mkdirSync(join(d, "shots")); writeFileSync(join(d, "shots", "a.mjs"), src); return T.lintShots(d, res()); };
expect("lint: Math.random", lint("export function render(){ return Math.random(); }"), true);
expect("lint: setTimeout", lint("export function render(){ setTimeout(()=>{}, 9); }"), true);
expect("lint: colour outside director", lint("const c = '#00ff88';"), true);
expect("lint: clean module", lint("const c = 'var(--accent)'; export function render(s){ return s.t * 2; } // #00ff88 in a comment is fine"), false);

rmSync(T0, { recursive: true, force: true });
const bad = results.filter((r) => !r.ok);
for (const r of results) console.log(`  ${r.ok ? "ok  " : "BAD "} ${r.name}${r.ok ? "" : `  (got: ${r.got})`}`);
console.log(bad.length ? `taste self-test: ${bad.length} gate(s) did not behave` : `taste self-test: ok (${results.length} cases: each gate fails its broken input and passes a clean one)`);
process.exitCode = bad.length ? 1 : 0;
