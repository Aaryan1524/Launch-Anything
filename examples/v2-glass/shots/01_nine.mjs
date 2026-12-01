// the count slams in on "nine": a decoded numeral, a hairline that pulses on the beat, then the qualifier
import { wordAt, frameRng, ground, clamp } from "./_glass.js";
export const meta = { id: "01_nine", requiresWebGL: true, shutterSamples: 6 };
let M, tl, bg, num, rule, tNine, tPage, n;
export async function mount(ctx) {
  M = await ctx.lib("motion"); bg = await ground(ctx);
  const W = ctx.width, H = ctx.height, s = ctx.safeZone, portrait = ctx.aspect < 1;
  n = String(ctx.data.audit.slop_critical);
  const big = Math.round(portrait ? W * 0.62 : H * 0.62), left = s.left + W * 0.07;
  num = document.createElement("div"); num.textContent = n;
  num.style.cssText = `position:absolute;left:${left}px;top:${portrait ? H * 0.2 : H * 0.12}px;font-family:var(--display);font-weight:650;font-size:${big}px;line-height:0.9;letter-spacing:-0.06em;color:var(--accent)`;
  const lab = document.createElement("div"); lab.innerHTML = `critical failures,<br><span style="color:var(--ink2)">on a single page.</span>`;
  const ls = Math.round(portrait ? W * 0.075 : W * 0.042);
  lab.style.cssText = `position:absolute;left:${portrait ? left : left + big * 0.72}px;top:${portrait ? H * 0.2 + big * 0.95 : H * 0.12 + big * 0.42}px;font-family:var(--text);font-weight:600;font-size:${ls}px;line-height:1.05;letter-spacing:-0.03em;color:var(--ink)`;
  rule = document.createElement("div");
  rule.style.cssText = `position:absolute;left:${left}px;right:${s.right + W * 0.07}px;top:${portrait ? H * 0.18 : H * 0.84}px;height:2px;background:var(--accent);transform-origin:0 50%`;
  ctx.container.append(num, lab, rule);
  await document.fonts.ready;
  tNine = wordAt(ctx, /^nine/, 0.3); tPage = wordAt(ctx, /^single/, 1.6);
  tl = M.timeline();
  tl.fromTo(num, { scale: 1.5, autoAlpha: 0, x: -W * 0.12 }, { scale: 1, autoAlpha: 1, x: 0, duration: 0.42, ease: "power4.out", transformOrigin: "0% 60%" }, tNine);
  tl.from(lab, { y: 40, autoAlpha: 0, duration: 0.6, ease: "power4.out" }, tNine + 0.35);
  tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: "expo.inOut" }, tNine + 0.1);
}
export function render(s) {
  bg.render(s.t); M.seek(tl, s.shotTime);
  if (s.shotTime < tNine + 0.25) M.scramble(num, n, clamp((s.shotTime - tNine) / 0.25), frameRng(s.t, 3), "0123456789");
  else num.textContent = n;
  rule.style.opacity = String(0.55 + 0.45 * s.beatPulse);
}
export function unmount() { bg.dispose(); }
