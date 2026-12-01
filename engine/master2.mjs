// v2 master: optical finish per aspect → shared audio master (−16 LUFS, measured) → mux 2× master + 1× delivery per aspect.
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { finish } from "./finish.mjs";
import { loudness } from "./master.mjs";
import { ASPECTS, aspectOf } from "./presets.mjs";
const ff = (args) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-y", "-loglevel", "error", ...args], { encoding: "utf8" }); if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`); };
const slug = (a) => a.replace(":", "x");

export function master2(dir) {
  const res = JSON.parse(readFileSync(join(dir, "film.resolved.json"), "utf8"));
  const director = existsSync(join(dir, res.director || "director.json")) ? JSON.parse(readFileSync(join(dir, res.director || "director.json"), "utf8")) : {};
  const aspects = res.aspects || [aspectOf(res.meta)];
  const multi = !!res.aspects;
  // audio once
  const mix = join(dir, "audio", "mix.wav"), silent = res.meta.format === "web-hero" || !existsSync(mix);
  let mst = null, L = null;
  if (!silent) {
    const comp = join(dir, "audio", "comp.wav"); mst = join(dir, "audio", "master.wav");
    ff(["-i", mix, "-af", "acompressor=threshold=0.08:ratio=3:attack=4:release=140:knee=4", "-c:a", "pcm_f32le", comp]);
    const pre = loudness(comp);
    ff(["-i", comp, "-af", `volume=${(-16 - pre.I).toFixed(2)}dB,aresample=192000,alimiter=limit=0.79:attack=2:release=80:level=disabled,aresample=48000`, "-c:a", "pcm_f32le", mst]);
    L = loudness(mst);
  }
  const outs = [];
  for (const a of aspects) {
    const pic = join(dir, "renders", multi ? `picture-2x-${slug(a)}.mp4` : "picture-2x.mp4");
    if (!existsSync(pic)) throw new Error(`missing ${pic} — run lf final`);
    const fin = join(dir, "renders", multi ? `finished-2x-${slug(a)}.mp4` : "finished-2x.mp4");
    if (director.optics && Object.values(director.optics).some(Boolean)) finish(pic, fin, director.optics, dir); else ff(["-i", pic, "-c", "copy", fin]);
    const dims = multi ? ASPECTS[a] : { w: res.meta.w, h: res.meta.h };
    const base = `${res.id}-${multi ? slug(a) : res.meta.format}`;
    const out2x = join(dir, "renders", `${base}-2x.mp4`), out1x = join(dir, "renders", `${base}.mp4`);
    const aud = silent ? ["-an"] : ["-i", mst, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest"];
    ff(["-i", fin, ...aud, "-c:v", "copy", "-movflags", "+faststart", out2x]);
    ff(["-i", fin, ...aud, "-vf", `scale=${dims.w}:${dims.h}:flags=lanczos`, "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out1x]);
    outs.push({ aspect: a, out1x, out2x });
  }
  const rep = { silent, loudness: L, outputs: outs, out1x: outs[0].out1x, out2x: outs[0].out2x };
  writeFileSync(join(dir, "renders", "master-report.json"), JSON.stringify(rep, null, 1));
  return rep;
}
