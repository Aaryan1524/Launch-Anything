// lf/code — token-by-token code morphs (keys from shiki-magic-move, precomputed by `lf code`). Deterministic:
// layout is computed once per step; morph(i, p) interpolates step i → i+1 for p in [0,1].
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
export async function codeMorph(ctx, { file, x = null, y = null, fontSize = 22, lineHeight = 1.6, font = "var(--mono), ui-monospace, monospace", pad = 34, radius = 14, card = true } = {}) {
  const spec = await (await fetch(ctx.asset(file))).json();
  const box = document.createElement("div");
  box.style.cssText = `position:absolute;font-family:${font};font-size:${fontSize}px;line-height:${lineHeight};white-space:pre;` +
    (card ? `padding:${pad}px;border-radius:${radius}px;background:${spec.steps[0].bg};box-shadow:0 30px 80px -40px rgba(0,0,0,.45)` : "");
  ctx.container.appendChild(box);
  // measure one character
  const probe = document.createElement("span"); probe.textContent = "M".repeat(20); box.appendChild(probe);
  const cw = probe.getBoundingClientRect().width / 20, lh = fontSize * lineHeight; probe.remove();
  const layout = spec.steps.map((st) => { let line = 0, col = 0; const m = new Map(); let maxCol = 0;
    for (const t of st.tokens) { if (t.content === "\n" || t.content.includes("\n")) { const parts = t.content.split("\n"); line += parts.length - 1; col = parts.at(-1).length; continue; }
      m.set(t.key, { x: col * cw, y: line * lh, t }); col += t.content.length; maxCol = Math.max(maxCol, col); }
    return { m, w: maxCol * cw, h: (line + 1) * lh }; });
  const nodes = new Map();
  for (const st of layout) for (const [k, v] of st.m) if (!nodes.has(k)) { const s = document.createElement("span"); s.style.cssText = "position:absolute;left:0;top:0"; /* no will-change: layer promotion re-rasterises on wall time */ s.innerHTML = esc(v.t.content); s.style.color = v.t.color || spec.steps[0].fg; if (v.t.fontStyle & 1) s.style.fontStyle = "italic"; box.appendChild(s); nodes.set(k, s); }
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  return {
    el: box, steps: spec.steps.length,
    /** show step i morphing toward i+1 by p (0..1). */
    morph(i, p = 0) {
      const A = layout[Math.max(0, Math.min(i, layout.length - 1))], B = layout[Math.min(i + 1, layout.length - 1)], e = ease(Math.max(0, Math.min(1, p)));
      const w = A.w + (B.w - A.w) * e, h = A.h + (B.h - A.h) * e;
      box.style.width = `${w + (card ? 0 : 0)}px`; box.style.height = `${h}px`;
      box.style.left = `${x != null ? x : (ctx.width - w - 2 * pad) / 2}px`; box.style.top = `${y != null ? y : (ctx.height - h - 2 * pad) / 2}px`;
      for (const [k, s] of nodes) {
        const a = A.m.get(k), b = B.m.get(k);
        if (a && b) { s.style.opacity = "1"; s.style.transform = `translate(${a.x + (b.x - a.x) * e + (card ? pad : 0)}px, ${a.y + (b.y - a.y) * e + (card ? pad : 0)}px)`; }
        else if (a) { s.style.opacity = String(Math.max(0, 1 - e * 2)); s.style.transform = `translate(${a.x + (card ? pad : 0)}px, ${a.y + (card ? pad : 0)}px)`; }
        else if (b) { s.style.opacity = String(Math.max(0, e * 2 - 1)); s.style.transform = `translate(${b.x + (card ? pad : 0)}px, ${b.y + (card ? pad : 0)}px)`; }
        else s.style.opacity = "0";
      }
    },
  };
}
