// lf/capture (Node side) — record REAL product interactions and real terminal sessions as assets.
//   captureUI(dir, spec)  Playwright drives the live app at 2× DPI from a scripted step list; frames come from the CDP
//                         screencast with their timestamps → constant-30fps MP4 + a cursor log for macro zooms.
//   captureVHS(dir, spec) Charm VHS records a real terminal session from a generated .tape file.
import { mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { join, isAbsolute } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(new URL("../../engine/package.json", import.meta.url)); // deps live in engine/node_modules
const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));

const CURSOR_JS = `(() => { const c = document.createElement('div'); c.id = '__lfcur';
  c.innerHTML = '<svg width="26" height="26" viewBox="0 0 30 30"><path d="M4 3 L4 24 L9.6 18.6 L13.4 27 L17 25.4 L13.3 17.2 L21 17.2 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);transition:none';
  const add = () => document.body && !document.getElementById('__lfcur') && document.body.appendChild(c);
  document.addEventListener('mousemove', (e) => { add(); c.style.transform = 'translate(' + (e.clientX - 4) + 'px,' + (e.clientY - 3) + 'px)'; }, true);
  document.addEventListener('mousedown', () => { c.firstChild.style.transform = 'scale(.86)'; }, true);
  document.addEventListener('mouseup', () => { c.firstChild.style.transform = ''; }, true); })();`;

/** spec: { name, url, width=1440, height=900, steps: [ {goto}|{wait:ms}|{waitFor:sel}|{move:sel|[x,y], dur}|{click:sel}|{type:[sel,text], delay}|{scroll:y, dur}|{key} ],
 *          still: false        true → no video: one 2× screenshot after the steps (assets/<name>.png), for page-pins / before-after
 *          marks: [ { id, sel, label, source } ]
 *            real elements to point at. Each rect is tracked through the capture into assets/<name>.marks.json.
 *            `label` is what a pin will say, and `source` must name the file it comes from ("data/audit.json#runtime.brokenImages[0]"),
 *            so a pin can never state something that isn't recorded. A mark whose selector matches nothing fails the capture. } */
export async function captureUI(dir, spec) {
  const { chromium } = require("playwright-core");
  const out = join(dir, "assets"); mkdirSync(out, { recursive: true });
  const fdir = join(out, `.${spec.name}-frames`); rmSync(fdir, { recursive: true, force: true }); mkdirSync(fdir, { recursive: true });
  const W = spec.width || 1440, H = spec.height || 900;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: spec.reducedMotion || "no-preference", colorScheme: spec.colorScheme || "light" });
  await ctx.addInitScript(CURSOR_JS);
  const page = await ctx.newPage();
  if (spec.seed) await ctx.addInitScript(`Math.random = (() => { let a = ${Number(spec.seed) | 0}; return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();`);
  await page.goto(spec.url, { waitUntil: "networkidle" });
  const cdp = await ctx.newCDPSession(page);
  const frames = []; let t0 = null;
  cdp.on("Page.screencastFrame", async (f) => { const ts = f.metadata.timestamp; t0 ??= ts; const file = join(fdir, `${String(frames.length).padStart(6, "0")}.jpg`);
    writeFileSync(file, Buffer.from(f.data, "base64")); frames.push({ file, t: ts - t0 }); await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  // marks: validate provenance up front, then track every mark's on-screen rect while the capture runs
  const marks = (spec.marks || []).map((m) => {
    if (!m.id || !m.sel || !m.label) throw new Error(`capture: every mark needs id, sel and label (${JSON.stringify(m)})`);
    if (!m.source) throw new Error(`capture: mark "${m.id}" has no source; say which file its label comes from`);
    const file = String(m.source).split("#")[0];
    if (!existsSync(isAbsolute(file) ? file : join(dir, file))) throw new Error(`capture: mark "${m.id}" source ${file} does not exist (relative to the film folder)`);
    return { ...m, track: [] };
  });
  const rectsNow = () => page.evaluate((sels) => sels.map((sel) => { let el = null; try { el = sel.startsWith("text=") ? [...document.querySelectorAll("body *")].find((e) => e.children.length === 0 && e.textContent.trim().includes(sel.slice(5))) : document.querySelector(sel); } catch {}
    if (!el) return null;
    if (sel.startsWith("text=")) { // the words themselves, not the (often full-width) block that holds them
      const tn = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes(sel.slice(5)));
      if (tn) { const i = tn.textContent.indexOf(sel.slice(5)), rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + sel.length - 5); const r = rg.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; } }
    const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), marks.map((m) => m.sel)).catch(() => null);
  for (const [i, r] of ((await rectsNow()) || []).entries()) if (!r) throw new Error(`capture: mark "${marks[i].id}" selector ${marks[i].sel} matches nothing on the page`);
  if (spec.still) {
    for (const s of spec.steps || []) { if (s.wait) await page.waitForTimeout(s.wait); else if (s.waitFor) await page.waitForSelector(s.waitFor); else if (s.scroll) { await page.mouse.wheel(0, s.scroll); await page.waitForTimeout(300); } }
    await page.waitForTimeout(spec.tail ?? 400);
    const png = join(out, `${spec.name}.png`); await page.screenshot({ path: png });
    const rs = await rectsNow(); marks.forEach((m, i) => m.track.push({ t: 0, x: rs[i][0], y: rs[i][1], w: rs[i][2], h: rs[i][3] }));
    writeFileSync(join(out, `${spec.name}.marks.json`), JSON.stringify({ width: W, height: H, url: spec.url, marks: marks.map(({ sel, ...m }) => ({ sel, ...m })) }, null, 1));
    await browser.close(); rmSync(fdir, { recursive: true, force: true });
    return { png, marks: marks.length };
  }
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W * 2, maxHeight: H * 2, everyNthFrame: 1 });
  const events = []; const wall0 = Date.now(); let mx = W * 0.8, my = H * 0.9;
  let tracking = marks.length > 0; const poll = (async () => { while (tracking) { const rs = await rectsNow(); const t = (Date.now() - wall0) / 1000; if (rs) marks.forEach((m, i) => rs[i] && m.track.push({ t, x: rs[i][0], y: rs[i][1], w: rs[i][2], h: rs[i][3] })); await new Promise((r) => setTimeout(r, 100)); } })();
  await page.mouse.move(mx, my);
  // element centre in viewport coordinates; if it's off-screen, wheel-scroll to it first (as a person would), so logged clicks are on-screen
  const box = async (sel) => {
    let b = await page.locator(sel).first().boundingBox(); if (!b) throw new Error(`capture: no element for ${sel}`);
    if (b.y < 0 || b.y + b.height > H) { const dy = b.y + b.height / 2 - H / 2, n = 40; for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy / n); await page.waitForTimeout(16); } await page.waitForTimeout(120); b = await page.locator(sel).first().boundingBox(); }
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const glide = async (x, y, dur = 700) => { const n = Math.max(2, Math.round(dur / 16)); for (let i = 1; i <= n; i++) { const e = 1 - Math.pow(1 - i / n, 3); await page.mouse.move(mx + (x - mx) * e, my + (y - my) * e); await page.waitForTimeout(16); } mx = x; my = y; };
  for (const s of spec.steps || []) {
    if (s.goto) await page.goto(s.goto, { waitUntil: "networkidle" });
    else if (s.wait) await page.waitForTimeout(s.wait);
    else if (s.waitFor) await page.waitForSelector(s.waitFor);
    else if (s.move) { const [x, y] = Array.isArray(s.move) ? s.move : await box(s.move); await glide(x, y, s.dur); }
    else if (s.click) { const [x, y] = await box(s.click); await glide(x, y, s.dur ?? 650); events.push({ t: (Date.now() - wall0) / 1000, x, y, kind: "click" }); await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); await page.waitForTimeout(s.after ?? 350); }
    else if (s.type) { const [sel, text] = s.type; const [x, y] = await box(sel); await glide(x, y, 500); events.push({ t: (Date.now() - wall0) / 1000, x, y, kind: "type" }); await page.locator(sel).first().click(); await page.keyboard.type(text, { delay: s.delay ?? 55 }); }
    else if (s.scroll) { const n = Math.round((s.dur ?? 900) / 16); for (let i = 0; i < n; i++) { await page.mouse.wheel(0, s.scroll / n); await page.waitForTimeout(16); } }
    else if (s.key) await page.keyboard.press(s.key);
  }
  await page.waitForTimeout(spec.tail ?? 600);
  tracking = false; await poll;
  await cdp.send("Page.stopScreencast"); await browser.close();
  // variable-rate frames → constant 30 fps using their real timestamps
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, (frames[i + 1]?.t ?? f.t + 1 / 30) - f.t).toFixed(4)}`).join("\n") + `\nfile '${frames.at(-1).file}'\n`;
  writeFileSync(join(fdir, "list.txt"), list);
  const mp4 = join(out, `${spec.name}.mp4`);
  spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", join(fdir, "list.txt"), "-vf", "fps=30,scale=out_range=tv,format=yuv420p", "-pix_fmt", "yuv420p", "-color_range", "tv", "-c:v", "libx264", "-crf", "14", "-preset", "slow", "-movflags", "+faststart", mp4]);
  writeFileSync(join(out, `${spec.name}.cursor.json`), JSON.stringify({ width: W, height: H, events }, null, 1));
  if (marks.length) writeFileSync(join(out, `${spec.name}.marks.json`), JSON.stringify({ width: W, height: H, url: spec.url, marks }, null, 1));
  rmSync(fdir, { recursive: true, force: true });
  return { mp4, frames: frames.length, events: events.length, seconds: frames.at(-1)?.t };
}

/** spec: { name, width=1600, height=900, fontSize=28, theme, typingSpeed="60ms", commands: [ {type:"npm test", wait:"5s"} | {sleep:"1s"} ] } */
export function captureVHS(dir, spec) {
  const out = join(dir, "assets"); mkdirSync(out, { recursive: true });
  const tape = [`Output ${join(out, `${spec.name}.mp4`)}`, `Set Width ${spec.width || 1600}`, `Set Height ${spec.height || 900}`, `Set FontSize ${spec.fontSize || 28}`,
    `Set Padding ${spec.padding || 48}`, `Set TypingSpeed ${spec.typingSpeed || "55ms"}`, `Set Theme "${spec.theme || "GitHub Light"}"`, spec.shell ? `Set Shell "${spec.shell}"` : null,
    spec.cwd ? `Hide\nType "cd ${spec.cwd} && clear"\nEnter\nShow` : null,
    ...(spec.commands || []).flatMap((c) => c.sleep ? [`Sleep ${c.sleep}`] : [`Type "${String(c.type).replace(/"/g, '\\"')}"`, "Sleep 400ms", "Enter", `Sleep ${c.wait || "2s"}`])].filter(Boolean).join("\n");
  const tf = join(out, `${spec.name}.tape`); writeFileSync(tf, tape + "\n");
  const r = spawnSync("vhs", [tf], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`vhs failed: ${r.stderr || r.stdout}`);
  return { mp4: join(out, `${spec.name}.mp4`), tape: tf };
}

/** spec: { name, cmd, cwd=".", env={}, timeout=90, color=true, show: "cmd as displayed (defaults to cmd)" }
 *  Runs the command FOR REAL and records every output chunk with its time → assets/<name>.term.json.
 *  The terminal shot replays exactly this; it can compress time, never invent output. */
export async function captureTerm(dir, spec) {
  const { spawn } = await import("node:child_process");
  const out = join(dir, "assets"); mkdirSync(out, { recursive: true });
  const cwd = spec.cwd ? (isAbsolute(spec.cwd) ? spec.cwd : join(dir, spec.cwd)) : dir;
  const chunks = []; const t0 = Date.now();
  const env = { ...process.env, ...(spec.color === false ? { NO_COLOR: "1" } : { FORCE_COLOR: "1" }), COLUMNS: String(spec.cols || 88), ...(spec.env || {}) };
  const code = await new Promise((res) => {
    const c = spawn(spec.cmd, { cwd, env, shell: true });
    const take = (stream) => (d) => chunks.push({ t: +((Date.now() - t0) / 1000).toFixed(3), stream, data: d.toString("utf8") });
    c.stdout.on("data", take("out")); c.stderr.on("data", take("err"));
    const kill = setTimeout(() => { c.kill("SIGTERM"); chunks.push({ t: (Date.now() - t0) / 1000, stream: "err", data: "\n[lf term: stopped after timeout]\n" }); }, (spec.timeout || 90) * 1000);
    c.on("close", (status) => { clearTimeout(kill); res(status); });
  });
  const rec = { name: spec.name, cmd: spec.show || spec.cmd, ranCmd: spec.cmd, cwd, exitCode: code, recordedAt: new Date().toISOString(), duration: +((Date.now() - t0) / 1000).toFixed(3), chunks };
  const file = join(out, `${spec.name}.term.json`); writeFileSync(file, JSON.stringify(rec, null, 1));
  return { file, exitCode: code, chunks: chunks.length, seconds: rec.duration };
}
