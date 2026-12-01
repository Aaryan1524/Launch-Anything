// the inventory: three numbers decode into place as each is spoken
import { wordAt, frameRng, ground, clamp } from "./_glass.js";
export const meta = { id: "03_inventory", requiresWebGL: true };
let M, bg, cols = [];
export async function mount(ctx) {
  M = await ctx.lib("motion"); bg = await ground(ctx, 0.01);
  const W = ctx.width, H = ctx.height, s = ctx.safeZone, portrait = ctx.aspect < 1, c = ctx.data.counts;
  const items = [[c.scripts, "scripts", /^seven/, 0.2], [c.references, "references", /^nineteen/, 1.2], [c.suites, "test suites", /^eleven/, 2.3]];
  const big = Math.round(portrait ? (H - ctx.safeZone.top - ctx.safeZone.bottom) * 0.17 : H * 0.3), lab = Math.round(portrait ? W * 0.045 : W * 0.02);
  items.forEach(([n, name, re, fb], i) => {
    // portrait: three rows spread over the safe area (9:16 keeps the bottom 420 px for platform UI)
    const avail = H - s.top - s.bottom, x = portrait ? s.left + W * 0.08 : W * (0.07 + i * 0.31), y = portrait ? s.top + avail * (0.04 + i * 0.33) : H * 0.3;
    const el = document.createElement("div"); el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${portrait ? W * 0.8 : W * 0.27}px;border-top:1px solid var(--data3);padding-top:${lab * 0.8}px`;
    const num = document.createElement("div"); num.textContent = String(n).padStart(2, "0");
    num.style.cssText = `font-family:var(--mono);font-weight:500;font-size:${big}px;line-height:1;letter-spacing:-0.05em;color:var(--ink)`;
    const l = document.createElement("div"); l.textContent = name; l.style.cssText = `font-family:var(--text);font-size:${lab}px;color:var(--ink2);margin-top:${lab * 0.5}px`;
    el.append(num, l); ctx.container.appendChild(el);
    cols.push({ el, num, final: String(n).padStart(2, "0"), t: wordAt(ctx, re, fb) });
  });
  await document.fonts.ready;
}
export function render(s) {
  bg.render(s.t);
  cols.forEach((c, i) => {
    const p = clamp((s.shotTime - c.t + 0.1) / 0.35);
    c.el.style.opacity = String(clamp((s.shotTime - c.t + 0.25) / 0.2));
    c.el.style.transform = `translateY(${(1 - Math.min(1, p * 1.4)) * 24}px)`;
    if (p < 1) M.scramble(c.num, c.final, p, frameRng(s.t, i + 1), "0123456789"); else c.num.textContent = c.final;
    c.num.style.color = s.shotTime - c.t > 0 && s.shotTime - c.t < 0.6 ? "var(--accent)" : "var(--ink)";
  });
}
export function unmount() { bg.dispose(); }
