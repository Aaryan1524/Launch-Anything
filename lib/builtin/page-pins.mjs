// Built-in shot: the REAL page, with pins on REAL elements. The camera eases onto each marked element, outlines it,
// and labels it with the finding recorded at capture time (marks.json; every mark names its source file).
// film.json: { "module": "@builtin/page-pins.mjs", "params": { "source": "assets/slop.png" | "assets/slop.mp4",
//   "pins": [ { "mark": "broken-img", "at": "word:image" }, ... ], "zoom": 2.2, "counter": true } }
import { clamp, ease, shotTime, media, stageBox } from "./_real.js";
export const meta = { id: "page-pins", real: true };
let P, M, cam, page, pins, box, fit, label, outline, counter, ctxRef;
export async function mount(ctx) {
  ctxRef = ctx; P = ctx.shot.params || {};
  if (!P.source) throw new Error("page-pins: params.source (a captured page) is required");
  const marksUrl = P.marks || P.source.replace(/\.[a-z0-9]+$/i, ".marks.json");
  M = await (await fetch(ctx.asset(marksUrl))).json();
  page = await media(ctx, P.source);
  box = stageBox(ctx, 0.04);
  fit = Math.min(box.w / M.width, box.h / M.height); // page CSS px → screen px at overview
  ctx.container.style.background = "var(--bg)";
  cam = document.createElement("div"); cam.style.cssText = `position:absolute;left:0;top:0;width:${M.width}px;height:${M.height}px;transform-origin:0 0`;
  page.el.style.width = `${M.width}px`; page.el.style.height = `${M.height}px`; page.el.style.borderRadius = "6px";
  page.el.style.boxShadow = "0 30px 80px -30px rgba(0,0,0,.45), 0 0 0 1px var(--data3, rgba(0,0,0,.12))";
  cam.appendChild(page.el);
  outline = document.createElement("div"); outline.style.cssText = "position:absolute;border:3px solid var(--accent);border-radius:6px;opacity:0;pointer-events:none";
  cam.appendChild(outline);
  const view = document.createElement("div"); view.style.cssText = "position:absolute;inset:0;overflow:hidden"; view.appendChild(cam); ctx.container.appendChild(view);
  const fs = Math.round(Math.max(18, Math.min(ctx.width, ctx.height) * 0.028));
  label = document.createElement("div");
  label.style.cssText = `position:absolute;max-width:${Math.round(box.w * (ctx.width < ctx.height ? 0.82 : 0.42))}px;padding:${fs * 0.55}px ${fs * 0.75}px;background:var(--bg);color:var(--ink);font-family:var(--text);font-size:${fs}px;line-height:1.25;border-left:4px solid var(--accent);box-shadow:0 14px 40px -18px rgba(0,0,0,.5);opacity:0;z-index:3`;
  ctx.container.appendChild(label);
  counter = document.createElement("div");
  counter.style.cssText = `position:absolute;left:${box.x}px;top:${box.y - fs * 0.2}px;font-family:var(--mono);font-size:${Math.round(fs * 0.72)}px;color:var(--ink2);letter-spacing:.06em;opacity:0;z-index:3;background:var(--bg);padding:4px 10px;border-radius:4px`;
  if (P.counter !== false) ctx.container.appendChild(counter);
  const list = P.pins || M.marks.map((m) => ({ mark: m.id }));
  const span = ctx.shot.duration;
  pins = list.map((p, i) => {
    const m = M.marks.find((x) => x.id === p.mark); if (!m) throw new Error(`page-pins: no mark "${p.mark}" in ${marksUrl}`);
    return { m, t: shotTime(ctx, p.at, 0.6 + (i * (span - 1.2)) / Math.max(1, list.length)), text: m.label };
  }).sort((a, b) => a.t - b.t);
  await document.fonts.ready;
}
const rectAt = (m, t) => { const tr = m.track; if (tr.length === 1 || t <= tr[0].t) return tr[0]; for (let i = 1; i < tr.length; i++) if (tr[i].t >= t) { const a = tr[i - 1], b = tr[i], k = (t - a.t) / Math.max(1e-6, b.t - a.t); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k }; } return tr[tr.length - 1]; };
function poseFor(r) { // screen scale + offset that frames rect r (page px) in the content box, leaving room for the label
  if (!r) { const s = fit; return { s, x: box.x + (box.w - M.width * s) / 2, y: box.y + (box.h - M.height * s) / 2 }; }
  // on a pin the page always fills the frame (cover), so a landscape page in a 9:16 frame doesn't leave half of it empty
  const cover = Math.max(ctxRef.width / M.width, ctxRef.height / M.height), zMax = Math.max(cover * 1.5, (P.zoom ?? 2.2) * fit);
  const s = clamp(Math.min(box.w * 0.55 / (r.w + 40), box.h * 0.6 / (r.h + 40)), cover, zMax);
  const portrait = ctxRef.width < ctxRef.height, cx = r.x + r.w / 2, cy = r.y + r.h / 2, tx = box.x + box.w * (portrait ? 0.5 : 0.38), ty = box.y + box.h * 0.55;
  let x = tx - cx * s, y = ty - cy * s; // keep the page covering the box where possible
  // zoomed past the frame, the page bleeds to the frame edges (no dark band); past the content box it covers the box;
  // smaller than the box (overview), it is centred in it
  const pw = M.width * s, ph = M.height * s, FW = ctxRef.width, FH = ctxRef.height;
  x = pw >= FW ? clamp(x, FW - pw, 0) : pw >= box.w ? clamp(x, box.x + box.w - pw, box.x) : box.x + (box.w - pw) / 2;
  y = ph >= FH ? clamp(y, FH - ph, 0) : ph >= box.h ? clamp(y, box.y + box.h - ph, box.y) : box.y + (box.h - ph) / 2;
  return { s, x, y };
}
export async function render(state) {
  const t = state.shotTime;
  if (page.isVid) await page.seek(t * (P.rate || 1) + (P.offset || 0));
  const vt = t * (P.rate || 1) + (P.offset || 0);
  let i = -1; for (let k = 0; k < pins.length; k++) if (t >= pins[k].t - 0.35) i = k;
  const prev = i <= 0 ? poseFor(null) : poseFor(rectAt(pins[i - 1].m, vt)), cur = i < 0 ? poseFor(null) : poseFor(rectAt(pins[i].m, vt));
  const k = i < 0 ? 1 : ease((t - (pins[i].t - 0.35)) / 0.75);
  const pose = { s: prev.s + (cur.s - prev.s) * k, x: prev.x + (cur.x - prev.x) * k, y: prev.y + (cur.y - prev.y) * k };
  cam.style.transform = `translate(${pose.x.toFixed(2)}px,${pose.y.toFixed(2)}px) scale(${pose.s.toFixed(4)})`;
  if (i >= 0) {
    const r = rectAt(pins[i].m, vt), on = clamp((t - pins[i].t + 0.05) / 0.25);
    const pad = 8 / pose.s * fit;
    Object.assign(outline.style, { left: `${r.x - pad}px`, top: `${r.y - pad}px`, width: `${r.w + 2 * pad}px`, height: `${r.h + 2 * pad}px`, borderWidth: `${(3 / pose.s).toFixed(3)}px`, opacity: String(on) });
    label.textContent = pins[i].text;
    const sx = pose.x + (r.x + r.w) * pose.s, sy = pose.y + r.y * pose.s, lw = label.offsetWidth, lh = label.offsetHeight, g = 22;
    // the label sits above the element (or below if there's no room), so it never covers the page around it
    const left = pose.x + r.x * pose.s, top = sy, bottom = pose.y + (r.y + r.h) * pose.s;
    const lx = clamp(left, box.x, box.x + box.w - lw);
    const ly = top - g - lh >= box.y + 40 ? top - g - lh : clamp(bottom + g, box.y, box.y + box.h - lh);
    Object.assign(label.style, { left: `${lx}px`, top: `${ly}px`, opacity: String(on), transform: `translateY(${((1 - on) * 10).toFixed(1)}px)` });
    counter.textContent = `${String(i + 1).padStart(2, "0")} / ${String(pins.length).padStart(2, "0")}`; counter.style.opacity = String(on);
  } else { outline.style.opacity = "0"; label.style.opacity = "0"; counter.style.opacity = "0"; }
}
export async function unmount() {}
