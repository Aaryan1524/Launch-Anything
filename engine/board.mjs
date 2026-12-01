// Direction board: render 2–3 creative directions as REAL frames before the script is written, so the user picks a
// look and a motif by eye, not by adjective. Each direction is a short film at <dir>/directions/<name>/film.json
// (1–3 beats, voice off) with "direction": { "name": "...", "pitch": "one line", "motif": "..." }.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import puppeteer from "puppeteer-core";
import { resolveFilm } from "./resolve.mjs";
import { record } from "./record.mjs";

export async function makeBoard(dir) {
  const root = join(dir, "directions");
  if (!existsSync(root)) throw new Error(`no ${root} — write 2–3 direction sketches first (see SKILL.md step 5)`);
  const dirs = readdirSync(root).filter((d) => existsSync(join(root, d, "film.json"))).sort();
  if (dirs.length < 2) throw new Error(`lf board: found ${dirs.length} direction(s) with a film.json under ${root}; the audition needs 2–3`);
  const cols = [];
  for (const d of dirs) {
    const fd = join(root, d);
    const film = JSON.parse(readFileSync(join(fd, "film.json"), "utf8")); film.__dir = fd; film.voice = false;
    const res = resolveFilm(film, null, fd);
    writeFileSync(join(fd, "film.resolved.json"), JSON.stringify(res, null, 1));
    const stills = res.beats.filter((b) => !(b.id || "").startsWith("_")).map((b) => ({ t: Math.round((b.t0 + 0.72 * (b.t1 - b.t0)) * 30) / 30, label: b.id.replace(/[^\w.-]/g, "_") }));
    process.stdout.write(`  direction ${d}: ${stills.length} frames\n`);
    const v2 = res.version === 2;
    if (v2) { const { buildCode } = await import("./code.mjs"); await buildCode(fd); const B = await import("./beats.mjs"); B.writeGrid(fd, B.planGrid(res, JSON.parse(existsSync(join(fd, res.director || "director.json")) ? readFileSync(join(fd, res.director || "director.json"), "utf8") : "{}"))); }
    const rep = v2 ? (await (await import("./record2.mjs")).record2(fd, { mode: "preview", stills, only: res.aspects ? res.aspects[0] : null }))[0] : await record(fd, { mode: "preview", stills });
    if (rep.errors.length || rep.missing.length) console.log(`  ! ${d}: ${[...rep.errors, ...rep.missing].join("; ")}`);
    const dj = v2 && existsSync(join(fd, res.director || "director.json")) ? JSON.parse(readFileSync(join(fd, res.director || "director.json"), "utf8")) : {};
    cols.push({ d, meta: { name: dj.medium || d, medium: [dj.medium, [dj.type?.display?.family, dj.type?.text?.family].filter(Boolean).join(" + "), dj.color?.family].filter(Boolean).join(" · "), pitch: dj.thesis, ...(film.direction || {}) }, stills: rep.stills, res });
  }
  const html = `<!doctype html><meta charset="utf-8"><title>Direction board</title><style>
    body{margin:0;padding:36px;background:#ecebe6;font:14px/1.45 -apple-system,system-ui,sans-serif;color:#16171a}
    h1{font:400 34px "Times New Roman",serif;margin:0 0 4px}.m{color:#5b5e66;margin-bottom:24px}
    main{display:grid;grid-template-columns:repeat(${cols.length},1fr);gap:26px}section{background:#fff;border:1px solid rgba(22,23,26,.12);border-radius:12px;overflow:hidden}
    header{padding:16px 18px 10px}header b{font:400 28px "Times New Roman",serif}header i{display:block;font-style:normal;color:#5b5e66;margin-top:4px}
    header small{display:block;font:11px ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#858891;margin-top:8px}
    img{width:100%;display:block;border-top:1px solid rgba(22,23,26,.08)}</style>
    <h1>Direction board</h1><div class="m">Real frames rendered from your repo's assets — pick one, or mix (e.g. "A's type with C's camera").</div>
    <main>${cols.map((c, i) => `<section><header><b>${String.fromCharCode(65 + i)}. ${c.meta.name || c.d}</b><i>${c.meta.pitch || ""}</i><small>${c.res.version === 2 ? `medium: ${c.meta.medium || "—"}` : `motif: ${c.meta.motif || c.res.motif || "—"} · palette: ${c.res.look.palette || "paper"}`}</small></header>${c.stills.map((s) => `<img src="${pathToFileURL(s.file).href}">`).join("")}</section>`).join("")}</main>`;
  const file = join(dir, "renders", "board.html");
  spawnSync("mkdir", ["-p", join(dir, "renders")]);
  writeFileSync(file, html);
  const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--allow-file-access-from-files"] });
  const p = await b.newPage(); await p.setViewport({ width: 1800, height: 1000, deviceScaleFactor: 1 });
  await p.goto(pathToFileURL(file).href, { waitUntil: "load" });
  const png = join(dir, "renders", "board.png");
  await p.screenshot({ path: png, fullPage: true }); await b.close();
  if (process.platform === "darwin" && !process.env.LF_NO_OPEN) spawnSync("open", [file]);
  return png;
}
