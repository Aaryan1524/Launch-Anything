// Cross-film memory: what the last films looked like, so the next one can't be a reskin.
//   lf history                 list recent films
//   lf history add <film dir>  record a finished film (contact sheet + perceptual hashes + director metadata)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, resolve as rp } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const SKILL = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = process.env.LF_HISTORY || join(SKILL, "history.json"); // LF_HISTORY: a scratch history for tests
export const load = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { films: [] });
export const save = (h) => writeFileSync(FILE, JSON.stringify(h, null, 2) + "\n");
export const recent = (n = 3) => load().films.slice(-n);

// 64-bit difference hash of one frame (ffmpeg → 9×8 grey), as 16 hex chars
export function dhashAt(video, t) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-ss", String(t), "-i", video, "-frames:v", "1", "-vf", "scale=9:8:flags=area,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 20 });
  const px = r.stdout; if (!px || px.length < 72) return null;
  let bits = ""; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += px[y * 9 + x] > px[y * 9 + x + 1] ? "1" : "0";
  return BigInt("0b" + bits).toString(16).padStart(16, "0");
}
export const hamming = (a, b) => { let x = BigInt("0x" + a) ^ BigInt("0x" + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };
const duration = (v) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", v], { encoding: "utf8" }).stdout.trim());

// six evenly spaced frames → one contact sheet + hashes
export function contactSheet(video, out) {
  const d = duration(video); const ts = [0.08, 0.24, 0.4, 0.56, 0.72, 0.9].map((f) => +(d * f).toFixed(2));
  mkdirSync(dirname(out), { recursive: true });
  const inputs = ts.flatMap((t) => ["-ss", String(t), "-i", video]);
  const fc = ts.map((_, i) => `[${i}:v]scale=640:-2,setsar=1[v${i}]`).join(";") + `;[v0][v1][v2]hstack=3[a];[v3][v4][v5]hstack=3[b];[a][b]vstack`;
  spawnSync("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", fc, "-frames:v", "1", out]);
  return { sheet: out, hashes: ts.map((t) => dhashAt(video, t)), times: ts };
}

export function addFilm(dir, extra = {}) {
  dir = rp(dir);
  const film = JSON.parse(readFileSync(join(dir, "film.json"), "utf8"));
  const director = existsSync(join(dir, "director.json")) ? JSON.parse(readFileSync(join(dir, "director.json"), "utf8")) : {};
  const fmt = film.format || "x";
  const mr = existsSync(join(dir, "renders", "master-report.json")) ? JSON.parse(readFileSync(join(dir, "renders", "master-report.json"), "utf8")) : null; // v2: one master per aspect
  const video = [mr?.out1x, join(dir, "renders", `${film.id}-${fmt}.mp4`), join(dir, "renders", `${film.id}-${fmt}-2x.mp4`)].filter(Boolean).find(existsSync);
  if (!video) throw new Error("no final render to record; run lf make first");
  const cs = contactSheet(video, join(dirname(FILE), "history", `${film.id}.png`)); // sheets live beside the history file
  const firstText = (film.shots?.[0]?.beats || []).map((b) => b.say || b.caption || (Array.isArray(b.title) ? b.title.join(" ") : b.title)).find(Boolean) || "";
  const entry = {
    id: film.id, repo: extra.repo || dir.split("/launch/")[0], date: new Date().toISOString().slice(0, 10), playbook: film.playbook || extra.playbook || null,
    visual_medium: director.medium || extra.visual_medium || `${film.look?.preset || "editorial"}-${film.look?.palette || "paper"}`,
    font_pair: director.type ? [director.type.display?.family, director.type.text?.family].filter(Boolean).join(" + ") : extra.font_pair || null,
    palette_family: director.color?.family || film.look?.palette || extra.palette_family || null,
    opening_hook: extra.opening_hook || firstText,
    contact_sheet: cs.sheet, hashes: cs.hashes,
  };
  const h = load(); h.films = h.films.filter((f) => f.id !== entry.id); h.films.push(entry); save(h);
  return entry;
}
