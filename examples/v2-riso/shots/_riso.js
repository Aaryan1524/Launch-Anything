// shared riso helpers for this film: paper halftone ground, two-ink misregistered type, word times in shot time
export const wordAt = (ctx, re, fallback) => { const w = ctx.words.find((x) => re.test(x.n ?? String(x.w).toLowerCase().replace(/[^a-z0-9]/g, ""))); return (w ? w.t0 : ctx.shot.t0 + fallback) - ctx.shot.t0; };
export async function paper(ctx) {
  ctx.container.style.background = "var(--bg)";
  const { shaderLayer } = await ctx.lib("shaders"); const c = ctx.director.color;
  return shaderLayer(ctx, { program: "halftone", colors: [c.bg, c.data[2]], amount: 0.6, seed: 0.21 });
}
// a block of type printed in ink, with a second (blue) pass slightly off-register underneath
export function riso(ctx, text, css, { offset = 3 } = {}) {
  const wrap = document.createElement("div"); wrap.style.cssText = `position:absolute;${css}`;
  const under = document.createElement("div"), top = document.createElement("div");
  // one block per explicit line in both passes, so the two inks always break identically
  for (const el of [under, top]) { el.style.cssText = "position:absolute;left:0;top:0;width:100%;white-space:nowrap"; for (const ln of String(text).split("\n")) { const d = document.createElement("div"); d.textContent = ln; el.appendChild(d); } }
  under.style.color = "var(--data2)"; under.style.opacity = "0.55"; under.style.transform = `translate(${offset}px, ${offset * 0.6}px)`; under.style.mixBlendMode = "multiply"; under.setAttribute("aria-hidden", "true");
  top.style.position = "relative"; top.style.color = "var(--ink)"; top.style.mixBlendMode = "multiply";
  wrap.append(under, top); ctx.container.appendChild(wrap);
  return { wrap, top, under };
}
