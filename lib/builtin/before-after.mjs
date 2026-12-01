// Built-in shot: two REAL states of the same thing (captured pages, screenshots, clips), one wiping into the other,
// with optional numbers read from data.json by path (never typed in).
// film.json: { "module": "@builtin/before-after.mjs", "params": { "before": { "src": "assets/slop.png", "label": "Before" },
//   "after": { "src": "assets/clean.png", "label": "After" }, "at": "word:after", "dur": 0.9,
//   "stats": [ { "label": "critical failures", "before": "audit.slop_critical", "after": "audit.clean_critical" } ] } }
import { clamp, ease, shotTime, dataAt, media, stageBox } from "./_real.js";
export const meta = { id: "before-after", real: true };
let P, A, B, clip, divider, tags, stats, tWipe, dur, area;
export async function mount(ctx) {
  P = ctx.shot.params || {};
  if (!P.before?.src || !P.after?.src) throw new Error("before-after: params.before.src and params.after.src (real captures) are required");
  ctx.container.style.background = "var(--bg)";
  const fs = Math.round(Math.max(18, Math.min(ctx.width, ctx.height) * 0.026));
  const box = stageBox(ctx, 0.04), statsH = P.stats?.length ? fs * 4.2 : 0;
  A = await media(ctx, P.before.src); B = await media(ctx, P.after.src);
  // portrait with landscape captures: stack the two states (before above, after below) instead of one small wipe frame
  const stack = ctx.width < ctx.height && A.w > A.h;
  const s = stack ? Math.min(box.w / A.w, (box.h - statsH - fs * 4.6) / (2 * A.h)) : Math.min(box.w / A.w, (box.h - statsH - fs * 2.2) / A.h), w = A.w * s, h = A.h * s;
  area = { x: box.x + (box.w - w) / 2, y: box.y + fs * 2.2, w, h };
  if (stack) return mountStack(ctx, box, fs, w, h, statsH);
  const frame = document.createElement("div"); frame.style.cssText = `position:absolute;left:${area.x}px;top:${area.y}px;width:${w}px;height:${h}px;overflow:hidden;border-radius:8px;box-shadow:0 30px 80px -30px rgba(0,0,0,.45), 0 0 0 1px var(--data3, rgba(0,0,0,.12))`;
  for (const m of [A, B]) { m.el.style.width = `${w}px`; m.el.style.height = `${h}px`; m.el.style.objectFit = "cover"; }
  clip = document.createElement("div"); clip.style.cssText = `position:absolute;inset:0;overflow:hidden;clip-path:inset(0 100% 0 0)`; clip.appendChild(B.el);
  divider = document.createElement("div"); divider.style.cssText = `position:absolute;top:0;bottom:0;width:4px;margin-left:-2px;background:var(--accent);opacity:0`;
  frame.append(A.el, clip, divider); ctx.container.appendChild(frame);
  tags = [P.before.label || "Before", P.after.label || "After"].map((txt, i) => { const d = document.createElement("div"); d.textContent = txt;
    d.style.cssText = `position:absolute;top:${box.y}px;${i ? `right:${ctx.width - area.x - w}px` : `left:${area.x}px`};font-family:var(--mono);font-size:${Math.round(fs * 0.8)}px;letter-spacing:.08em;text-transform:uppercase;color:${i ? "var(--accent)" : "var(--ink2)"}`; ctx.container.appendChild(d); return d; });
  stats = (P.stats || []).map((st, i) => { const d = document.createElement("div"); const b = dataAt(ctx, st.before), a = dataAt(ctx, st.after);
    // the payoff number is the biggest thing under the frame
    d.innerHTML = `<span style="color:var(--ink2);margin-right:14px">${st.label}</span><b style="font-family:var(--display);font-size:${Math.round(fs * 2.6)}px;letter-spacing:-0.03em">${b}</b><span class="lfa" style="color:var(--accent);font-family:var(--display);font-weight:700;font-size:${Math.round(fs * 2.6)}px;letter-spacing:-0.03em">&thinsp;→&thinsp;${a}</span>`;
    d.style.cssText = `position:absolute;left:${area.x + i * (w / Math.max(1, P.stats.length))}px;top:${area.y + h + fs * 0.5}px;font-family:var(--text);font-size:${Math.round(fs * 1.1)}px;color:var(--ink);display:flex;align-items:baseline;gap:4px`;
    ctx.container.appendChild(d); return d.querySelector(".lfa"); });
  tWipe = shotTime(ctx, P.at, ctx.shot.duration * 0.42); dur = P.dur ?? 0.9;
  await document.fonts.ready;
}
let stacked = null;
function mountStack(ctx, box, fs, w, h, statsH) {
  const mk = (m, y, txt, accent) => { const f = document.createElement("div"); f.style.cssText = `position:absolute;left:${area.x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden;border-radius:8px;box-shadow:0 0 0 1px var(--data3, rgba(0,0,0,.12))`;
    m.el.style.width = `${w}px`; m.el.style.height = `${h}px`; f.appendChild(m.el); ctx.container.appendChild(f);
    const t = document.createElement("div"); t.textContent = txt; t.style.cssText = `position:absolute;left:${area.x}px;top:${y - fs * 1.6}px;font-family:var(--mono);font-size:${Math.round(fs * 0.8)}px;letter-spacing:.08em;text-transform:uppercase;color:${accent ? "var(--accent)" : "var(--ink2)"}`; ctx.container.appendChild(t); return [f, t]; };
  const y1 = area.y, y2 = area.y + h + fs * 2.4;
  const [, t1] = mk(A, y1, P.before.label || "Before", false), [f2, t2] = mk(B, y2, P.after.label || "After", true);
  tags = [t1, t2]; clip = f2; divider = document.createElement("div");
  stats = (P.stats || []).map((st) => { const d = document.createElement("div"); const b = dataAt(ctx, st.before), a = dataAt(ctx, st.after);
    d.innerHTML = `<span style="color:var(--ink2);margin-right:14px">${st.label}</span><b style="font-family:var(--display);font-size:${Math.round(fs * 2.6)}px">${b}</b><span class="lfa" style="color:var(--accent);font-family:var(--display);font-weight:700;font-size:${Math.round(fs * 2.6)}px">&thinsp;→&thinsp;${a}</span>`;
    d.style.cssText = `position:absolute;left:${area.x}px;top:${y2 + h + fs * 0.6}px;font-family:var(--text);font-size:${Math.round(fs * 1.1)}px;color:var(--ink);display:flex;align-items:baseline`; ctx.container.appendChild(d); return d.querySelector(".lfa"); });
  stacked = true; tWipe = shotTime(ctx, P.at, ctx.shot.duration * 0.42); dur = P.dur ?? 0.9;
  return document.fonts.ready;
}
export async function render(state) {
  if (stacked) { const t = state.shotTime; await A.seek(t); await B.seek(t); const p = ease((t - tWipe) / dur);
    clip.style.clipPath = `inset(0 ${(100 - p * 100).toFixed(3)}% 0 0)`; tags[1].style.opacity = String(clamp((t - tWipe) / 0.3));
    for (const s of stats) s.style.opacity = String(clamp((t - tWipe - dur * 0.6) / 0.35)); return; }
  const t = state.shotTime; await A.seek(t); await B.seek(t);
  const p = ease((t - tWipe) / dur);
  clip.style.clipPath = `inset(0 ${(100 - p * 100).toFixed(3)}% 0 0)`;
  divider.style.left = `${(p * 100).toFixed(3)}%`; divider.style.opacity = String(p > 0 && p < 1 ? 1 : 0);
  tags[1].style.opacity = String(clamp((t - tWipe) / 0.3)); tags[0].style.opacity = String(1 - 0.5 * p);
  for (const s of stats) s.style.opacity = String(clamp((t - tWipe - dur * 0.6) / 0.35));
}
export async function unmount() {}
