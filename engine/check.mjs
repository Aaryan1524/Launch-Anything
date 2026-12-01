// Checks that fail loudly. Each finding names the failure it prevents and the fix.
//   checkFilm(dir, stages) → { fails, warns }    stages: spec, voice, timing, render, audio, final
import { readFileSync, existsSync } from "node:fs";
import { join, resolve as rp } from "node:path";
import { spawnSync } from "node:child_process";
import { resolveFilm } from "./resolve.mjs";
import { loudness } from "./master.mjs";

const SLOP = ["revolutioniz", "game-chang", "game chang", "unleash", "supercharg", "seamless", "cutting-edge", "cutting edge", "next-level", "next level",
  "harness the power", "fast-paced world", "elevate your", "unlock the power", "skyrocket", "10x your", "magic", "effortless", "blazing fast", "world-class", "state-of-the-art"];
const words = (s) => String(s || "").replace(/\*/g, "").trim().split(/\s+/).filter(Boolean);

export function checkSpec(film, brief = {}, voice = null) {
  const fails = [], warns = [];
  const F = (what, fix) => fails.push({ what, fix }), Wn = (what, fix) => warns.push({ what, fix });
  let res;
  try { res = resolveFilm(film, voice); } catch (e) { F(`film.json does not resolve: ${e.message}`, "fix the time expression or element named in the message"); return { fails, warns }; }
  const texts = [];
  for (const s of film.shots || []) for (const [bi, b] of (s.beats || []).entries()) {
    const id = b.id || `${s.id}.b${bi + 1}`;
    const caps = [b.caption, ...(b.elements || []).filter((e) => e.type === "caption").map((e) => e.text)].filter(Boolean);
    const titles = [...(Array.isArray(b.title) ? b.title : b.title ? [b.title] : []), ...(b.elements || []).filter((e) => e.type === "title").flatMap((e) => e.lines.map((l) => (typeof l === "string" ? l : l.text)))];
    for (const c of caps) {
      const n = words(c).length;
      if (n > 12) F(`${id}: caption has ${n} words ("${c}")`, "one idea per beat, ≤ 7 words; move the rest to the voice (failure #20)");
      else if (n > 8) Wn(`${id}: caption has ${n} words`, "aim for ≤ 7 words");
      if ((c.match(/\*/g) || []).length > 2) F(`${id}: more than one emphasis in "${c}"`, "one emphasised word per line, at most");
    }
    for (const t of titles) if (words(t).length > 9) F(`${id}: title line too long ("${t}")`, "≤ 7 words per title line; split into two lines");
    if (b.caption && b.title) Wn(`${id}: has both a title and a caption`, "one text slot per beat reads cleaner");
    if (b.claim && !(b.proof && existsSync(rp(film.__dir || ".", b.proof)))) F(`${id}: claim "${b.claim}" has no proof file`, "point `proof` at the file or command output that proves it, or cut the claim (failure #10)");
    texts.push([id, [...caps, ...titles, b.say || ""].join(" ")]);
  }
  for (const [id, t] of texts) {
    const low = t.toLowerCase();
    for (const s of SLOP) if (low.includes(s)) F(`${id}: slop phrase "${s}"`, "say what it does, concretely, in the product's own words");
    for (const x of brief.excluded || []) if (low.includes(String(x).toLowerCase())) F(`${id}: mentions excluded "${x}"`, "the interview excluded it; remove it (failure #11)");
  }
  // ---- watchability: a film is not a slide deck (failure #22: the EOAI cut was 6 of 12 beats text-only) ----
  const TEXT = new Set(["caption", "title", "kicker"]), SCENES = new Set(["tiles", "flow", "diff", "compare"]);
  const beatsFlat = [];
  for (const s of film.shots || []) for (const [bi, b] of (s.beats || []).entries()) {
    const els = [...(b.elements || []), ...(b.caption ? [{ type: "caption" }] : []), ...(b.title ? [{ type: "title" }] : [])];
    const bookend = els.length > 0 && els.every((e) => e.type === "wordmark" || e.type === "endcard");
    const textOnly = (s.source === "stage" || !s.source) && els.length > 0 && els.every((e) => TEXT.has(e.type)) && !(b.actions || []).length && !b.allowText;
    beatsFlat.push({ id: b.id || `${s.id}.b${bi + 1}`, b, els, bookend, textOnly });
  }
  const core = beatsFlat.filter((x) => !x.bookend);
  const nText = core.filter((x) => x.textOnly).length;
  if (core.length >= 4 && nText / core.length > 1 / 3) F(`${nText} of ${core.length} beats are text on paper`, "turn the idea into a picture: a scene (tiles, flow, diff, compare, counter), the real product, real output or code; text-only beats ≤ 1/3 (failure #22)");
  for (let i = 1; i < beatsFlat.length; i++) if (beatsFlat[i].textOnly && beatsFlat[i - 1].textOnly) F(`${beatsFlat[i - 1].id} → ${beatsFlat[i].id}: two text-only beats in a row`, "give one of them a picture, or merge them into one two-line title beat");
  const kinds = new Set(); for (const x of beatsFlat) for (const e of x.els) if (SCENES.has(e.type)) kinds.add(e.type);
  if (kinds.size > 3) F(`${kinds.size} scene types (${[...kinds].join(", ")})`, "at most 3 scene types per film; repeat the motif instead of adding new devices");
  const usesKit = beatsFlat.some((x) => x.els.some((e) => SCENES.has(e.type) || e.type === "counter"));
  if (usesKit && !film.motif) Wn("no `motif` declared", "name the one recurring visual idea (e.g. \"every run is a tile\") so every scene serves it");
  for (const x of beatsFlat) for (const e of x.els) {
    if (e.type === "terminal" && !(e.rows || []).some((r) => r.v || r.out) && !e.commandOnly) F(`${x.id}: terminal shows a command with no output`, "add the command's real output lines as rows, or set commandOnly: true if typing it is the point");
    // honesty: every number a scene shows is read from a repo file ($from) or carries a proof
    const needSrc = (o, k, label) => { if (typeof o[k] === "number" && !o[`${k}$src`] && !o.proof && !e.proof) F(`${x.id}: ${label} = ${o[k]} is typed in, not read from the repo`, `bind it: { "$from": "path/to/results.json", "$at": "a.b.c" } (failure #10)`); };
    if (e.type === "tiles") (e.rows || []).forEach((r, i) => needSrc(r, "value", `tiles row ${i + 1}`));
    if (e.type === "counter") needSrc(e, "value", "counter");
    if (e.type === "compare") (e.items || []).forEach((it, i) => ["value", "lo", "hi"].forEach((k) => it[k] != null && needSrc(it, k, `compare item ${i + 1} ${k}`)));
    // colour means something: roles only
    JSON.stringify(e, (k, v) => { if (k === "color" && typeof v === "string" && /^(#|rgb|hsl)/i.test(v)) F(`${x.id}: raw colour ${v}`, "use a palette role: accent, data1, data2, data3, good, bad, ink, muted"); return v; });
  }
  for (const x of beatsFlat) if (x.b.camera?.push > 0.04) Wn(`${x.id}: camera push ${x.b.camera.push} capped at 0.04`, "slow pushes read as cinema; fast ones read as slop");
  if (brief.length && res && res.meta.total > brief.length * 1.1 + 2) F(`film is ${res.meta.total}s; the brief asked for ${brief.length}s`, "cut a beat; tighten pads; one idea per beat");

  const total = res.meta.total, [lo, hi] = res.meta.target;
  if (total > res.meta.hardMax) F(`film is ${total}s, over the ${res.meta.format} limit of ${res.meta.hardMax}s`, "cut beats or switch format");
  else if (total > hi * 1.15 || total < lo * 0.7) Wn(`film is ${total}s; ${res.meta.format} target is ${lo}–${hi}s`, "trim or extend; estimates firm up after `lf voice`");
  if (!(film.shots || []).length) F("no shots", "add at least one shot with beats");
  return { fails, warns, res };
}

export function checkVoice(dir, film) {
  const fails = [], warns = [];
  if (film.voice === false) return { fails, warns };
  const vp = join(dir, "voice", "voice.json");
  if (!existsSync(vp)) { fails.push({ what: "no voice/voice.json", fix: "run `lf voice <dir>`" }); return { fails, warns }; }
  const V = JSON.parse(readFileSync(vp, "utf8")).lines;
  const draft = resolveFilm(film, null);
  for (const v of draft.voice) {
    const L = V[v.id];
    if (!L || L.text !== v.text) { fails.push({ what: `voice line ${v.id} is stale or missing`, fix: "run `lf voice` after editing a `say`" }); continue; }
    if (L.match == null) warns.push({ what: `${v.id}: not verified (Whisper unavailable)`, fix: "run scripts/setup.sh, then `lf voice`" });
    else if (L.match < 0.9) fails.push({ what: `${v.id}: heard "${L.heard}" for "${v.text}" (match ${L.match})`, fix: "respell the word in `say` (e.g. 'A.I.', 'V six'), or record voice/own/<id>.wav (failure #13)" });
  }
  return { fails, warns };
}

export function checkTiming(res) {
  // every caption is fully on screen while its line is spoken (failure #12)
  const fails = [], warns = [];
  // a terminal's output must arrive promptly and then stay readable (failure #23: EOAI terminals sat empty ~3 s)
  for (const s of res.shots) for (const e of s.elements) {
    if (e.type !== "terminal" || !(e.rows || []).length || e.commandOnly) continue;
    const first = Math.min(...e.rows.map((r) => r.t0));
    const shown = e.tOut - first, wait = first - e.tIn;
    if (wait > 2.2 && shown < (e.tOut - e.tIn) * 0.5) fails.push({ what: `terminal "${e.command.slice(0, 40)}" is empty for ${wait.toFixed(1)}s of ${(e.tOut - e.tIn).toFixed(1)}s`, fix: "shorten the command, set typed: false (already typed), or put rows at vo.start+0.6" });
    if (shown < 1.5) fails.push({ what: `terminal "${e.command.slice(0, 40)}" output is on screen only ${shown.toFixed(1)}s`, fix: "show output earlier or extend the beat (min)" });
  }
  for (const s of res.shots) for (const e of s.elements) {
    if (e.type !== "caption") continue;
    const b = res.beats.find((x) => x.t0 <= e.tIn + 0.06 && e.tIn < x.t1);
    const v = b && res.voice.find((x) => x.id === b.id);
    if (!v) continue;
    if (e.tIn + 0.5 > v.at + 0.8) fails.push({ what: `${b.id}: caption lands ${(e.tIn - v.at).toFixed(2)}s after the voice starts`, fix: "start the caption at vo.start-0.05 (the default)" });
    if (e.tOut < v.at + v.dur - 0.05) fails.push({ what: `${b.id}: caption leaves before the line ends`, fix: "let `until` default to end-0.3" });
  }
  return { fails, warns };
}

export function checkRender(dir, mode, reportFile = null) {
  const fails = [], warns = [];
  const p = reportFile || join(dir, "renders", `${mode}-report.json`);
  if (!existsSync(p)) { fails.push({ what: `no ${mode} render report`, fix: `run \`lf ${mode} <dir>\`` }); return { fails, warns }; }
  const r = JSON.parse(readFileSync(p, "utf8"));
  for (const e of r.errors) fails.push({ what: `page error: ${e}`, fix: "fix the shot's setup/preload/action, or the app itself" });
  for (const m of r.missing) fails.push({ what: `target not found: ${m}`, fix: "use a selector that exists at that moment (inspect the page), or text=<label>" });
  for (const m of r.invisible || []) fails.push({ what: `should be on screen but isn't: ${m}`, fix: "an overlay or page style is hiding it; open a still at that time" });
  for (const f of r.fonts) if (!/:loaded$/.test(f)) fails.push({ what: `font not loaded: ${f}`, fix: "check engine/assets/fonts and the system Times New Roman fallback" });
  return { fails, warns };
}

export function checkAudio(dir) {
  const fails = [], warns = [];
  const p = join(dir, "renders", "master-report.json");
  if (!existsSync(p)) { fails.push({ what: "not mastered", fix: "run `lf master <dir>`" }); return { fails, warns }; }
  const r = JSON.parse(readFileSync(p, "utf8"));
  if (r.silent) return { fails, warns };
  const L = loudness(r.out1x);
  if (!(Math.abs(L.I + 16) <= 1.0)) fails.push({ what: `loudness ${L.I} LUFS (target −16 ±1)`, fix: "re-run `lf master` (failure #15)" });
  if (!(L.peak <= -1.0)) fails.push({ what: `peak ${L.peak} dBFS (must be ≤ −1)`, fix: "re-run `lf master`" });
  return { fails, warns, L };
}

export function checkFinal(dir, res) {
  const fails = [], warns = [];
  const p = join(dir, "renders", "master-report.json");
  if (!existsSync(p)) return { fails: [{ what: "no deliverable", fix: "run `lf make <dir>`" }], warns };
  const r = JSON.parse(readFileSync(p, "utf8"));
  for (const f of [r.out1x, r.out2x]) {
    if (!existsSync(f)) { fails.push({ what: `missing ${f}`, fix: "re-run `lf master`" }); continue; }
    const q = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", f], { encoding: "utf8" });
    const dur = Number(q.stdout.trim());
    if (Math.abs(dur - res.meta.total) > 0.15) fails.push({ what: `${f} is ${dur}s, timeline is ${res.meta.total}s`, fix: "re-render the picture after the last voice change" });
  }
  return { fails, warns };
}

export function print(label, { fails, warns }) {
  for (const w of warns) console.log(`  WARN  ${label}: ${w.what}\n        fix: ${w.fix}`);
  for (const f of fails) console.log(`  FAIL  ${label}: ${f.what}\n        fix: ${f.fix}`);
  if (!fails.length) console.log(`  ok    ${label}${warns.length ? ` (${warns.length} warning${warns.length > 1 ? "s" : ""})` : ""}`);
  return fails.length;
}

export function selfTest() {
  // a deliberately broken film must fail; a clean one must pass
  const broken = { id: "t", format: "x", shots: [{ id: "a", source: "stage", beats: [
    { say: "We revolutionize everything.", caption: "This caption is far far far too long to read in one short beat on screen" },
    { caption: "An LRU cache", claim: "two verifiers passed", proof: "nope.json" },
    { at: 0, elements: [{ type: "caption", text: "x", at: "word:missing" }], say: "hello there" },
    { say: "Here is the result.", elements: [{ type: "tiles", rows: [{ label: "A", value: 69, of: 90, color: "#ff0000" }] }] },
    { say: "Run it.", elements: [{ type: "terminal", command: "pytest -q" }] }] }] };
  const clean = { id: "t", format: "x", shots: [{ id: "a", beats: [{ say: "It takes one command.", caption: "It takes one command." }] }] };
  const b = checkSpec(broken, { excluded: ["LRU cache"] });
  const c = checkSpec(clean, {});
  const want = ["slop", "words", "excluded", "proof", "text-only", "typed in", "raw colour", "no output"];
  const got = want.filter((k) => b.fails.some((f) => f.what.includes(k)));
  const ok = got.length === want.length && c.fails.length === 0;
  console.log(ok ? "self-test: ok (broken film fails on slop, length, excluded topic, unproven claim, text-only run, typed-in data, raw colour, empty terminal; clean film passes)" : `self-test: FAILED — caught ${got.join(", ")}; clean fails: ${c.fails.map((f) => f.what).join("; ")}`);
  return ok ? 0 : 1;
}
