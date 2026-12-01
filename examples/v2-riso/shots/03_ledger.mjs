// the audit ledger: 9 critical on the slop fixture, 0 after — two printed numerals, the second stamped on "zero"
import { paper, riso, wordAt } from "./_riso.js";
export const meta = { id: "03_ledger", requiresWebGL: true };
let M, tl, bg;
export async function mount(ctx) {
  M = await ctx.lib("motion"); bg = await paper(ctx);
  const a = ctx.data.audit, W = ctx.width, H = ctx.height, portrait = ctx.aspect < 1;
  const num = Math.round(portrait ? H * 0.2 : H * 0.36), lab = Math.round(portrait ? W * 0.038 : W * 0.016);
  const col = (i) => portrait ? `left:${W * 0.12}px;top:${H * (0.14 + i * 0.4)}px;width:${W * 0.76}px` : `left:${W * (0.12 + i * 0.42)}px;top:${H * 0.22}px;width:${W * 0.34}px`;
  const cards = [[a.slop_critical, "critical failures — slop fixture", "var(--accent)"], [a.clean_critical, "critical failures — after Unslop", "var(--ink)"]].map(([n, label, color], i) => {
    const r = riso(ctx, String(n), `${col(i)};font-family:var(--display);font-weight:300;font-size:${num}px;line-height:1;letter-spacing:-0.04em`, { offset: 5 });
    r.top.style.color = color;
    const l = document.createElement("div"); l.textContent = label;
    l.style.cssText = `position:absolute;${col(i)};margin-top:${num * 1.02}px;font-family:var(--text);font-size:${lab}px;font-weight:500;color:var(--ink2);letter-spacing:0.01em;border-top:2px solid var(--ink);padding-top:${lab * 0.6}px`;
    ctx.container.appendChild(l); return [r, l];
  });
  await document.fonts.ready;
  const tNine = wordAt(ctx, /^nine/, 1.2), tZero = wordAt(ctx, /^zero/, 3.2);
  tl = M.timeline();
  tl.from([cards[0][0].wrap, cards[0][1]], { y: 30, autoAlpha: 0, duration: 0.7, ease: "expo.out", stagger: 0.08 }, Math.max(0.1, tNine - 0.15));
  tl.from(cards[1][0].wrap, { scale: 1.25, autoAlpha: 0, duration: 0.35, ease: "power4.out", transformOrigin: "30% 60%" }, tZero);
  tl.from(cards[1][1], { autoAlpha: 0, duration: 0.4 }, tZero + 0.15);
  tl.to(cards[0][0].wrap, { autoAlpha: 0.35, duration: 0.5 }, tZero + 0.1);
}
export function render(s) { bg.render(s.t); M.seek(tl, s.shotTime); }
export function unmount() { bg.dispose(); }
