// lf/diagram — hand-drawn editorial diagrams (Rough.js, seeded = deterministic) and D3 for data bound to data.json.
import rough from "roughjs";
let d3p = null;
/** D3 (UMD build) loaded once; returns window.d3. */
export function d3() { return (d3p ||= new Promise((res, rej) => { const s = document.createElement("script"); s.src = "/nm/d3/dist/d3.min.js"; s.onload = () => res(window.d3); s.onerror = rej; document.head.appendChild(s); })); }

/** An SVG layer with a seeded rough generator: every redraw is identical. */
export function sketch(ctx, { seed = 7, z = 1 } = {}) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", ctx.width); svg.setAttribute("height", ctx.height);
  svg.style.cssText = `position:absolute;inset:0;z-index:${z};overflow:visible`;
  ctx.container.appendChild(svg);
  const rc = rough.svg(svg, { options: { seed, roughness: 1.4, bowing: 1.2, strokeWidth: 2 } });
  return { svg, rc, add(node) { svg.appendChild(node); prep(node); return node; } };
}
function prep(node) { node.querySelectorAll?.("path").forEach((p) => { const L = p.getTotalLength?.() || 1000; p.dataset.len = L; p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = `${L}`; }); }
/** Draw a rough node on: p in [0,1] reveals its strokes in order (like a pen). */
export function drawOn(node, p) {
  const paths = [...node.querySelectorAll("path")]; const n = paths.length || 1;
  paths.forEach((path, i) => { const L = Number(path.dataset.len) || 1000; const q = Math.min(1, Math.max(0, p * n - i)); path.style.strokeDashoffset = `${L * (1 - q)}`; });
}
