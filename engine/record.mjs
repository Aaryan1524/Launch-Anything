// Frame-exact recorder. Opens each shot's page with the virtual clock, injects the runtime, and pipes frames to ffmpeg.
//   record(dir, { mode: "preview" | "final", stills: [{t,label}] })
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve as rp, dirname, extname, isAbsolute } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import puppeteer from "puppeteer-core";

const ENGINE = dirname(fileURLToPath(import.meta.url));
const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => p && existsSync(p));
const dataUrl = (file, mime) => `data:${mime};base64,${readFileSync(file).toString("base64")}`;
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif" };

export function fonts() {
  const f = (n) => dataUrl(join(ENGINE, "assets/fonts", n), "font/woff2");
  return { serifItalic: f("instrument-serif-italic.woff2"), sans: f("manrope-latin.woff2"), mono: f("ibm-plex-mono-latin-500.woff2"), wordmark: f("playfair-display-sc-400.woff2") };
}

function sourceUrl(src, dir) {
  if (!src || src === "stage") return pathToFileURL(join(ENGINE, "stage.html")).href;
  if (/^https?:\/\//.test(src) || src.startsWith("file:")) return src;
  return pathToFileURL(isAbsolute(src) ? src : rp(dir, src)).href;
}

export async function record(dir, { mode = "preview", stills = [], out } = {}) {
  if (!CHROME) throw new Error("Chrome not found. Set CHROME_PATH.");
  const film = JSON.parse(readFileSync(join(dir, "film.resolved.json"), "utf8"));
  const { w, h, fps } = film.meta;
  const final = mode === "final";
  const dpr = final ? 2 : 1;
  mkdirSync(join(dir, "renders", "stills"), { recursive: true });
  const outFile = out || join(dir, "renders", final ? "picture-2x.mp4" : "preview.mp4");
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-i", "-",
    "-c:v", "libx264", "-preset", final ? "medium" : "veryfast", "-crf", final ? "12" : "20", "-pix_fmt", "yuv420p", "-r", String(fps), "-movflags", "+faststart", outFile],
  { stdio: ["pipe", "inherit", "inherit"] });
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
    args: ["--allow-file-access-from-files", "--font-render-hinting=none", "--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--autoplay-policy=user-gesture-required", "--hide-scrollbars"] });
  const report = { mode, errors: [], missing: [], invisible: [], fonts: [], frames: 0, stills: [] };
  const F = fonts();
  const clock = readFileSync(join(ENGINE, "clock.js"), "utf8");
  const runtime = readFileSync(join(ENGINE, "runtime.js"), "utf8");
  const scenes = readFileSync(join(ENGINE, "scenes.js"), "utf8");
  const t0 = Date.now();
  try {
    for (const shot of film.shots) {
      const page = await browser.newPage();
      page.on("console", (m) => { if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) report.errors.push(`${shot.id}: ${m.text()}`); });
      page.on("response", (r) => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) report.errors.push(`${shot.id}: HTTP ${r.status()} ${r.url()}`); });
      page.on("pageerror", (e) => report.errors.push(`${shot.id}: ${e.message}`));
      await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
      await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: film.look.theme === "dark" ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "no-preference" }]);
      await page.setBypassCSP(true); // real apps ship a CSP that would block the injected style and data: fonts
      await page.evaluateOnNewDocument(clock);
      if (shot.preload) await page.evaluateOnNewDocument(readFileSync(rp(dir, shot.preload), "utf8"));
      await page.goto(sourceUrl(shot.source, dir), { waitUntil: "load", timeout: 120000 });
      const step = 1000 / fps;
      // let the app boot on the virtual clock (timers, rAF-driven loaders)
      for (let i = 0; i < Math.round((shot.boot ?? 1.0) * fps); i++) await page.evaluate((d) => window.__advance(d), step);
      if (shot.wait) await page.waitForSelector(shot.wait, { timeout: 30000 }).catch(() => report.errors.push(`${shot.id}: wait selector not found: ${shot.wait}`));
      if (shot.setup) await page.evaluate(shot.setup).catch((e) => report.errors.push(`${shot.id}: setup failed: ${e.message}`));
      const s = structuredClone(shot);
      for (const e of s.elements) if (e.type === "image" && e.src && !/^(data:|https?:)/.test(e.src)) e.src = dataUrl(rp(dir, e.src), MIME[extname(e.src).toLowerCase()] || "image/png");
      await page.evaluate((lf) => { window.__LF = lf; }, { shot: s, look: film.look, brand: film.brand, meta: film.meta, fonts: F });
      await page.evaluate(scenes);
      await page.evaluate(runtime);
      await page.evaluate(async () => { await Promise.all([...document.fonts].filter((f) => f.family.startsWith('"LF') || f.family.startsWith("LF")).map((f) => f.load().catch(() => {}))); await document.fonts.ready; });
      report.fonts.push(...(await page.evaluate(() => [...document.fonts].filter((f) => /LF /.test(f.family)).map((f) => `${f.family.replace(/"/g, "")}:${f.status}`))));
      // pre-roll: the shot's starting state settles (parts hidden, camera placed) before frame one
      for (let i = 0; i < Math.round((shot.preroll ?? 1.5) * fps); i++) await page.evaluate((t, d) => { window.__film(t); window.__advance(d); }, shot.t0, step);
      const n0 = Math.round(shot.t0 * fps), n1 = Math.round(shot.t1 * fps);
      for (let f = n0; f < n1; f++) {
        const t = f / fps;
        await page.evaluate((t, d) => { window.__film(t); window.__advance(d); window.__film(t); }, t, step);
        const buf = await page.screenshot(final ? { type: "png" } : { type: "jpeg", quality: 90 });
        if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
        report.frames++;
        if (f % 10 === 0) for (const m of await page.evaluate((t) => window.__lfAudit?.(t) ?? [], t)) if (report.invisible.length < 40) report.invisible.push(`${shot.id}: ${m}`);
        for (const st of stills) if (Math.round(st.t * fps) === f) {
          const file = join(dir, "renders", "stills", `${st.label}.jpg`);
          await page.screenshot({ path: file, type: "jpeg", quality: 88 });
          report.stills.push({ ...st, file });
        }
        if (report.frames % 150 === 0) process.stdout.write(`  ${shot.id} t=${t.toFixed(1)}s  (${((Date.now() - t0) / 1000).toFixed(0)}s elapsed)\n`);
      }
      report.missing.push(...(await page.evaluate(() => window.__lfMissing?.() ?? [])).map((m) => `${shot.id}: ${m}`));
      await page.close();
    }
  } finally {
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    await browser.close();
  }
  report.out = outFile; report.seconds = Math.round((Date.now() - t0) / 1000);
  writeFileSync(join(dir, "renders", `${mode}-report.json`), JSON.stringify(report, null, 1));
  return report;
}
