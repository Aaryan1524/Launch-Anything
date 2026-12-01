// Shot module template — see references/shots.md. Pure function of time; colours only from director tokens.
export const meta = { id: "NN_name", shutterSamples: 1, requiresWebGL: false, assets: [] };

let M, tl, title;
export async function mount(ctx) {
  M = await ctx.lib("motion");
  const ease = M.eases(ctx.director);
  title = document.createElement("h1");
  title.textContent = "The thesis, in five words.";
  title.style.cssText = `position:absolute;left:${ctx.safeZone.left + ctx.width * 0.06}px;bottom:${ctx.safeZone.bottom + ctx.height * 0.12}px;margin:0;
    font-family:var(--display);font-weight:300;font-size:${Math.round(ctx.width * 0.06)}px;line-height:1.02;color:var(--ink);max-width:${ctx.width * 0.7}px`;
  ctx.container.style.background = "var(--bg)";
  ctx.container.appendChild(title);
  await document.fonts.ready;
  tl = M.timeline();
  M.typeIn(tl, title, { at: 0.2, style: "rise", ease: ease.enter || "expo.out" });
}

export function render(state) {
  M.seek(tl, state.shotTime);
}

export async function unmount() { title?.remove(); }
