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
//   lf check <dir> [spec|voice|timing|preview|final|audio|all]   exits 1 on any FAIL
//   lf make <dir>                 voice → final → score → master → check all
//   lf stills <dir> <t,t,...>     preview render with stills at those times (renders/stills/t<time>.jpg)
//   lf board <dir>                render <dir>/directions/*/film.json as a side-by-side direction board (real frames)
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
const doResolve = () => { const f = film(); const res = resolveFilm(f, readJSON(join(dir, "voice", "voice.json"))); writeFileSync(join(dir, "film.resolved.json"), JSON.stringify(res, null, 1)); return res; };
const py = () => (existsSync(join(ENGINE, ".venv/bin/python")) ? join(ENGINE, ".venv/bin/python") : "python3");

async function main() {
  switch (cmd) {
    case "doctor": {
      const has = (b, a = ["-version"]) => spawnSync(b, a, { encoding: "utf8" }).status === 0;
      const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
      const pyOk = spawnSync(py(), ["-c", "import numpy, scipy; print('ok')"], { encoding: "utf8" }).stdout.includes("ok");
      const wh = spawnSync(py(), ["-c", "import faster_whisper; print('ok')"], { encoding: "utf8" }).stdout.includes("ok");
      const rows = [["Chrome", !!chrome, chrome || "set CHROME_PATH"], ["ffmpeg", has("ffmpeg"), "brew install ffmpeg"], ["node deps", existsSync(join(ENGINE, "node_modules/puppeteer-core")), `cd ${ENGINE} && npm install`],
        ["python numpy/scipy", pyOk, "bash scripts/setup.sh"], ["faster-whisper (voice check)", wh, "bash scripts/setup.sh"], ["Times New Roman (editorial captions)", existsSync("/System/Library/Fonts/Supplemental/Times New Roman.ttf") || existsSync("/Library/Fonts/Times New Roman.ttf"), "falls back to Tinos/Liberation Serif"]];
      for (const [n, ok, fix] of rows) console.log(`  ${ok ? "ok  " : "MISS"}  ${n}${ok ? "" : `  → ${fix}`}`);
      process.exitCode = rows.slice(0, 4).every((r) => r[1]) ? 0 : 1;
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
      const rep = await record(dir, { mode: "preview", stills });
      if (cmd === "preview") { const png = await writeStoryboard(dir, r); console.log(`storyboard: ${png}`); }
      console.log(`preview: ${rep.out} (${rep.frames} frames, ${rep.seconds}s); errors ${rep.errors.length}, missing targets ${rep.missing.length}`);
      break;
    }
    case "final": {
      const { record } = await import("./record.mjs"); doResolve();
      const rep = await record(dir, { mode: "final" });
      console.log(`final picture: ${rep.out} (${rep.frames} frames, ${rep.seconds}s); errors ${rep.errors.length}, missing ${rep.missing.length}`);
      break;
    }
    case "score": { doResolve(); const r = spawnSync(py(), [join(ENGINE, "py", "score.py"), dir], { stdio: "inherit" }); process.exitCode = r.status; break; }
    case "master": { const { master } = await import("./master.mjs"); const m = master(dir); console.log(`master: ${m.out1x}${m.loudness ? `  (${m.loudness.I} LUFS, peak ${m.loudness.peak} dBFS)` : " (silent)"}`); break; }
    case "check": {
      const C = await import("./check.mjs"); const stage = rest[0] || "all"; const f = film(); const brief = readJSON(join(dir, "brief.json"), {});
      let n = 0; const res = doResolve();
      if (["spec", "all"].includes(stage)) n += C.print("spec", C.checkSpec(f, brief, readJSON(join(dir, "voice", "voice.json"))));
      if (["voice", "all"].includes(stage)) n += C.print("voice", C.checkVoice(dir, f));
      if (["timing", "all"].includes(stage)) n += C.print("timing", C.checkTiming(res));
      if (["preview"].includes(stage)) n += C.print("preview render", C.checkRender(dir, "preview"));
      if (["final", "all"].includes(stage)) { n += C.print("final render", C.checkRender(dir, "final")); n += C.print("deliverable", C.checkFinal(dir, res)); }
      if (["audio", "all"].includes(stage)) n += C.print("audio", C.checkAudio(dir));
      console.log(n ? `check: ${n} failure(s)` : "check: all passed");
      process.exitCode = n ? 1 : 0;
      break;
    }
    case "make": {
      const self = process.argv[1];
      for (const step of ["voice", "final", "score", "master"]) {
        console.log(`\n== lf ${step}`);
        const r = spawnSync(process.execPath, [self, step, dir], { stdio: "inherit" });
        if (r.status) { process.exitCode = r.status; return; }
      }
      console.log("\n== lf check all"); const r = spawnSync(process.execPath, [self, "check", dir, "all"], { stdio: "inherit" }); process.exitCode = r.status;
      break;
    }
    case "board": { const { makeBoard } = await import("./board.mjs"); const png = await makeBoard(dir); console.log(`board: ${png} (opened in your browser)`); break; }
    case "self-test": { const { selfTest } = await import("./check.mjs"); process.exitCode = selfTest(); break; }
    default:
      console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 17).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  }
}
main().catch((e) => { console.error(`lf ${cmd}: ${e.message}`); process.exitCode = 1; });
