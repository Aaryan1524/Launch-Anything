// shared helpers for the built-in real-footage shots
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9]+/g, "");
// a time in shot seconds from: a number, "word:<w>" (spoken word start) or "cue:<beat>.<name>"
export function shotTime(ctx, at, fallback) {
  if (typeof at === "number") return at;
  if (typeof at === "string" && at.startsWith("word:")) { const w = ctx.words.find((x) => (x.n ?? norm(x.w)) === norm(at.slice(5))); if (w) return w.t0 - ctx.shot.t0; }
  if (typeof at === "string" && at.startsWith("cue:")) { const [b, n] = at.slice(4).split("."); const t = ctx.cues?.[b]?.[n]; if (t != null) return t - ctx.shot.t0; }
  return fallback;
}
// a number from data.json by dotted path; throws (→ render error → gate failure) rather than show a number that isn't there
export function dataAt(ctx, path) {
  const v = String(path).split(".").reduce((o, k) => (o == null ? o : o[k]), ctx.data);
  if (v == null) throw new Error(`data.json has no "${path}": real shots only show recorded values`);
  return v;
}
// an image or a video, fitted (contain) into a box; returns { el, w, h, seek(t) }
export async function media(ctx, src) {
  const isVid = /\.(mp4|webm|mov)$/i.test(src);
  const el = document.createElement(isVid ? "video" : "img"); el.src = ctx.asset(src); el.style.cssText = "position:absolute;left:0;top:0;display:block";
  if (isVid) { el.muted = true; el.preload = "auto"; el.dataset.lfManual = "1"; await new Promise((r) => (el.readyState >= 2 ? r() : el.addEventListener("loadeddata", r, { once: true }))); }
  else await el.decode();
  const w = isVid ? el.videoWidth : el.naturalWidth, h = isVid ? el.videoHeight : el.naturalHeight;
  return { el, w, h, isVid, seek: (t) => (isVid ? ctx.seekVideo(el, clamp(t, 0, (el.duration || 1e9) - 0.001)) : null) };
}
// the content box: the safe area minus a margin
export function stageBox(ctx, margin = 0.05) {
  const s = ctx.safeZone, m = Math.min(ctx.width, ctx.height) * margin;
  return { x: s.left + m, y: s.top + m, w: ctx.width - s.left - s.right - 2 * m, h: ctx.height - s.top - s.bottom - 2 * m };
}
