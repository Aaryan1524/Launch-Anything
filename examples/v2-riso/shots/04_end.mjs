// end card: the name, the promise, the install line underlined by hand
import { paper, riso, wordAt } from "./_riso.js";
export const meta = { id: "04_end", requiresWebGL: true };
let M, tl, bg, line, drawOn, tLine;
export async function mount(ctx) {
  M = await ctx.lib("motion"); bg = await paper(ctx); const D = await ctx.lib("diagram"); drawOn = D.drawOn;
  const W = ctx.width, H = ctx.height, portrait = ctx.aspect < 1, left = W * 0.1;
  const big = Math.round(portrait ? W * 0.17 : W * 0.1);
  const name = riso(ctx, "Unslop", `left:${left}px;top:${H * (portrait ? 0.3 : 0.26)}px;font-family:var(--display);font-style:italic;font-weight:300;font-size:${big}px;line-height:1;letter-spacing:-0.03em;width:${W * 0.8}px`, { offset: 4 });
  const tag = document.createElement("div"); tag.textContent = "Taste you can check.";
  tag.style.cssText = `position:absolute;left:${left}px;top:${H * (portrait ? 0.3 : 0.26) + big * 1.15}px;font-family:var(--display);font-weight:300;font-size:${Math.round(big * 0.36)}px;color:var(--ink2)`;
  const cmd = document.createElement("div"); cmd.textContent = ctx.data.install;
  const cs = Math.round(portrait ? W * 0.034 : W * 0.019);
  cmd.style.cssText = `position:absolute;left:${left}px;top:${H * (portrait ? 0.64 : 0.68)}px;font-family:var(--mono);font-size:${cs}px;color:var(--ink)`;
  ctx.container.append(tag, cmd);
  await document.fonts.ready;
  const sk = D.sketch(ctx, { seed: 3, z: 3 }); const b = cmd.getBoundingClientRect();
  line = sk.add(sk.rc.line(b.left, b.bottom + cs * 0.4, b.right, b.bottom + cs * 0.35, { stroke: ctx.director.color.accent, strokeWidth: 3, roughness: 1.4 }));
  tl = M.timeline();
  M.typeIn(tl, name.top, { at: 0.1, style: "rise", dur: 0.9 }); tl.from(name.under, { autoAlpha: 0, duration: 0.5 }, 0.4);
  const tTaste = wordAt(ctx, /^taste/, 0.9); tl.from(tag, { y: 16, autoAlpha: 0, duration: 0.6, ease: "expo.out" }, tTaste - 0.1);
  tLine = wordAt(ctx, /^check/, 1.6); tl.from(cmd, { autoAlpha: 0, duration: 0.5 }, tLine);
}
export function render(s) { bg.render(s.t); M.seek(tl, s.shotTime); drawOn(line, Math.min(1, Math.max(0, (s.shotTime - tLine - 0.2) / 0.6))); }
export function unmount() { bg.dispose(); }
