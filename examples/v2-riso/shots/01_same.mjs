// "Generated websites / all share one look." — each word printed as it is spoken, the second line struck through by hand on "look"
import { paper, riso, wordAt } from "./_riso.js";
export const meta = { id: "01_same", requiresWebGL: true };
let M, tl, bg, strike, tStrike, drawOn;
export async function mount(ctx) {
  M = await ctx.lib("motion"); const D = await ctx.lib("diagram"); drawOn = D.drawOn;
  bg = await paper(ctx);
  const portrait = ctx.aspect < 1, s = ctx.safeZone, W = ctx.width, H = ctx.height;
  const size = Math.round(portrait ? W * 0.115 : W * 0.072), left = s.left + W * 0.08;
  const r = riso(ctx, "Generated websites\nall share one look.", `left:${left}px;top:${portrait ? H * 0.34 : H * 0.3}px;width:${W * 0.84 - s.left}px;font-family:var(--display);font-weight:300;font-size:${size}px;line-height:1.04;letter-spacing:-0.025em`);
  await document.fonts.ready;
  // the strike through the second line, measured before the type animation moves anything
  const rg = document.createRange(); rg.selectNodeContents(r.top.children[1]); const b = rg.getBoundingClientRect();
  const y = b.top + b.height * 0.55;
  const sk = D.sketch(ctx, { seed: 5, z: 3 });
  strike = sk.add(sk.rc.line(b.left - size * 0.1, y, b.right + size * 0.15, y + size * 0.04, { stroke: ctx.director.color.accent, strokeWidth: Math.max(3, size * 0.06), roughness: 1.6, bowing: 1.2 }));
  tl = M.timeline();
  // word i rises when spoken word i begins (never before it is said)
  const sp = M.split(r.top, { type: "lines,words" });
  sp.words.forEach((w, i) => { const at = ctx.words[i] ? ctx.words[i].t0 - ctx.shot.t0 - 0.06 : 0.2 + i * 0.18; tl.from(w, { yPercent: 115, duration: 0.7, ease: "expo.out" }, Math.max(0, at)); });
  const lastWord = ctx.words.length ? ctx.words[ctx.words.length - 1].t0 - ctx.shot.t0 : 1.4;
  tl.from(r.under, { autoAlpha: 0, duration: 0.5 }, lastWord + 0.1); // the second ink lands once the line is complete
  tStrike = wordAt(ctx, /^look/, 1.6);
}
export function render(s) { bg.render(s.t); M.seek(tl, s.shotTime); drawOn(strike, Math.min(1, Math.max(0, (s.shotTime - tStrike) / 0.45))); }
export function unmount() { bg.dispose(); }
