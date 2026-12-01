// the real page, captured in a real browser, on a lit glass screen; the camera pushes toward the cursor's click
import { ground, clamp } from "./_glass.js";
export const meta = { id: "02_browser", requiresWebGL: true, assets: ["assets/clean-ui.mp4"] };
const RATE = 1.5; // the capture plays 1.5× (said in the hand-over: compressed, not staged)
let st, scr, v, ctxRef, S3, tag, portrait;
export async function mount(ctx) {
  ctxRef = ctx; S3 = await ctx.lib("stage3d"); portrait = ctx.aspect < 1;
  st = S3.stage(ctx, { background: ctx.director.color.bg, exposure: 1.0, fov: portrait ? 42 : 30 }); S3.studioLights(st.scene, { key: 2.0, rim: 1.8 });
  v = document.createElement("video"); v.src = ctx.assets["assets/clean-ui.mp4"]; v.muted = true; v.dataset.lfManual = "1"; v.preload = "auto";
  await new Promise((r) => v.addEventListener("loadeddata", r, { once: true }));
  scr = S3.screen({ source: v, width: 3.6, aspect: 1440 / 900, material: "glass", radius: 0.06 });
  scr.group.rotation.set(-0.06, portrait ? -0.18 : -0.38, 0); st.scene.add(scr.group);
  tag = document.createElement("div"); tag.textContent = "real browser · 1440×900 · played 1.5×";
  const fs = Math.round(portrait ? ctx.width * 0.032 : ctx.width * 0.0125);
  tag.style.cssText = `position:absolute;left:${ctx.safeZone.left + ctx.width * 0.06}px;top:${ctx.safeZone.top + ctx.height * (portrait ? 0.12 : 0.08)}px;font-family:var(--mono);font-size:${fs}px;letter-spacing:0.04em;color:var(--ink2);z-index:2`;
  ctx.container.appendChild(tag);
}
export async function render(s) {
  await ctxRef.seekVideo(v, Math.min(v.duration - 0.05, 0.3 + s.shotTime * RATE)); scr.update();
  const k = portrait ? 1.55 : 1;
  S3.rig(st.camera, s.shotProgress, { from: [-0.9, 0.35, 7.2 * k], to: [0.3, -0.05, 5.5 * k], lookFrom: [0, 0, 0], lookTo: [-0.3, 0.05, 0] });
  st.render();
  tag.style.opacity = String(clamp((s.shotTime - 0.3) / 0.4));
}
export function unmount() { st.dispose(); }
