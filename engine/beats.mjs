// Beat grid. Two sources, one file (audio/beats.json) that shots (beatPulse, audioEnergy) and the sync gate read:
//   planned  — procedural score: solve tempo + phase so the beat grid lands on the film's cuts and slams (music fits picture)
//   measured — external music (a file or ACE-Step): librosa beat tracking (py/beats.py), JS energy-flux onsets as fallback
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const ENGINE = dirname(fileURLToPath(import.meta.url));
const PY = existsSync(join(ENGINE, ".venv/bin/python")) ? join(ENGINE, ".venv/bin/python") : "python3";

export function cutTimes(res) {
  // the visual cuts: shot boundaries first (weighted twice), then beat starts and named cues
  // (a shot's first beat starts after its lead-in, which is not a cut; later beats inside a shot are)
  const inner = res.shots.flatMap((s) => (s.beats || []).slice(1).map((b) => b.t0));
  const cuts = [...res.shots.slice(1).map((s) => s.t0), ...res.shots.slice(1).map((s) => s.t0), ...inner];
  for (const c of Object.values(res.cues || {})) for (const t of Object.values(c)) cuts.push(t);
  return cuts.sort((a, b) => a - b);
}

export function planGrid(res, director = {}) {
  const base = director?.sound?.bpm || 92, fps = res.meta.fps, total = res.meta.total, cuts = cutTimes(res);
  let best = { err: Infinity };
  for (let bpm = base * 0.92; bpm <= base * 1.08; bpm += 0.25) {
    const P = 60 / bpm;
    for (let off = 0; off < P; off += 0.005) {
      let err = 0; for (const c of cuts) { const k = Math.round((c - off) / P); err += Math.min(0.25, Math.abs(c - (off + k * P))) ** 2; }
      if (err < best.err) best = { err, bpm, off };
    }
  }
  let P = 60 / best.bpm; let beats = []; for (let t = best.off; t < total; t += P) beats.push(+t.toFixed(4));
  // downbeat phase: the bar line that hits the most cuts
  let bestPh = 0, hits = -1; for (let ph = 0; ph < 4; ph++) { const db = beats.filter((_, i) => i % 4 === ph); const h = cuts.filter((c) => db.some((d) => Math.abs(d - c) < 0.06)).length; if (h > hits) { hits = h; bestPh = ph; } }
  let downbeats = beats.filter((_, i) => i % 4 === bestPh), tempoMap = false;
  // voice-driven cuts rarely fit one tempo. The score is ours, so bend it: a tempo map where every cut is a bar line,
  // each section keeps the fitted tempo as closely as a whole number of beats allows (typically within ±7%).
  const worst = Math.max(0, ...cuts.map((c) => Math.min(...beats.map((x) => Math.abs(x - c)))));
  if (worst > 0.03) {
    const anchors = [...new Set(cuts.map((c) => +c.toFixed(4)))].filter((c) => c > 0.2 && c < total - 0.2).sort((x, y) => x - y);
    beats = []; downbeats = [];
    // pick the section tempo whose whole-beat fits bend least across all sections (searched within ±15% of the director's bpm)
    const gaps = anchors.slice(1).map((a, i) => a - anchors[i]);
    let P = 60 / best.bpm, dev = Infinity;
    for (let bpm = base * 0.85; bpm <= base * 1.15; bpm += 0.25) { const q = 60 / bpm; const d = Math.max(0, ...gaps.map((g) => Math.abs(g / Math.max(1, Math.round(g / q)) - q) / q)) + Math.abs(bpm - base) / base * 0.3; if (d < dev) { dev = d; P = q; } }
    best.bpm = 60 / P;
    const first = anchors[0] ?? 0; for (let t = first, i = 0; t >= 0; t -= P, i++) { beats.unshift(+t.toFixed(4)); if (i % 4 === 0) downbeats.unshift(+t.toFixed(4)); }
    beats.pop(); // the first anchor is re-added by its own section
    const ends = [...anchors, total];
    for (let k = 0; k < anchors.length; k++) {
      const a0 = anchors[k], a1 = ends[k + 1], last = k === anchors.length - 1;
      const n = last ? Infinity : Math.max(1, Math.round((a1 - a0) / P)), step = last ? P : (a1 - a0) / n;
      for (let i = 0; last ? a0 + i * step < total : i < n; i++) { const t = +(a0 + i * step).toFixed(4); beats.push(t); if (i % 4 === 0) downbeats.push(t); }
    }
    tempoMap = true;
  }
  // planned energy envelope from the beats' music tags (replaced by measured RMS after the score renders)
  const lvl = { intro: 0.25, build: 0.55, main: 0.9, quiet: 0.45, outro: 0.6 }; let cur = "intro";
  const energy = Array.from({ length: Math.ceil(total * fps) }, (_, f) => { const t = f / fps; const b = res.beats.find((x) => t >= x.t0 && t < x.t1); if (b?.music) cur = b.music; return lvl[cur] ?? 0.5; });
  for (let i = 1; i < energy.length; i++) energy[i] = energy[i - 1] + (energy[i] - energy[i - 1]) * 0.08;
  const residual = cuts.map((c) => +Math.min(...beats.map((b) => Math.abs(b - c))).toFixed(3));
  return { source: "planned", bpm: +best.bpm.toFixed(2), offset: +best.off.toFixed(3), tempoMap, beats, downbeats, energy: energy.map((e) => +e.toFixed(3)), fps, cuts, residual };
}

export function measureGrid(wav, fps) {
  const r = spawnSync(PY, [join(ENGINE, "py", "beats.py"), wav, String(fps)], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status === 0) return { ...JSON.parse(r.stdout), source: "measured" };
  return { ...onsetsJS(wav, fps), source: "measured-js" };
}

// fallback: energy-flux onset detection on a 16-bit/float WAV, no dependencies
function onsetsJS(wav, fps) {
  const b = readFileSync(wav); let off = 12, fmt = null, data = null;
  while (off < b.length - 8) { const id = b.toString("ascii", off, off + 4), sz = b.readUInt32LE(off + 4); if (id === "fmt ") fmt = { tag: b.readUInt16LE(off + 8), ch: b.readUInt16LE(off + 10), sr: b.readUInt32LE(off + 12), bits: b.readUInt16LE(off + 22) }; if (id === "data") { data = b.subarray(off + 8, off + 8 + sz); break; } off += 8 + sz; }
  const n = data.length / (fmt.bits / 8) / fmt.ch, hop = Math.round(fmt.sr / fps), x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = fmt.bits === 32 ? data.readFloatLE(i * 4 * fmt.ch) : data.readInt16LE(i * 2 * fmt.ch) / 32768;
  const energy = [], flux = [0]; for (let f = 0; f * hop < n; f++) { let s = 0; for (let i = f * hop; i < Math.min(n, (f + 1) * hop); i++) s += x[i] * x[i]; energy.push(Math.sqrt(s / hop)); if (f) flux.push(Math.max(0, energy[f] - energy[f - 1])); }
  const mx = Math.max(...energy) || 1, thr = (flux.reduce((a, b) => a + b, 0) / flux.length) * 2.2;
  const beats = []; for (let f = 1; f < flux.length - 1; f++) if (flux[f] > thr && flux[f] >= flux[f - 1] && flux[f] >= flux[f + 1] && (!beats.length || f / fps - beats.at(-1) > 0.25)) beats.push(+(f / fps).toFixed(3));
  return { bpm: beats.length > 2 ? +(60 / ((beats.at(-1) - beats[0]) / (beats.length - 1))).toFixed(1) : null, beats, downbeats: beats.filter((_, i) => i % 4 === 0), energy: energy.map((e) => +(e / mx).toFixed(3)), fps };
}

export function writeGrid(dir, grid) { mkdirSync(join(dir, "audio"), { recursive: true }); writeFileSync(join(dir, "audio", "beats.json"), JSON.stringify(grid)); return grid; }
