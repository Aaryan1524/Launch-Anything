// Script + storyboard for approval. script.md is generated from film.json (so the script and the film can't drift);
// the storyboard is REAL frames from the preview render, one per beat, with the words and actions under each.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
function onScreen(beat, shot) {
  const els = shot.elements.filter((e) => e.tIn >= beat.t0 - 0.05 && e.tIn < beat.t1);
  const clean = (x) => String(x).replace(/\*/g, "");
  return els.map((e) => e.type === "caption" ? `“${clean(e.text)}”` : e.type === "title" ? e.lines.map((l) => `“${clean(l.text)}”`).join(" / ")
    : e.type === "terminal" ? `terminal: \`${e.command}\`` : e.type === "endcard" || e.type === "wordmark" ? `${e.type}: ${e.text || "brand"}` : e.type === "pin" ? `pin: ${e.label}` : e.type).join(" · ");
}
export function keyTimes(res) {
  return res.beats.map((b) => { const v = res.voice.find((x) => x.id === b.id); const t = v ? Math.min(v.at + v.dur - 0.15, b.t1 - 0.35) : b.t0 + 0.7 * (b.t1 - b.t0); return { t: Math.round(t * 30) / 30, label: b.id.replace(/[^\w.-]/g, "_") }; });
}

export function writeScript(dir, res) {
  const rows = [];
  for (const s of res.shots) for (const b of s.beats) {
    const v = res.voice.find((x) => x.id === b.id);
    const acts = s.actions.filter((a) => a.t >= b.t0 && a.t < b.t1).map((a) => `${a.do}${a.target ? ` ${a.target}` : ""}${a.to != null && typeof a.to !== "object" ? ` → ${a.to}` : ""}`).join(", ");
    rows.push(`| ${fmt(b.t0)}–${fmt(b.t1)} | ${s.id}${s.source && s.source !== "stage" ? ` (${s.source.replace(/^.*\//, "")})` : " (stage)"} | ${onScreen(b, s) || "—"} | ${v ? v.text : "—"} | ${[acts, b.music ? `music: ${b.music}` : ""].filter(Boolean).join("; ") || "—"} |`);
  }
  const md = `# ${res.id} — script\n\n${res.meta.format} · ${res.meta.w}×${res.meta.h} · **${res.meta.total}s**${res.meta.estimated ? " (voice timing estimated)" : ""} · look: ${res.look.preset}, ${res.look.theme}\n\n| Time | Shot | On screen | Voice | Action / sound |\n|---|---|---|---|---|\n${rows.join("\n")}\n`;
  writeFileSync(join(dir, "script.md"), md);
  return md;
}

export async function writeStoryboard(dir, res) {
  const cards = keyTimes(res).map((k, i) => {
    const b = res.beats[i], s = res.shots.find((x) => x.id === b.shot), v = res.voice.find((x) => x.id === b.id);
    const img = join(dir, "renders", "stills", `${k.label}.jpg`);
    return `<figure><img src="${existsSync(img) ? pathToFileURL(img).href : ""}"><figcaption><b>${i + 1}. ${b.id}</b> <span>${fmt(b.t0)}–${fmt(b.t1)}</span>
      <p class="os">${onScreen(b, s) || "—"}</p><p class="vo">${v ? "VO: " + v.text : ""}</p></figcaption></figure>`;
  }).join("");
  const html = `<!doctype html><meta charset="utf-8"><title>${res.id} storyboard</title><style>
    body{margin:0;padding:40px;background:#f6f5f0;font:14px/1.45 -apple-system,system-ui,sans-serif;color:#16171a}
    h1{font:400 34px "Times New Roman",serif;margin:0 0 6px}.m{color:#5b5e66;margin-bottom:26px}
    main{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}figure{margin:0;background:#fff;border:1px solid rgba(22,23,26,.12);border-radius:10px;overflow:hidden}
    img{width:100%;display:block;aspect-ratio:${res.meta.w}/${res.meta.h};object-fit:cover;background:#eee}figcaption{padding:12px 14px}figcaption span{color:#858891;font:12px ui-monospace,monospace;float:right}
    .os{margin:6px 0 0}.vo{margin:4px 0 0;color:#5b5e66}</style>
    <h1>${res.id}</h1><div class="m">${res.meta.format} · ${res.meta.total}s · ${res.beats.length} beats</div><main>${cards}</main>`;
  const file = join(dir, "renders", "storyboard.html");
  writeFileSync(file, html);
  const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--allow-file-access-from-files"] });
  const p = await b.newPage(); await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await p.screenshot({ path: join(dir, "renders", "storyboard.png"), fullPage: true });
  await b.close();
  return join(dir, "renders", "storyboard.png");
}
