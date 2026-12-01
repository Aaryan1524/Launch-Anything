// end: the name, and the one install line in a hairline terminal box; the cursor blinks on the beat
import { wordAt, ground, clamp } from "./_glass.js";
export const meta = { id: "04_end", requiresWebGL: true };
let M, tl, bg, caret;
export async function mount(ctx) {
  M = await ctx.lib("motion"); bg = await ground(ctx);
  const W = ctx.width, H = ctx.height, s = ctx.safeZone, portrait = ctx.aspect < 1, left = s.left + W * 0.07;
  const big = Math.round(portrait ? W * 0.2 : W * 0.11);
  const name = document.createElement("div"); name.textContent = "Unslop";
  name.style.cssText = `position:absolute;left:${left}px;top:${H * (portrait ? 0.3 : 0.24)}px;font-family:var(--display);font-weight:650;font-size:${big}px;line-height:1;letter-spacing:-0.055em;color:var(--ink)`;
  // the install line must fit between the safe edges on one line (mono ≈ 0.6 em per char, plus the box padding)
  const room = W - left - s.right - W * 0.02, chars = String(ctx.data.install).length + 3;
  const fs = Math.round(Math.min(portrait ? W * 0.036 : W * 0.02, room / (chars * 0.6 + 2.2)));
  const box = document.createElement("div");
  box.style.cssText = `position:absolute;left:${left}px;top:${H * (portrait ? 0.3 : 0.24) + big * 1.3}px;padding:${fs * 0.8}px ${fs}px;border:1px solid var(--data3);border-radius:${fs * 0.5}px;font-family:var(--mono);font-size:${fs}px;color:var(--ink);white-space:nowrap`;
  box.innerHTML = `<span style="color:var(--accent)">$</span> ${ctx.data.install}`;
  caret = document.createElement("span"); caret.style.cssText = `display:inline-block;width:${fs * 0.55}px;height:${fs * 1.05}px;margin-left:${fs * 0.3}px;vertical-align:-${fs * 0.15}px;background:var(--accent)`;
  box.appendChild(caret);
  ctx.container.append(name, box);
  await document.fonts.ready;
  tl = M.timeline();
  M.typeIn(tl, name, { at: 0.1, style: "chars-rise", dur: 0.7, stagger: 0.03, ease: "power4.out" });
  tl.from(box, { y: 20, autoAlpha: 0, duration: 0.5, ease: "power4.out" }, wordAt(ctx, /^add/, 0.9) - 0.05);
}
export function render(s) { bg.render(s.t); M.seek(tl, s.shotTime); caret.style.opacity = String(0.25 + 0.75 * clamp(s.beatPulse * 1.4)); }
export function unmount() { bg.dispose(); }
