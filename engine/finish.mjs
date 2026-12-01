// Optical finishing (FFmpeg), driven by director.json.optics. Restrained defaults; never at the cost of legibility.
//   grain 0..1     → temporal film grain (noise alls ≈ grain × 60, max 14)
//   halation 0..1  → highlights bloom with a warm red fringe (threshold, wide blur, screen blend)
//   vignette 0..1  → gentle lens falloff
//   grade          → { contrast, saturation, gamma, warmth } via eq / colorbalance, or lut: "path/to.cube"
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve as rp } from "node:path";

export function opticsFilter(optics = {}, filmDir = ".") {
  const o = { grain: 0, halation: 0, vignette: 0, ...optics };
  const chain = [];
  const g = o.grade || {};
  if (o.lut && existsSync(rp(filmDir, o.lut))) chain.push(`lut3d=file='${rp(filmDir, o.lut)}'`);
  if (g.contrast || g.saturation || g.gamma || g.brightness) chain.push(`eq=contrast=${g.contrast ?? 1}:saturation=${g.saturation ?? 1}:gamma=${g.gamma ?? 1}:brightness=${g.brightness ?? 0}`);
  if (g.warmth) { const w = Math.max(-1, Math.min(1, g.warmth)) * 0.12; chain.push(`colorbalance=rs=${w.toFixed(3)}:bs=${(-w).toFixed(3)}:rm=${(w / 2).toFixed(3)}:bm=${(-w / 2).toFixed(3)}`); }
  let graph;
  if (o.halation > 0) {
    const h = Math.min(0.6, o.halation);
    // blend in RGB: a screen blend on YUV planes screens the chroma (centred at 128) and turns every pixel magenta
    graph = `[0:v]${chain.length ? chain.join(",") + "," : ""}format=gbrp,split[base][hl];[hl]curves=all='0/0 0.72/0 1/1',gblur=sigma=28,colorchannelmixer=rr=1:gg=0.38:bb=0.22[glow];[base][glow]blend=all_mode=screen:all_opacity=${h}[h1]`;
  } else graph = `[0:v]${chain.length ? chain.join(",") : "null"}[h1]`;
  const tail = [];
  if (o.vignette > 0) tail.push(`vignette=angle=${(0.15 + Math.min(1, o.vignette) * 0.55).toFixed(3)}:mode=forward`);
  if (o.grain > 0) tail.push(`noise=alls=${Math.min(14, Math.round(o.grain * 60))}:allf=t`);
  tail.push("format=yuv420p");
  return `${graph};[h1]${tail.join(",")}[v]`;
}

export function finish(input, output, optics, filmDir) {
  const fc = opticsFilter(optics, filmDir);
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", input, "-filter_complex", fc, "-map", "[v]", "-c:v", "libx264", "-preset", "medium", "-crf", "12", "-movflags", "+faststart", output], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`finish failed: ${r.stderr}`);
  return output;
}
