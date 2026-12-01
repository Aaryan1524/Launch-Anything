// film.json + voice/voice.json  →  film.resolved.json
// One timeline for picture AND sound. Every beat's length comes from its measured voice line, so a caption
// can never appear before its words are spoken or outlive them by accident (failure #12 in .skill-forge).
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join, resolve as rp, isAbsolute } from "node:path";
import { preset } from "./presets.mjs";

const WPS = 2.55; // estimated words per second for Kokoro af_heart at 0.95, used before voice exists
const r3 = (x) => Math.round(x * 1000) / 1000;

export function estimateDur(text) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  const pauses = (String(text).match(/[,.;:?!—]/g) || []).length;
  return r3(words / WPS + pauses * 0.12 + 0.15);
}

// numbers as spoken: Whisper writes "19" where the script says "nineteen"; compare both as words
const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
export function spellNumber(n) {
  n = Math.floor(n); if (n < 20) return ONES[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + spellNumber(n % 100) : "");
  if (n < 1e6) return spellNumber(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? " " + spellNumber(n % 1000) : ""); return String(n);
}
export function norm(w) { const s = String(w).toLowerCase().replace(/(\d),(\d)/g, "$1$2").replace(/[^a-z0-9]+/g, ""); return /^\d+$/.test(s) ? spellNumber(Number(s)).replace(/ /g, "") : s; }

// Time grammar (seconds, relative to the beat):  12 | 0.4
//   "vo.start" | "vo.end" | "word:compressor" (start of that spoken word) | "end" (beat end), each optionally ±n:
//   "word:fan-0.1", "vo.end+0.3", "end-0.5". Absolute: "shot.end", "film.end" (for `until` only).
function parseAt(expr, ctx, allowEnd) {
  if (expr == null) return null;
  if (typeof expr === "number") return ctx.beatStart + expr;
  const m = String(expr).trim().match(/^(vo\.start|vo\.end|end|shot\.end|film\.end|word:([^+\-\s]+?))\s*([+\-]\s*[\d.]+)?$/);
  if (!m) throw new Error(`beat "${ctx.id}": cannot read time "${expr}". Use a number, vo.start, vo.end, word:<w>, end, ±n`);
  const off = m[3] ? Number(m[3].replace(/\s/g, "")) : 0;
  let base;
  if (m[1] === "vo.start") base = ctx.voStart ?? ctx.beatStart;
  else if (m[1] === "vo.end") base = ctx.voEnd ?? ctx.beatStart;
  else if (m[1].startsWith("word:")) {
    const [wRaw, occ] = m[2].split("#");
    const want = norm(wRaw), nth = Number(occ || 0);
    const words = ctx.words || [];
    let hit = null;
    // first occurrence by default; "word:great#2" for the second. Never consumed, so a pin and an action can share a word.
    { let c = 0; for (let i = 0; i < words.length; i++) if (norm(words[i][0]) === want && ++c === (nth || 1)) { hit = i; break; } }
    if (hit == null) {
      if (!words.length) base = (ctx.voStart ?? ctx.beatStart + 0.15) + (ctx.estimateWord ? ctx.estimateWord(want) : 0); // no measured words yet: estimate by position
      else throw new Error(`beat "${ctx.id}": word "${m[2]}" is not in the spoken line. Heard: ${words.map((w) => w[0]).join(" ")}`);
    } else base = ctx.voStart + words[hit][1];
  } else {
    if (!allowEnd) return { deferred: expr };
    base = m[1] === "end" ? ctx.beatEnd : m[1] === "shot.end" ? ctx.shotEnd : ctx.filmEnd;
    if (base == null) return { deferred: expr };
  }
  return base + off;
}

// ---- real-data binding: {"$from": "path/to.json", "$at": "a.b.\"key-with-dash\".c", "$scale": 90, "$round": 0}
// is replaced by the number in that file, and "<field>$src" records where it came from (checked by lf check spec).
function readPath(obj, path) {
  const segs = []; let cur = "", q = false;
  for (const ch of String(path)) { if (ch === '"') { q = !q; continue; } if (ch === "." && !q) { if (cur) segs.push(cur); cur = ""; continue; } cur += ch; }
  if (cur) segs.push(cur);
  let v = obj; for (const sg of segs) { const m = sg.match(/^(.*?)\[(\d+)\]$/); if (m) { if (m[1]) v = v?.[m[1]]; v = v?.[Number(m[2])]; } else v = v?.[sg]; }
  return v;
}
export function bindData(node, baseDir, prov, where = "") {
  if (Array.isArray(node)) return node.map((x, i) => bindData(x, baseDir, prov, `${where}[${i}]`));
  if (!node || typeof node !== "object") return node;
  if ("$from" in node) {
    const file = isAbsolute(node.$from) ? node.$from : rp(baseDir || ".", node.$from);
    if (!existsSync(file)) throw new Error(`${where}: data file not found: ${node.$from}`);
    const data = file.endsWith(".json") ? JSON.parse(readFileSync(file, "utf8")) : null;
    let v = data == null ? null : readPath(data, node.$at || "");
    if (typeof v !== "number") throw new Error(`${where}: ${node.$from} → ${node.$at} is not a number (got ${JSON.stringify(v)?.slice(0, 60)})`);
    if (node.$scale != null) v *= node.$scale;
    if (node.$round != null) v = Number(v.toFixed(node.$round));
    prov.push({ where, file: node.$from, at: node.$at, value: v });
    return { __bound: true, v, src: `${node.$from}#${node.$at}` };
  }
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    const b = bindData(v, baseDir, prov, `${where}.${k}`);
    if (b && b.__bound) { out[k] = b.v; out[`${k}$src`] = b.src; } else out[k] = b;
  }
  return out;
}

// scene-kit elements carry their own times (node.at, tokens[].at, fillAt, typeAt, …): resolve them all, beat-relative
const KIT = new Set(["tiles", "flow", "diff", "counter", "compare", "stamp"]);
const TIME_KEYS = new Set(["at", "arrive", "fillAt", "typeAt", "lockedAt", "countAt", "growAt"]);
function walkTimes(obj, ctx, allowEnd, top = true) {
  if (Array.isArray(obj)) { obj.forEach((x) => walkTimes(x, ctx, allowEnd, false)); return; }
  if (!obj || typeof obj !== "object") return;
  for (const [k, v] of Object.entries(obj)) {
    if (top && (k === "at" || k === "until" || k === "tIn" || k === "tOut")) continue;
    if (TIME_KEYS.has(k) && !allowEnd && (typeof v === "number" || typeof v === "string")) obj[k] = parseAt(v, ctx, allowEnd); // pass 1 only: pass 2 must not re-offset numbers
    else if (TIME_KEYS.has(k) && v && typeof v === "object" && "deferred" in v) obj[k] = parseAt(v.deferred, ctx, allowEnd);
    else if (typeof v === "object") walkTimes(v, ctx, allowEnd, false);
  }
}
function maxTime(obj, acc = { m: 0 }) {
  if (Array.isArray(obj)) obj.forEach((x) => maxTime(x, acc));
  else if (obj && typeof obj === "object") for (const [k, v] of Object.entries(obj)) {
    if (TIME_KEYS.has(k) && typeof v === "number") acc.m = Math.max(acc.m, v + (obj.dur ?? obj.fillDur ?? obj.typeDur ?? obj.countDur ?? obj.growDur ?? 0));
    else if (typeof v === "object") maxTime(v, acc);
  }
  return acc.m;
}

const ELEMENT_DEFAULTS = {
  tiles: {}, flow: {}, diff: {}, counter: {}, compare: {}, stamp: {},
  caption: { slot: "low" },
  title: {},
  kicker: {},
  wordmark: { size: 128 },
  terminal: { scale: 1.2, pos: "center" },
  endcard: {},
  image: { fit: "contain" },
  code: {},
  pin: { dx: 70, dy: -78 },
  stream: {},
};

export function resolveFilm(filmIn, voiceData = null, baseDir = filmIn.__dir || ".", grid = null) {
  const provenance = [];
  const film = bindData(filmIn, baseDir, provenance, "film");
  const fmt = preset(film.format || "x");
  const lines = voiceData?.lines || {};
  const voiceOn = film.voice !== false;
  const out = {
    id: film.id, meta: { format: fmt.name, w: fmt.w, h: fmt.h, fps: fmt.fps, target: fmt.target, hardMax: fmt.hardMax, estimated: false },
    look: { preset: "editorial", theme: "light", grid: true, ...(film.look || {}) }, // accent comes from the palette unless the brand sets one
    brand: film.brand || {}, music: film.music === false ? false : { mood: "calm", key: "D", bpm: 92, ...(film.music || {}) },
    voice: [], shots: [], beats: [], provenance, motif: film.motif || null,
    version: film.version ?? ((film.shots || []).some((x) => x.module || x.renderer) ? 2 : 1), playbook: film.playbook || null, director: film.director || null,
    aspects: film.aspects || null, sfx: [], cues: {},
  };
  let t = 0;
  for (const [si, shot] of (film.shots || []).entries()) {
    const s = { id: shot.id || `shot${si + 1}`, source: shot.source || "stage", preload: shot.preload || null, setup: shot.setup || null,
      hide: shot.hide || [], sheet: shot.sheet ?? (!(shot.module || shot.clip) && (shot.source === "stage" || !shot.source)), cornerMark: shot.cornerMark ?? null,
      // v2 module shots own their transitions: no v1 paper dissolve or drawing sheet unless asked for
      coverIn: shot.coverIn ?? (si > 0 && !(shot.module || shot.clip)), coverOut: shot.coverOut ?? (si < film.shots.length - 1 && !(shot.module || shot.clip)), t0: r3(t), elements: [], actions: [], beats: [],
      module: shot.module || (shot.clip || shot.renderer === "blender" ? "@builtin/video-shot.mjs" : null), clip: shot.clip || (shot.renderer === "blender" ? `assets/blender-${shot.id || `shot${si + 1}`}.mp4` : null), params: shot.params || null, renderer: shot.renderer || null, script: shot.script || null, shutterSamples: Math.max(1, Math.min(8, shot.shutterSamples ?? 1)),
      wait: shot.wait || null, boot: shot.boot ?? null, preroll: shot.preroll ?? null, flattenBg: !!shot.flattenBg, covers: [], sheetWindows: [], cameras: [],
      fadeToBlack: shot.fadeToBlack ?? (si === film.shots.length - 1) };
    let bt = t + (shot.lead ?? (si === 0 ? 0.3 : 0.45));
    for (const [bi, beat] of (shot.beats || []).entries()) {
      const id = beat.id || `${s.id}.b${bi + 1}`;
      const ctx = { id, beatStart: bt, wordCursor: {} };
      const say = voiceOn ? beat.say : null;
      if (say) {
        const vd = lines[id];
        const dur = vd?.dur ?? estimateDur(say);
        if (!vd) out.meta.estimated = true;
        ctx.voStart = bt + (beat.gap ?? 0.15);
        ctx.voEnd = ctx.voStart + dur;
        ctx.words = vd?.words || [];
        const sayWords = say.split(/\s+/).map(norm);
        ctx.estimateWord = (w) => { const i = sayWords.indexOf(w); return i < 0 ? 0 : (i / Math.max(1, sayWords.length)) * dur; };
        out.voice.push({ id, text: say, at: r3(ctx.voStart), dur: r3(dur), file: vd?.file || null });
      } else if (beat.say) {
        // voice off (boards, silent cuts): word cues still resolve, at the word's estimated place in the unspoken line.
        // voStart stays unset so v1 caption defaults and beat lengths are unchanged.
        const sayWords = beat.say.split(/\s+/).map(norm), dur = estimateDur(beat.say);
        ctx.estimateWord = (w) => { const i = sayWords.indexOf(w); return i < 0 ? 0 : (i / Math.max(1, sayWords.length)) * dur; };
      }
      // shorthands
      const els = [...(beat.elements || [])];
      if (beat.caption) els.push({ type: "caption", text: beat.caption, ...(beat.captionOpts || {}) });
      if (beat.title) els.push({ type: "title", lines: Array.isArray(beat.title) ? beat.title : [beat.title] });
      // pass 1: everything that doesn't depend on the beat's end
      const acts = (beat.actions || []).map((a) => ({ ...a, t: parseAt(a.at ?? 0, ctx, false) }));
      let need = 0;
      for (const a of acts) if (typeof a.t === "number") need = Math.max(need, a.t + (a.dur || 0) + 0.35 - bt);
      const pending = els.map((e) => {
        const type = e.type;
        if (!ELEMENT_DEFAULTS[type]) throw new Error(`beat "${id}": unknown element type "${type}"`);
        const el = { ...ELEMENT_DEFAULTS[type], ...e };
        const defaultIn = type === "caption" && ctx.voStart != null ? "vo.start-0.05" : 0.15;
        el.tIn = parseAt(el.at ?? defaultIn, ctx, false);
        if (type === "title") el.lines = el.lines.map((ln, i) => {
          const o = typeof ln === "string" ? { text: ln } : ln;
          return { ...o, tIn: parseAt(o.at ?? (el.at ?? 0.15), ctx, false) + (o.at == null ? i * 0.45 : 0) };
        });
        if (type === "terminal" && el.rows) el.rows = el.rows.map((row) => ({ ...row, t0: parseAt(row.at, ctx, false), t1: parseAt(row.done ?? row.at, ctx, false) }));
        if (KIT.has(type)) { walkTimes(el, ctx, false); need = Math.max(need, maxTime(el) + 0.5 - bt); }
        if (type === "terminal") {
          const c = String(el.command || "");
          el.typeStart = el.tIn + (el.typeDelay ?? 0.45);
          let acc = el.typeStart, seed = 7;
          const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
          el.typeTimes = [...c].map((ch, i) => { acc += 0.026 + rnd() * 0.028 + (c[i - 1] === " " ? 0.045 : 0); return r3(acc); });
          if (el.typed === false) el.typeTimes = [...c].map(() => r3(el.tIn + 0.05)); // already typed: the output is the point
          el.enter = r3((el.typeTimes.at(-1) ?? el.typeStart) + (el.typed === false ? 0.2 : 0.38));
          need = Math.max(need, el.enter + 0.4 - bt);
        }
        return el;
      });
      const spoken = say ? (beat.gap ?? 0.15) + (ctx.voEnd - ctx.voStart) + (beat.pad ?? 0.55) : 0;
      const dur = Math.max(beat.min ?? 1.6, spoken, need);
      ctx.beatEnd = bt + dur;
      // pass 2: ends
      for (const a of acts) if (typeof a.t !== "number") a.t = parseAt(a.t.deferred, ctx, true);
      for (const el of pending) {
        if (el.tIn && typeof el.tIn === "object") el.tIn = parseAt(el.tIn.deferred, ctx, true);
        if (el.dimAt != null) el.dimAt = r3(parseAt(el.dimAt, ctx, true));
        if (KIT.has(el.type)) walkTimes(el, ctx, true);
        const until = el.until ?? (el.type === "caption" ? "end-0.3" : "end");
        el.tOut = parseAt(until, ctx, true);
        s.elements.push(el);
      }
      for (const a of acts) s.actions.push({ ...a, t: r3(a.t), beat: id });
      // v2: sound-effect cues and named cue times (kinetic slams, cuts) — same time grammar as everything else
      for (const c of beat.sfx || []) out.sfx.push({ t: r3(parseAt(c.at ?? 0, ctx, true)), kind: c.kind || "click", gain: c.gain ?? 1, beat: id });
      if (beat.cues) { out.cues[id] = {}; for (const [name, ex] of Object.entries(beat.cues)) out.cues[id][name] = r3(parseAt(ex, ctx, true)); }
      // beat-level paper covers (e.g. an end card over a ghosted page) and drawing-sheet windows
      if (beat.cover) { const c = typeof beat.cover === "object" ? beat.cover : {}; s.covers.push({ level: c.level ?? 1, fade: c.fade, from: r3(parseAt(c.from ?? 0, ctx, true)), to: c.to == null ? null : r3(parseAt(c.to, ctx, true)) }); }
      if (beat.camera?.push) { s.cameras.push({ t0: r3(bt), t1: r3(ctx.beatEnd), push: Math.min(0.04, Math.max(0, beat.camera.push)) }); if (beat.camera.origin) s.cameraOrigin = beat.camera.origin; }
      if (beat.sheet) { const c = typeof beat.sheet === "object" ? beat.sheet : {}; s.sheetWindows.push({ from: r3(parseAt(c.from ?? 0, ctx, true)), to: c.to == null ? null : r3(parseAt(c.to, ctx, true)) }); }
      const b = { id, shot: s.id, t0: r3(bt), t1: r3(ctx.beatEnd), music: beat.music || null, accent: !!beat.accent, say: say || null };
      s.beats.push(b); out.beats.push(b);
      bt = ctx.beatEnd;
      // v2: with an external music grid, cuts move LATER (never earlier: speech is never clipped) onto a beat within 120 ms
      if (film.snap && grid && String(grid.source).startsWith("measured")) { const nb = (grid.beats || []).find((x) => x >= bt - 1e-6); if (nb != null && nb - bt <= 0.12) { b.t1 = r3(nb); bt = nb; } }
    }
    s.t1 = r3(bt + (shot.tail ?? 0.35));
    t = s.t1;
    out.shots.push(s);
  }
  out.meta.total = r3(t);
  // resolve shot.end / film.end leftovers
  for (const s of out.shots) {
    for (const el of s.elements) {
      for (const k of ["tIn", "tOut"]) if (el[k] && typeof el[k] === "object") {
        const e = String(el[k].deferred);
        el[k] = e.startsWith("shot.end") ? s.t1 + Number(e.slice(8) || 0) : e.startsWith("film.end") ? out.meta.total + Number(e.slice(8) || 0) : NaN;
      }
      el.tIn = r3(el.tIn); el.tOut = r3(el.tOut);
    }
  }
  return out;
}

// CLI: node resolve.mjs <film dir>
if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] || ".";
  const film = JSON.parse(readFileSync(join(dir, "film.json"), "utf8"));
  const vpath = join(dir, "voice", "voice.json");
  const voice = existsSync(vpath) ? JSON.parse(readFileSync(vpath, "utf8")) : null;
  film.__dir = dir;
  const gp = join(dir, "audio", "beats.json");
  const res = resolveFilm(film, voice, dir, existsSync(gp) ? JSON.parse(readFileSync(gp, "utf8")) : null);
  writeFileSync(join(dir, "film.resolved.json"), JSON.stringify(res, null, 1));
  console.log(`resolved ${res.id}: ${res.meta.total}s, ${res.shots.length} shots, ${res.beats.length} beats${res.meta.estimated ? " (voice durations ESTIMATED — run `lf voice` for real timing)" : ""}`);
}
