// Built-in shot: a REAL terminal session recorded by `lf term` (the command was actually run; output and timing are real).
// The command is typed, then the output appears at its recorded times (optionally compressed, and the shot says so).
// film.json: { "module": "@builtin/terminal.mjs", "params": { "rec": "assets/audit.term.json", "title": "unslop",
//   "speed": auto (compress real time only as much as the shot needs), "anchor": "criticalErrorCount" (once the output is done,
//   scroll so the first line matching this is at the top, like a person scrolling up), "highlight": "regex" (tint matching lines) } }
import { clamp, stageBox } from "./_real.js";
export const meta = { id: "terminal", real: true };
let P, R, body, cmdEl, tStart, tOut, fs, maxLines, note;
const SGR = { 1: "font-weight:700", 2: "color:var(--ink2)", 31: "color:var(--accent)", 91: "color:var(--accent)", 32: "color:var(--data2, var(--ink))", 92: "color:var(--data2, var(--ink))", 33: "color:var(--data1, var(--accent))", 93: "color:var(--data1, var(--accent))", 36: "color:var(--ink2)", 90: "color:var(--ink2)" };
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
function toLines(text) { // ANSI → styled HTML lines; \r rewrites the current line like a real terminal
  const lines = [""]; let style = [];
  for (const part of text.split(/(\x1b\[[0-9;]*[A-Za-z])/)) {
    const m = part.match(/^\x1b\[([0-9;]*)m$/);
    if (m) { for (const c of (m[1] || "0").split(";").map(Number)) { if (c === 0 || c === 22 || c === 39) style = []; else if (SGR[c]) style = [...style.filter((x) => x.split(":")[0] !== SGR[c].split(":")[0]), SGR[c]]; } continue; }
    if (/^\x1b\[/.test(part)) continue;
    const segs = part.split("\n");
    segs.forEach((seg, i) => { if (i) lines.push(""); const cr = seg.lastIndexOf("\r"); if (cr >= 0) { lines[lines.length - 1] = ""; seg = seg.slice(cr + 1); } if (seg) lines[lines.length - 1] += style.length ? `<span style="${style.join(";")}">${esc(seg)}</span>` : esc(seg); });
  }
  return lines;
}
export async function mount(ctx) {
  P = ctx.shot.params || {};
  R = await (await fetch(ctx.asset(P.rec))).json();
  ctx.container.style.background = "var(--bg)";
  const box = stageBox(ctx, 0.04);
  fs = Math.round(P.fontSize || (ctx.width < ctx.height ? Math.max(20, box.w / 40) : Math.max(16, Math.min(box.w / 62, box.h / 22)))); // phone-legible in portrait
  const win = document.createElement("div");
  win.style.cssText = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;border-radius:12px;overflow:hidden;background:color-mix(in srgb, var(--ink) 5%, var(--bg));box-shadow:0 0 0 1px color-mix(in srgb, var(--ink) 14%, transparent), 0 40px 90px -40px rgba(0,0,0,.5)`;
  const bar = document.createElement("div"); bar.style.cssText = `height:${fs * 2}px;display:flex;align-items:center;gap:8px;padding:0 ${fs}px;border-bottom:1px solid color-mix(in srgb, var(--ink) 10%, transparent);font-family:var(--mono);font-size:${Math.round(fs * 0.7)}px;color:var(--ink2)`;
  bar.innerHTML = `<span style="width:11px;height:11px;border-radius:50%;background:color-mix(in srgb, var(--ink) 22%, transparent)"></span><span style="width:11px;height:11px;border-radius:50%;background:color-mix(in srgb, var(--ink) 22%, transparent)"></span><span style="width:11px;height:11px;border-radius:50%;background:color-mix(in srgb, var(--ink) 22%, transparent)"></span><span style="margin-left:10px">${esc(P.title || R.cwd.split("/").pop())}</span>`;
  note = document.createElement("span"); note.style.cssText = "margin-left:auto;opacity:.8"; bar.appendChild(note);
  body = document.createElement("div"); body.style.cssText = `padding:${fs}px ${fs * 1.2}px;font-family:var(--mono);font-size:${fs}px;line-height:1.45;color:var(--ink);white-space:pre-wrap;word-break:break-all`;
  cmdEl = document.createElement("div"); body.appendChild(cmdEl);
  win.append(bar, body); ctx.container.appendChild(win);
  maxLines = Math.floor((box.h - fs * 4) / (fs * 1.45)) - 1; body.style.height = `${box.h - fs * 2.2}px`; body.style.overflow = "hidden";
  // typing reads as human but never eats the shot: at most ~22% of it. Output time is real; if it can't land in the shot,
  // it is compressed (the title bar says "played N×"), never cut or invented.
  tStart = P.typeAt ?? 0.25; P.cps = P.cps || Math.max(26, R.cmd.length / (ctx.shot.duration * 0.22)); tOut = tStart + R.cmd.length / P.cps + 0.3;
  if (P.speed == null) { const room = Math.max(0.6, ctx.shot.duration * 0.62 - tOut); P.speed = Math.max(1, +(R.duration / room).toFixed(1)); }
  note.textContent = P.speed !== 1 ? `real output · played ${P.speed}×` : "real output";
  await document.fonts.ready;
}
export function render(state) {
  const t = state.shotTime, n = Math.floor(clamp((t - tStart) * (P.cps || 26), 0, R.cmd.length));
  const caret = Math.floor(t * 2) % 2 === 0 || t < tOut ? `<span style="background:var(--accent);color:var(--bg)">&nbsp;</span>` : "&nbsp;";
  const rt = (t - tOut) * (P.speed || 1); // recorded seconds elapsed
  const shown = rt < 0 ? "" : R.chunks.filter((c) => c.t <= rt).map((c) => c.data).join("");
  const outLines = rt < 0 ? [] : toLines(shown);
  const prompt = `<span style="color:var(--accent)">$</span> ${esc(R.cmd.slice(0, n))}`;
  const done = rt >= R.duration;
  const lines = [prompt + (rt < 0 ? caret : ""), ...outLines];
  if (done) lines.push(`<span style="color:var(--accent)">$</span> ${caret}`);
  const plain = (l) => l.replace(/<[^>]+>/g, "");
  let from = Math.max(0, lines.length - maxLines);
  if (P.anchor && done) { // ease up to the anchor line, the way a person scrolls back to the part that matters
    const ai = lines.findIndex((l) => plain(l).includes(P.anchor));
    if (ai >= 0) { const tDone = tOut + R.duration / (P.speed || 1), k = clamp((t - tDone - 0.25) / 0.6); from = Math.round(from + (Math.min(ai, from) - from) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); }
  }
  const hl = P.highlight ? new RegExp(P.highlight) : null;
  body.innerHTML = lines.slice(from, from + maxLines).map((l) => `<div${hl && hl.test(plain(l)) ? ' style="background:color-mix(in srgb, var(--accent) 16%, transparent)"' : ""}>${l || "&nbsp;"}</div>`).join("");
}
export async function unmount() {}
