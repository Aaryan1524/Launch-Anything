// renderer: "blender" shots — a local Python bpy script renders a short hero clip headless; it is spliced in as footage.
// The script receives: --out <frames dir> --fps <n> --seconds <s> --width <w> --height <h> [--seed n] and must render PNGs.
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join, resolve as rp } from "node:path";
import { spawnSync } from "node:child_process";
export const BLENDER = ["/Applications/Blender.app/Contents/MacOS/Blender", "/usr/bin/blender", "/usr/local/bin/blender"].find(existsSync) || null;

export function renderBlenderShots(dir, res, { final = false } = {}) {
  const shots = res.shots.filter((s) => s.renderer === "blender");
  if (!shots.length) return [];
  if (!BLENDER) { console.log("  blender: not installed — skipping (POWER-UP; brew install --cask blender)"); return []; }
  const out = [];
  for (const s of shots) {
    const frames = join(dir, "assets", `.blender-${s.id}`); rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
    const scale = final ? 1 : 0.5, w = Math.round(res.meta.w * scale), h = Math.round(res.meta.h * scale), secs = (s.t1 - s.t0).toFixed(3);
    const r = spawnSync(BLENDER, ["-b", "--factory-startup", "-P", rp(dir, s.script), "--", "--out", frames, "--fps", String(res.meta.fps), "--seconds", secs, "--width", String(w), "--height", String(h), "--seed", "7"], { encoding: "utf8", maxBuffer: 1 << 26 });
    const pngs = readdirSync(frames).filter((f) => f.endsWith(".png")).sort();
    if (r.status !== 0 || !pngs.length) throw new Error(`blender shot ${s.id} failed:\n${(r.stderr || r.stdout).split("\n").slice(-12).join("\n")}`);
    const mp4 = join(dir, "assets", `blender-${s.id}.mp4`);
    spawnSync("ffmpeg", ["-y", "-v", "error", "-framerate", String(res.meta.fps), "-pattern_type", "glob", "-i", join(frames, "*.png"), "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", mp4]);
    rmSync(frames, { recursive: true, force: true });
    out.push({ id: s.id, mp4, frames: pngs.length });
  }
  return out;
}
