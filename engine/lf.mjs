#!/usr/bin/env node
// lf — launch-film engine CLI. Every command takes the film folder (default: launch/<id> in the current repo).
//   lf doctor                     check tools (Chrome, ffmpeg, node deps, python venv)
//   lf init <dir> [--format x]    write a starter film.json + brief.json
//   lf script <dir>               resolve + write script.md (estimated timing until `lf voice`)
//   lf voice <dir>                generate/verify voice lines, re-resolve with real timing
//   lf preview <dir>              1× preview.mp4 + one still per beat + storyboard.png/html
//   lf final <dir>                2× picture-2x.mp4 (frame-exact)
//   lf score <dir>                original music + voice mix
//   lf master <dir>               loudness master + mux → renders/<id>-<format>.mp4 and -2x.mp4
//   lf term <dir> spec.json       run a real command, record its output with timing (for @builtin/terminal.mjs)
//   lf check <dir> [spec|voice|timing|preview|final|audio|taste|all]   exits 1 on any FAIL (v2 films add 4 taste gates)
//   lf make <dir>                 voice → final → score → master → check all
//   lf stills <dir> <t,t,...>     preview render with stills at those times (renders/stills/t<time>.jpg)
//   lf board <dir>                render <dir>/directions/*/film.json as a side-by-side direction board (real frames)
//   lf intake <dir> <url|video|image…>  reference frames + contact sheet for taste study
//   lf history [add <dir>]        cross-film memory (anti-repeat)
//   lf capture <dir> <spec.json>  record a real scripted UI session (Playwright, 2×) → assets/<name>.mp4 + cursor log
//   lf vhs <dir> <spec.json>      record a real terminal session (Charm VHS) → assets/<name>.mp4
//   lf code <dir>                 build code morphs from code/*.steps.json (Shiki + magic-move)
//   lf self-test                  prove the checks fail on a broken film and pass a clean one
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve as rp, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { resolveFilm } from "./resolve.mjs";

const ENGINE = dirname(fileURLToPath(import.meta.url));
const [cmd, dirArg, ...rest] = process.argv.slice(2);
const dir = rp(dirArg || ".");
const readJSON = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : d);
const film = () => { const f = readJSON(join(dir, "film.json")); if (!f) throw new Error(`no film.json in ${dir}`); f.__dir = dir; return f; };
const doResolve = () => { const f = film(); const res = resolveFilm(f, readJSON(join(dir, "voice", "voice.json")), dir, readJSON(join(dir, "audio", "beats.json"))); writeFileSync(join(dir, "film.resolved.json"), JSON.stringify(res, null, 1)); return res; };
// v2: plan the beat grid from the cuts (procedural score) unless an external music grid was measured
const planBeats = async (res) => {
  const B = await import("./beats.mjs"); const cur = readJSON(join(dir, "audio", "beats.json"));
  if (cur && String(cur.source).startsWith("measured") && cur.external) return cur;
  return B.writeGrid(dir, B.planGrid(res, readJSON(join(dir, res.director || "director.json"), {})));
};
const py = () => (existsSync(join(ENGINE, ".venv/bin/python")) ? join(ENGINE, ".venv/bin/python") : "python3");

async function main() {
  switch (cmd) {
    case "doctor": { const { doctor } = await import("./doctor.mjs"); process.exitCode = doctor(); break; }
    case "intake": {
      const { intake } = await import("./intake.mjs"); const r = await intake(dir, rest);
      console.log(`intake: ${r.made.length} reference frames → ${join(r.out, "sheet.jpg")} (open it and study pacing, type, composition)`); break;
    }
    case "history": {
      const H = await import("./history.mjs");
      if (dirArg === "add") { const e = H.addFilm(rest[0]); console.log(`history: recorded ${e.id} (${e.visual_medium}) → ${e.contact_sheet}`); }
      else for (const f of H.load().films.slice(-6)) console.log(`  ${f.date}  ${f.id.padEnd(20)} ${String(f.visual_medium).padEnd(18)} ${String(f.font_pair).padEnd(38)} ${f.palette_family}  “${f.opening_hook}”`);
      break;
    }
    case "init": {
      mkdirSync(dir, { recursive: true });
      const format = rest[rest.indexOf("--format") + 1] && rest.includes("--format") ? rest[rest.indexOf("--format") + 1] : "x";
      if (!existsSync(join(dir, "film.json"))) {
        const t = JSON.parse(readFileSync(join(ENGINE, "..", "templates", "film.json"), "utf8")); t.format = format;
        writeFileSync(join(dir, "film.json"), JSON.stringify(t, null, 2));
      }
      if (!existsSync(join(dir, "brief.json"))) writeFileSync(join(dir, "brief.json"), JSON.stringify({ platform: format, excluded: [], claims: [] }, null, 2));
      if (!existsSync(join(dir, ".gitignore"))) writeFileSync(join(dir, ".gitignore"), "renders/\naudio/\nvoice/raw/\nvoice/trim/\nvoice/jobs.json\nfilm.resolved.json\n");
      console.log(`init: ${dir}/film.json (${format}) — keep film.json, brief.*, script.md, voice/own/ in git; renders are ignored`);
      break;
    }
    case "resolve": { const r = doResolve(); console.log(`resolved: ${r.meta.total}s${r.meta.estimated ? " (estimated)" : ""}`); break; }
    case "script": {
      const { writeScript } = await import("./storyboard.mjs");
      const r = doResolve(); writeScript(dir, r);
      console.log(`script: ${join(dir, "script.md")} — ${r.meta.total}s${r.meta.estimated ? " (voice timing estimated)" : ""}`);
      break;
    }
    case "voice": {
      const { makeVoice } = await import("./voice.mjs");
      await makeVoice(dir); const r = doResolve();
      const { writeScript } = await import("./storyboard.mjs"); writeScript(dir, r);
      console.log(`voice: ${r.voice.length} lines; film is now ${r.meta.total}s`);
      break;
    }
    case "preview": case "stills": {
      const { record } = await import("./record.mjs"); const { keyTimes, writeStoryboard, writeScript } = await import("./storyboard.mjs");
      const r = doResolve(); writeScript(dir, r);
      const stills = cmd === "stills" ? rest[0].split(",").map((t) => ({ t: Number(t), label: `t${Number(t).toFixed(2)}` })) : keyTimes(r);
      if (r.version === 2) { const { buildCode } = await import("./code.mjs"); await buildCode(dir); await planBeats(r); (await import("./blender.mjs")).renderBlenderShots(dir, r); }
      const reps = r.version === 2 ? await (await import("./record2.mjs")).record2(dir, { mode: "preview", stills }) : [await record(dir, { mode: "preview", stills })];
      if (cmd === "preview") { const png = await writeStoryboard(dir, r); console.log(`storyboard: ${png}`); }
      for (const rep of reps) console.log(`preview${rep.aspect ? ` [${rep.aspect}]` : ""}: ${rep.out} (${rep.frames} frames, ${rep.seconds}s); errors ${rep.errors.length}, missing targets ${rep.missing.length}`);
      break;
    }
    case "final": {
      const { record } = await import("./record.mjs"); doResolve();
      const r2 = JSON.parse(readFileSync(join(dir, "film.resolved.json"), "utf8"));
      if (r2.version === 2) { const { buildCode } = await import("./code.mjs"); await buildCode(dir); (await import("./blender.mjs")).renderBlenderShots(dir, r2, { final: true }); }
      const reps = r2.version === 2 ? await (await import("./record2.mjs")).record2(dir, { mode: "final" }) : [await record(dir, { mode: "final" })];
      for (const rep of reps) console.log(`final picture${rep.aspect ? ` [${rep.aspect}]` : ""}: ${rep.out} (${rep.frames} frames, ${rep.seconds}s, shutter ×${rep.shutter || 1}); errors ${rep.errors.length}, missing ${rep.missing.length}`);
      break;
    }
    case "score": { doResolve(); const r = spawnSync(py(), [join(ENGINE, "py", "score.py"), dir], { stdio: "inherit" }); process.exitCode = r.status; break; }
    case "master": {
      const rv = JSON.parse(readFileSync(join(dir, "film.resolved.json"), "utf8"));
      if (rv.version === 2) { const { master2 } = await import("./master2.mjs"); const m = master2(dir); for (const o of m.outputs) console.log(`master [${o.aspect}]: ${o.out1x}`); console.log(m.loudness ? `audio: ${m.loudness.I} LUFS, peak ${m.loudness.peak} dBFS` : "audio: silent"); break; }
      const { master } = await import("./master.mjs"); const m = master(dir); console.log(`master: ${m.out1x}${m.loudness ? `  (${m.loudness.I} LUFS, peak ${m.loudness.peak} dBFS)` : " (silent)"}`); break; }
    case "check": {
      const C = await import("./check.mjs"); const stage = rest[0] || "all"; const f = film(); const brief = readJSON(join(dir, "brief.json"), {});
      let n = 0; const res = doResolve();
      if (["spec", "all"].includes(stage)) n += C.print("spec", C.checkSpec(f, brief, readJSON(join(dir, "voice", "voice.json"))));
      if (["voice", "all"].includes(stage)) n += C.print("voice", C.checkVoice(dir, f));
      if (["timing", "all"].includes(stage)) n += C.print("timing", C.checkTiming(res));
      const asp = res.version === 2 && res.aspects ? res.aspects.map((a) => a.replace(":", "x")) : [null];
      const rf = (mode, a) => join(dir, "renders", a ? `${mode}-report-${a}.json` : `${mode}-report.json`);
      if (["preview"].includes(stage)) for (const a of asp) n += C.print(`preview render${a ? ` [${a}]` : ""}`, C.checkRender(dir, "preview", rf("preview", a)));
      if (["final", "all"].includes(stage)) { for (const a of asp) n += C.print(`final render${a ? ` [${a}]` : ""}`, C.checkRender(dir, "final", rf("final", a))); n += C.print("deliverable", C.checkFinal(dir, res)); }
      if (res.version === 2 && ["taste", "all"].includes(stage)) {
        const T = await import("./taste.mjs");
        const mr = readJSON(join(dir, "renders", "master-report.json"));
        const video = mr?.out1x && existsSync(mr.out1x) ? mr.out1x : [join(dir, "renders", asp[0] ? `preview-${asp[0]}.mp4` : "preview.mp4")].find(existsSync);
        const series = !!(f.series || process.env.LF_SERIES);
        n += C.print("taste · shot lint", T.lintShots(dir, res));
        if (video) n += C.print("taste 1 · pacing", T.pacingGate(video, res)); else n += C.print("taste 1 · pacing", { fails: [{ what: "no render to analyse", fix: "lf preview" }], warns: [] });
        n += C.print("taste 2 · originality", T.originalityGate(dir, res, video, { series }));
        n += C.print("taste 3 · a/v sync", T.syncGate(dir, res));
        n += C.print("taste 4 · safe zone & legibility", T.legibilityGate(dir, res));
        n += C.print("taste 5 · show, don't tell", T.realGate(dir, res));
        if (stage === "all") n += C.print("finish · colour fidelity", T.finishGate(dir, res));
      }
      if (["audio", "all"].includes(stage)) n += C.print("audio", C.checkAudio(dir));
      console.log(n ? `check: ${n} failure(s)` : "check: all passed");
      process.exitCode = n ? 1 : 0;
      break;
    }
    case "make": {
      const self = process.argv[1];
      const isV2 = (readJSON(join(dir, "film.json")) || {}).version === 2 || (readJSON(join(dir, "film.json"))?.shots || []).some((x) => x.module || x.clip);
      for (const step of isV2 ? ["voice", "beats", "score", "energy", "final", "master"] : ["voice", "final", "score", "master"]) {
        console.log(`\n== lf ${step}`);
        const r = spawnSync(process.execPath, [self, step, dir], { stdio: "inherit" });
        if (r.status) { process.exitCode = r.status; return; }
      }
      console.log("\n== lf check all"); const r = spawnSync(process.execPath, [self, "check", dir, "all"], { stdio: "inherit" }); process.exitCode = r.status;
      if (isV2 && r.status === 0 && !process.env.LF_NO_HISTORY) { const H = await import("./history.mjs"); const e = H.addFilm(dir); console.log(`history: recorded ${e.id} (${e.visual_medium}) → ${e.contact_sheet}`); }
      break;
    }
    case "energy": { // after the score renders: measured RMS replaces the planned envelope, planned beats stay (the music follows them)
      const B = await import("./beats.mjs"); const g = readJSON(join(dir, "audio", "beats.json")); const music = join(dir, "audio", "music.wav");
      if (g && existsSync(music)) { const m = B.measureGrid(music, g.fps); g.energy = m.energy; g.measuredBpm = m.bpm; B.writeGrid(dir, g); console.log(`energy: measured from the score (${g.energy.length} frames; librosa hears ${m.bpm} bpm vs planned ${g.bpm})`); }
      break;
    }
    case "board": { const { makeBoard } = await import("./board.mjs"); const png = await makeBoard(dir); console.log(`board: ${png} (opened in your browser)`); break; }
    case "code": { const { buildCode } = await import("./code.mjs"); const d = await buildCode(dir); console.log(`code: ${d.length} morph file(s)\n${d.join("\n")}`); break; }
    case "capture": { const { captureUI } = await import("../lib/capture/index.mjs"); const r = await captureUI(dir, JSON.parse(readFileSync(rp(rest[0]), "utf8"))); console.log(r.png ? `capture: ${r.png} (still, ${r.marks} marks)` : `capture: ${r.mp4} (${r.frames} frames, ${r.seconds?.toFixed(1)}s, ${r.events} cursor events)`); break; }
    case "term": { const { captureTerm } = await import("../lib/capture/index.mjs"); const r = await captureTerm(dir, JSON.parse(readFileSync(rp(rest[0]), "utf8"))); console.log(`term: ${r.file} (exit ${r.exitCode}, ${r.chunks} chunks, ${r.seconds}s real time)`); break; }
    case "vhs": { const { captureVHS } = await import("../lib/capture/index.mjs"); const r = captureVHS(dir, JSON.parse(readFileSync(rp(rest[0]), "utf8"))); console.log(`vhs: ${r.mp4}`); break; }
    case "beats": {
      const B = await import("./beats.mjs"); const r = doResolve();
      const ext = rest[0] ? rp(rest[0]) : null;
      const g = ext ? B.writeGrid(dir, { ...B.measureGrid(ext, r.meta.fps), external: true }) : await planBeats(r);
      console.log(`beats: ${g.source} · ${g.bpm} bpm · ${g.beats.length} beats · ${g.downbeats.length} downbeats${g.residual ? ` · cut residuals ≤ ${Math.max(...g.residual, 0)}s` : ""}`);
      break;
    }
    case "self-test": { const { selfTest } = await import("./check.mjs"); const a = selfTest(); const r = spawnSync(process.execPath, [join(ENGINE, "taste-selftest.mjs")], { stdio: "inherit" }); process.exitCode = a || r.status; break; }
    default:
      console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 23).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  }
}
main().catch((e) => { console.error(`lf ${cmd}: ${e.message}`); process.exitCode = 1; });
