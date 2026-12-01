// Built-in shot: a real recorded clip (Playwright capture, VHS terminal, Blender hero) played frame-exact,
// with an optional slow push and a macro zoom toward a logged cursor position.
export const meta = { id: "video-shot", shutterSamples: 1 };
let v, wrap, cursor = null, opts;
export async function mount(ctx) {
  opts = ctx.shot.params || {};
  const src = ctx.shot.clip || ctx.data?.__clip;
  wrap = document.createElement("div"); wrap.style.cssText = "position:absolute;inset:0;overflow:hidden;background:var(--bg,#000)";
  v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.dataset.lfManual = "1";
  v.src = ctx.asset(src); v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:50% 50%";
  wrap.appendChild(v); ctx.container.appendChild(wrap);
  await new Promise((r) => (v.readyState >= 2 ? r() : v.addEventListener("loadeddata", r, { once: true })));
  const log = src.replace(/\.[a-z0-9]+$/i, ".cursor.json");
  try { cursor = await (await fetch(ctx.asset(log))).json(); } catch { cursor = null; }
  wrap.__ctx = ctx;
}
export async function render(state) {
  const ctx = wrap.__ctx, local = state.shotTime + (opts.offset || 0);
  await ctx.seekVideo(v, Math.max(0, Math.min(local, (v.duration || 1e9) - 0.001)));
  let scale = 1 + (opts.push ?? 0.03) * state.shotProgress, ox = 50, oy = 50;
  if (cursor?.events?.length && opts.macro) { // ease toward the cursor around clicks
    const ev = cursor.events.filter((e) => e.t <= local).at(-1);
    if (ev) { const k = Math.max(0, 1 - Math.abs(local - ev.t) / 1.2); scale *= 1 + opts.macro * k; ox = (ev.x / cursor.width) * 100; oy = (ev.y / cursor.height) * 100; }
  }
  v.style.transformOrigin = `${ox}% ${oy}%`; v.style.transform = `scale(${scale.toFixed(4)})`;
}
export async function unmount() { v?.remove(); wrap?.remove(); }
