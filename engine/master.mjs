// Master the mix to the platform loudness and mux it with the 2× picture. Measures instead of assuming (failure #15).
//   −16 LUFS integrated, true peak ≤ −1.5 dBFS. web-hero is delivered silent.
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const ff = (args) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-y", "-loglevel", "error", ...args], { encoding: "utf8" }); if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`); return r; };
export function loudness(file) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  const s = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
  const I = Number((s.match(/I:\s+(-?[\d.]+) LUFS/) || [])[1]);
  const P = Number((s.match(/Peak:\s+(-?[\d.]+) dBFS/) || [])[1]);
  return { I, peak: P };
}

export function master(dir) {
  const film = JSON.parse(readFileSync(join(dir, "film.resolved.json"), "utf8"));
  const pic = join(dir, "renders", "picture-2x.mp4");
  if (!existsSync(pic)) throw new Error("no renders/picture-2x.mp4 — run `lf final` first");
  const base = `${film.id}-${film.meta.format}`;
  const out2x = join(dir, "renders", `${base}-2x.mp4`), out1x = join(dir, "renders", `${base}.mp4`);
  const mix = join(dir, "audio", "mix.wav");
  const silent = film.meta.format === "web-hero" || !existsSync(mix);
  const res = { out1x, out2x, silent };
  if (silent) {
    ff(["-i", pic, "-an", "-c:v", "copy", "-movflags", "+faststart", out2x]);
    ff(["-i", pic, "-an", "-vf", `scale=${film.meta.w}:${film.meta.h}:flags=lanczos`, "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out1x]);
  } else {
    const comp = join(dir, "audio", "comp.wav"), mst = join(dir, "audio", "master.wav");
    ff(["-i", mix, "-af", "acompressor=threshold=0.08:ratio=3:attack=4:release=140:knee=4", "-c:a", "pcm_f32le", comp]);
    const pre = loudness(comp);
    const gain = (-16 - pre.I).toFixed(2);
    ff(["-i", comp, "-af", `volume=${gain}dB,aresample=192000,alimiter=limit=0.79:attack=2:release=80:level=disabled,aresample=48000`, "-c:a", "pcm_f32le", mst]);
    res.loudness = loudness(mst);
    ff(["-i", pic, "-i", mst, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", out2x]);
    ff(["-i", pic, "-i", mst, "-map", "0:v", "-map", "1:a", "-vf", `scale=${film.meta.w}:${film.meta.h}:flags=lanczos`, "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", out1x]);
  }
  writeFileSync(join(dir, "renders", "master-report.json"), JSON.stringify(res, null, 1));
  return res;
}
