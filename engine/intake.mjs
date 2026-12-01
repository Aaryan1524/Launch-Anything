// lf intake <film dir> <ref> [ref…] — turn creative references into frames Claude can study.
//   URL → full-viewport screenshot (and a scrolled one) · video → scene-change keyframes (≤ 8) · image → copied as-is
// Output: <film>/refs/<n>-*.jpg and refs/sheet.jpg (one contact sheet), plus refs/refs.json.
import { mkdirSync, copyFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join, extname, basename, resolve as rp } from "node:path";
import { spawnSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const VIDEO = new Set([".mp4", ".mov", ".webm", ".m4v", ".mkv", ".gif"]);
const IMAGE = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));

export async function intake(dir, refs) {
  const out = join(dir, "refs"); mkdirSync(out, { recursive: true });
  const made = [];
  let browser = null;
  for (const [i, ref] of refs.entries()) {
    const tag = String(i + 1).padStart(2, "0");
    if (/^https?:\/\//.test(ref)) {
      browser ||= await puppeteer.launch({ executablePath: CHROME, headless: true });
      const p = await browser.newPage(); await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
      try {
        await p.goto(ref, { waitUntil: "networkidle2", timeout: 45000 });
        const a = join(out, `${tag}-url-top.jpg`); await p.screenshot({ path: a, type: "jpeg", quality: 85 }); made.push({ ref, file: a });
        await p.evaluate(() => window.scrollBy(0, window.innerHeight * 1.2)); await new Promise((r) => setTimeout(r, 600));
        const b = join(out, `${tag}-url-scroll.jpg`); await p.screenshot({ path: b, type: "jpeg", quality: 85 }); made.push({ ref, file: b });
      } catch (e) { console.log(`  ! ${ref}: ${e.message.slice(0, 80)}`); }
      await p.close();
    } else if (VIDEO.has(extname(ref).toLowerCase())) {
      const pat = join(out, `${tag}-clip-%02d.jpg`);
      spawnSync("ffmpeg", ["-v", "error", "-i", rp(ref), "-vf", "select='gt(scene,0.28)',scale=960:-2", "-vsync", "vfr", "-frames:v", "8", "-q:v", "3", pat]);
      let n = readdirSync(out).filter((f) => f.startsWith(`${tag}-clip-`)).length;
      if (n < 3) { spawnSync("ffmpeg", ["-v", "error", "-i", rp(ref), "-vf", "fps=1/2,scale=960:-2", "-frames:v", "8", "-q:v", "3", pat]); n = readdirSync(out).filter((f) => f.startsWith(`${tag}-clip-`)).length; }
      for (const f of readdirSync(out).filter((f) => f.startsWith(`${tag}-clip-`)).sort()) made.push({ ref, file: join(out, f) });
    } else if (IMAGE.has(extname(ref).toLowerCase())) {
      const f = join(out, `${tag}-${basename(ref)}`); copyFileSync(rp(ref), f); made.push({ ref, file: f });
    } else console.log(`  ? ${ref}: not a URL, video or image — note it as a written reference in brief.json`);
  }
  if (browser) await browser.close();
  writeFileSync(join(out, "refs.json"), JSON.stringify(made, null, 2));
  if (made.length) {
    const files = made.map((m) => m.file).slice(0, 12);
    const cols = Math.min(4, files.length), rows = Math.ceil(files.length / cols);
    const inputs = files.flatMap((f) => ["-i", f]);
    const pads = files.map((_, i) => `[${i}:v]scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:color=0xeeeeee,setsar=1[v${i}]`);
    const layout = files.map((_, i) => `${(i % cols) * 480}_${Math.floor(i / cols) * 270}`).join("|");
    spawnSync("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", `${pads.join(";")};${files.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${files.length}:layout=${layout}:fill=0xeeeeee`, "-frames:v", "1", join(out, "sheet.jpg")]);
  }
  return { out, made };
}
