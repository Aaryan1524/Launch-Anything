// v2 recorder: bespoke shot modules + v1 overlays, multi-aspect, frame-locked CSS/WebGL/video, sub-frame shutter.
// v1 films keep using record.mjs untouched; lf routes a film here when film.version === 2.
import { norm } from "./resolve.mjs";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve as rp, dirname, extname, isAbsolute, relative } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import puppeteer from "puppeteer-core";
import { serve } from "./serve.mjs";
import { ASPECTS, aspectOf } from "./presets.mjs";
import { fonts as v1fonts } from "./record.mjs";

const ENGINE = dirname(fileURLToPath(import.meta.url));
const SKILL = join(ENGINE, "..");
const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif" };
const readJSON = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : d);
const slug = (a) => a.replace(":", "x");
// every visible text block on screen (shot modules + overlays) → rect, size, colour, for the safe-zone & legibility gate
const TEXT_RECTS = `(() => { const out = []; const W = innerWidth, H = innerHeight;
  const walk = (root) => { const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = it.nextNode())) { const s = n.textContent.trim(); if (!s) continue; const el = n.parentElement; if (!el) continue;
      let vis = true, op = 1; for (let p = el; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === "none" || cs.visibility === "hidden") { vis = false; break; } op *= Number(cs.opacity); }
      if (!vis || op < 0.6) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
      if (!el.__lfk) el.__lfk = (window.__lfkN = (window.__lfkN || 0) + 1); // stable per element, so a scrambling number is one block
      const cs = getComputedStyle(el), size = parseFloat(cs.fontSize); let y = b.top, h = b.height;
      // single-line text: shrink the line box to the glyphs' ink (display type has tall ascent/descent that isn't ink)
      if (b.height < size * 1.9) { const g = (window.__lfInk ||= document.createElement("canvas").getContext("2d")); g.font = cs.fontStyle + " " + cs.fontWeight + " " + size + "px " + cs.fontFamily;
        const m = g.measureText(s); const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
        if (fa > 0) { const base = b.top + (b.height - (fa + fd)) / 2 + fa; y = base - m.actualBoundingBoxAscent; h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; } }
      out.push({ k: el.__lfk, x: b.left, y, w: b.width, h, size, text: s.slice(0, 40) }); } };
  const a = document.getElementById("shot"), b = document.getElementById("LF"); if (a) walk(a); if (b) walk(b); return out.slice(0, 60); })()`;
// final-frame capture format (lossless by default). LF_FINAL_FMT=png | png-fast | jpeg100
const FINAL_SHOT = { png: { type: "png" }, "png-fast": { type: "png", optimizeForSpeed: true }, jpeg100: { type: "jpeg", quality: 100 } }[process.env.LF_FINAL_FMT || "png-fast"];

// director.json → fonts to load, v1 overlay look (captions follow the film's art direction, not the v1 defaults)
export function directorBits(director, base) {
  const man = readJSON(join(SKILL, "fonts", "manifest.json"), { families: {} });
  const fams = new Set([director?.type?.display?.family, director?.type?.text?.family, director?.type?.mono?.family, director?.type?.wordmark?.family].filter(Boolean));
  const fonts = [];
  for (const f of fams) { const m = man.families[f]; if (!m) continue; fonts.push({ family: f, url: `${base}/fonts/${m.file}` }); if (m.italic) fonts.push({ family: f, url: `${base}/fonts/${m.italic}`, style: "italic" }); }
  const c = director?.color || {}, ty = director?.type || {};
  const look = { cssMotion: "sync" };
  if (director?.color) look.colors = { paper: c.bg, ink: c.ink, ink2: c.ink2 || c.ink, ink3: c.ink3 || c.ink2 || c.ink, accent: c.accent, data2: c.data?.[1], data3: c.data?.[2], card: c.card, hair: c.hair, dot: c.dot };
  if (ty.display?.family) look.fonts = { display: `"${ty.display.family}", serif`, displayWeight: ty.display.weight || 400, track: ty.display.track || "-0.01em", wordmark: `"${(ty.wordmark || ty.display).family}", serif`, emph: ty.emphasis || "none" };
  if (look.colors) for (const k of Object.keys(look.colors)) if (!look.colors[k]) delete look.colors[k];
  return { fonts, look };
}

function wordsAbs(res, voice) {
  const out = [];
  for (const v of res.voice || []) {
    const L = voice?.lines?.[v.id]; if (!L?.words) continue;
    L.words.forEach(([w, a, b], i) => out.push({ beat: v.id, w, n: norm(w), t0: +(v.at + a).toFixed(3), t1: +(v.at + b).toFixed(3), index: i }));
  }
  return out;
}

export async function record2(dir, { mode = "preview", stills = [], only = null, wallDelayMs = 0, out = null } = {}) {
  if (!CHROME) throw new Error("Chrome not found. Set CHROME_PATH.");
  const res = readJSON(join(dir, "film.resolved.json"));
  const director = readJSON(join(dir, res.director || "director.json"), null);
  const data = readJSON(join(dir, "data.json"), {});
  const voice = readJSON(join(dir, "voice", "voice.json"), null);
  const grid = readJSON(join(dir, "audio", "beats.json"), { beats: [], downbeats: [], energy: [], fps: res.meta.fps });
  const words = wordsAbs(res, voice);
  const final = mode === "final", fps = res.meta.fps, dt = 1 / fps;
  const K = final ? Math.max(1, ...res.shots.map((s) => s.shutterSamples || 1)) : 1;
  const aspects = (only ? [only] : res.aspects || [aspectOf(res.meta)]);
  const srv = await serve(dir);
  const bits = directorBits(director, srv.base);
  const F = v1fonts();
  const [clock, clock2, runtime, scenes, shotrt] = ["clock.js", "clock2.js", "runtime.js", "scenes.js", "shotrt.js"].map((f) => readFileSync(join(ENGINE, f), "utf8"));
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
    args: ["--allow-file-access-from-files", "--font-render-hinting=none", "--use-angle=metal", process.env.LF_GPU_RASTER ? "--enable-gpu-rasterization" : "--disable-gpu-rasterization", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars",
      // determinism: finish every compositor stage (incl. raster) before a frame is drawn; never show low-res tiles
      "--run-all-compositor-stages-before-draw", "--disable-low-res-tiling", "--disable-partial-raster", "--disable-checker-imaging"] });
  const reports = [];
  try {
    for (const aspect of aspects) {
      const dims = res.aspects ? ASPECTS[aspect] : { w: res.meta.w, h: res.meta.h, safe: ASPECTS[aspect]?.safe || { top: 0, right: 0, bottom: 0, left: 0 } };
      const meta = { ...res.meta, w: dims.w, h: dims.h, aspect };
      const dpr = final ? 2 : 1;
      mkdirSync(join(dir, "renders", "stills"), { recursive: true });
      const multi = !!res.aspects;
      const outFile = out || join(dir, "renders", final ? (multi ? `picture-2x-${slug(aspect)}.mp4` : "picture-2x.mp4") : (multi ? `preview-${slug(aspect)}.mp4` : "preview.mp4"));
      // one segment per shot (its own shutter sample count), joined losslessly at the end
      const segDir = join(dir, "renders", ".seg"); mkdirSync(segDir, { recursive: true });
      const segs = [];
      const openSeg = (k, idx) => {
        const file = join(segDir, `${mode}-${slug(aspect)}-${String(idx).padStart(3, "0")}.mp4`);
        const vf = k > 1 ? ["-vf", `tmix=frames=${k},select='eq(mod(n\\,${k})\\,${k - 1})',setpts=N/(${fps}*TB)`] : [];
        const proc = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps * k), "-i", "-", ...vf,
          "-c:v", "libx264", "-preset", final ? "medium" : "veryfast", "-crf", final ? "12" : "20", "-pix_fmt", "yuv420p", "-r", String(fps), "-video_track_timescale", "15360", file], { stdio: ["pipe", "inherit", "inherit"] });
        segs.push(file); return proc;
      };
      let ff = null;
      const report = { mode, aspect, w: dims.w, h: dims.h, safe: dims.safe, errors: [], missing: [], invisible: [], fonts: [], frames: 0, stills: [], shutter: K, hashes: [], text: [], shots: [] };
      const write = async (buf) => { if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r)); };
      const t0wall = Date.now();
      for (const shot of res.shots) {
        const page = await browser.newPage();
        page.on("console", (m) => { if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) report.errors.push(`${shot.id}: ${m.text()}`); });
        page.on("pageerror", (e) => report.errors.push(`${shot.id}: ${e.message}`));
        page.on("response", (r) => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) report.errors.push(`${shot.id}: HTTP ${r.status()} ${r.url()}`); });
        await page.setViewport({ width: dims.w, height: dims.h, deviceScaleFactor: dpr });
        await page.setBypassCSP(true);
        await page.evaluateOnNewDocument("window.__realSetTimeout = setTimeout.bind(window);");
        await page.evaluateOnNewDocument(clock);
        await page.evaluateOnNewDocument(clock2);
        if (shot.preload) await page.evaluateOnNewDocument(readFileSync(rp(dir, shot.preload), "utf8"));
        let url;
        if (shot.module) url = `${srv.base}/engine/stage2.html`;
        else if (!shot.source || shot.source === "stage") url = `${srv.base}/engine/stage.html`;
        else if (/^https?:\/\//.test(shot.source) || shot.source.startsWith("file:")) url = shot.source;
        else { const abs = isAbsolute(shot.source) ? shot.source : rp(dir, shot.source); url = abs.startsWith(rp(dir)) ? `${srv.base}/film/${relative(rp(dir), abs)}` : pathToFileURL(abs).href; }
        await page.goto(url, { waitUntil: "load", timeout: 120000 });
        const stepMs = 1000 / fps;
        for (let i = 0; i < Math.round((shot.boot ?? 0.5) * fps); i++) await page.evaluate((d) => window.__advance(d), stepMs);
        if (shot.wait) await page.waitForSelector(shot.wait, { timeout: 30000 }).catch(() => report.errors.push(`${shot.id}: wait selector not found: ${shot.wait}`));
        if (shot.setup) await page.evaluate(shot.setup).catch((e) => report.errors.push(`${shot.id}: setup failed: ${e.message}`));
        if (bits.fonts.length) await page.evaluate((css) => { const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); },
          bits.fonts.map((f) => `@font-face { font-family: "${f.family}"; src: url(${f.url}) format("woff2"); font-weight: 100 900; font-style: ${f.style || "normal"}; font-display: block; }`).join("\n"));
        if (shot.module) {
          await page.evaluate((S) => { window.__LFSHOT = S; }, { shot, view: { w: dims.w, h: dims.h, dpr, aspect, safe: dims.safe }, director, data, words, grid, fps, base: srv.base, moduleUrl: shot.module.startsWith("@builtin/") ? `${srv.base}/lib/builtin/${shot.module.slice(9)}` : `${srv.base}/film/${shot.module}`, fonts: bits.fonts, cues: res.cues });
          await page.evaluate(shotrt);
          try { await page.evaluate(() => window.__lfMountShot()); } catch (e) { report.errors.push(`${shot.id}: mount failed: ${e.message}`); }
        }
        // v1 overlay runtime (captions, titles, terminal, pins, kit scenes) on top, styled by the director
        const s = structuredClone(shot);
        for (const e of s.elements) if (e.type === "image" && e.src && !/^(data:|https?:)/.test(e.src)) e.src = `data:${MIME[extname(e.src).toLowerCase()] || "image/png"};base64,${readFileSync(rp(dir, e.src)).toString("base64")}`;
        const look = { ...res.look, ...bits.look, colors: { ...(bits.look.colors || {}) }, fonts: { ...(bits.look.fonts || {}) } };
        if (!director) delete look.colors, delete look.fonts;
        if (shot.module) s.flattenBg = false;
        await page.evaluate((lf) => { window.__LF = lf; }, { shot: s, look, brand: res.brand, meta, fonts: F });
        await page.evaluate(scenes); await page.evaluate(runtime);
        await page.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load().catch(() => {}))); await document.fonts.ready; });
        report.fonts.push(...(await page.evaluate(() => [...document.fonts].map((f) => `${f.family.replace(/"/g, "")}:${f.status}`))));
        // frame loop on one monotonic clock: cur = film time the page clock currently shows
        let cur = shot.t0 - (shot.preroll ?? 0.5);
        const advanceTo = async (x) => { if (x > cur) { await page.evaluate((ms) => window.__advance(ms), (x - cur) * 1000); cur = x; } };
        for (let x = cur; x < shot.t0 - 1e-6; x += dt) { await advanceTo(x); await page.evaluate((t) => { window.__film?.(t); }, shot.t0); await page.evaluate((t) => window.__shotRender?.(t), shot.t0).catch(() => {}); }
        const n0 = Math.round(shot.t0 * fps), n1 = Math.round(shot.t1 * fps);
        const shotK = final ? (shot.shutterSamples || 1) : 1;
        ff = openSeg(shotK, res.shots.indexOf(shot)); report.shots.push({ id: shot.id, t0: shot.t0, t1: shot.t1 });
        for (let f = n0; f < n1; f++) {
          const t = f / fps;
          const samples = shotK > 1 ? Array.from({ length: shotK }, (_, i) => t - dt / 2 + ((i + 1) * dt) / (2 * shotK)) : [t];
          for (const ts of samples) {
            await advanceTo(ts);
            await page.evaluate((t) => { window.__film?.(t); }, ts);
            await page.evaluate((t) => window.__shotRender?.(t), ts).catch((e) => { if (report.errors.length < 30) report.errors.push(`${shot.id}: render at t=${ts.toFixed(2)}: ${String(e.message).split("\n")[0]}`); });
            await page.evaluate(() => window.__lfSyncMedia?.());
            if (wallDelayMs) await new Promise((r) => setTimeout(r, wallDelayMs));
            const buf = await page.screenshot(final ? FINAL_SHOT : { type: "jpeg", quality: 90 });
            await write(buf);
            if (ts === t && report.hashes.length < 4000) report.hashes.push(createHash("sha1").update(buf).digest("hex").slice(0, 12));
          }
          report.frames++;
          if (f % 10 === 0) for (const m of await page.evaluate((t) => window.__lfAudit?.(t) ?? [], t)) if (report.invisible.length < 40) report.invisible.push(`${shot.id}: ${m}`);
          if (!final && f % 15 === 7) { const rects = await page.evaluate(TEXT_RECTS).catch(() => []); for (const r of rects) if (report.text.length < 900) report.text.push({ t: +t.toFixed(3), shot: shot.id, ...r }); }
          for (const st of stills) if (Math.round(st.t * fps) === f) {
            const file = join(dir, "renders", "stills", `${st.label}${multi && aspect !== aspects[0] ? `-${slug(aspect)}` : ""}.jpg`);
            await page.screenshot({ path: file, type: "jpeg", quality: 88 }); report.stills.push({ ...st, file });
          }
          if (report.frames % 150 === 0) process.stdout.write(`  [${aspect}] ${shot.id} t=${t.toFixed(1)}s (${((Date.now() - t0wall) / 1000).toFixed(0)}s)\n`);
        }
        report.missing.push(...(await page.evaluate(() => window.__lfMissing?.() ?? [])).map((m) => `${shot.id}: ${m}`));
        await page.evaluate(() => window.__shotUnmount?.()).catch(() => {});
        await page.close();
        ff.stdin.end(); await new Promise((r) => ff.on("close", r));
      }
      // join segments without re-encoding
      const list = join(segDir, `${mode}-${slug(aspect)}.txt`);
      writeFileSync(list, segs.map((f) => `file '${f}'`).join("\n") + "\n");
      await new Promise((r) => spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", outFile], { stdio: "inherit" }).on("close", r));
      report.out = outFile; report.seconds = Math.round((Date.now() - t0wall) / 1000);
      writeFileSync(join(dir, "renders", `${mode}-report${multi ? `-${slug(aspect)}` : ""}.json`), JSON.stringify(report, null, 1));
      reports.push(report);
    }
  } finally { await browser.close(); await srv.close(); }
  return reports;
}
