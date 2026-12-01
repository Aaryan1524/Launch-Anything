// four phases, each box drawn by hand the moment its name is spoken; arrows follow
import { paper, wordAt } from "./_riso.js";
export const meta = { id: "02_phases", requiresWebGL: true };
let bg, items = [], drawOn;
export async function mount(ctx) {
  bg = await paper(ctx);
  const D = await ctx.lib("diagram"); drawOn = D.drawOn; const sk = D.sketch(ctx, { seed: 12, z: 2 });
  const c = ctx.director.color, W = ctx.width, H = ctx.height, s = ctx.safeZone, portrait = ctx.aspect < 1;
  const names = (ctx.data.phases || ["Recon", "Contract", "Build", "QA"]);
  const re = [/^recon/, /^contract/, /^build/, /^(qa|q)$/];
  const fall = [1.9, 2.6, 3.3, 4.0];
  const bw = portrait ? W * 0.62 : W * 0.17, bh = portrait ? H * 0.1 : H * 0.2;
  const gapX = portrait ? 0 : (W * 0.84 - 4 * bw) / 3, gapY = portrait ? H * 0.055 : 0;
  const x0 = portrait ? (W - bw) / 2 : W * 0.08, y0 = portrait ? H * 0.2 : H * 0.42;
  const title = document.createElement("div"); title.textContent = "Four phases.";
  title.style.cssText = `position:absolute;left:${s.left + W * 0.08}px;top:${portrait ? H * 0.09 + s.top * 0.2 : H * 0.2}px;font-family:var(--display);font-weight:300;font-size:${Math.round(portrait ? W * 0.075 : W * 0.04)}px;color:var(--ink);letter-spacing:-0.02em`;
  ctx.container.appendChild(title);
  names.forEach((n, i) => {
    const x = x0 + (portrait ? 0 : i * (bw + gapX)), y = y0 + (portrait ? i * (bh + gapY) : 0);
    const box = sk.add(sk.rc.rectangle(x, y, bw, bh, { stroke: c.ink, strokeWidth: 2.2, roughness: 1.3, fill: i === 3 ? c.accent : c.data[2], fillStyle: "hachure", hachureGap: 8, fillWeight: 1.2 }));
    const label = document.createElement("div"); label.textContent = n;
    label.style.cssText = `position:absolute;left:${x}px;top:${y + bh / 2}px;width:${bw}px;transform:translateY(-50%);text-align:center;font-family:var(--text);font-weight:600;font-size:${Math.round(Math.min(bw * 0.15, bh * 0.32))}px;color:var(--ink);background:var(--bg);padding:2px 0;opacity:0;z-index:4`;
    ctx.container.appendChild(label);
    let arrow = null;
    if (i > 0) { const px = portrait ? x + bw / 2 : x - gapX + 8, py = portrait ? y - gapY + 6 : y + bh / 2; arrow = sk.add(portrait ? sk.rc.line(px, py, px, y - 6, { stroke: c.ink2, strokeWidth: 2 }) : sk.rc.line(px, py, x - 8, py, { stroke: c.ink2, strokeWidth: 2 })); }
    items.push({ box, label, arrow, t: wordAt(ctx, re[i], fall[i]) });
  });
  await document.fonts.ready;
}
export function render(s) {
  bg.render(s.t);
  const clamp = (v) => Math.min(1, Math.max(0, v));
  for (const it of items) { const p = clamp((s.shotTime - it.t + 0.12) / 0.4); drawOn(it.box, p); if (it.arrow) drawOn(it.arrow, clamp((s.shotTime - it.t + 0.3) / 0.25)); it.label.style.opacity = String(clamp((s.shotTime - it.t) / 0.2)); }
}
export function unmount() { bg.dispose(); }
