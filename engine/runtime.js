// launch-film runtime — injected into each shot's page after load. window.__film(t) draws the overlay for absolute
// time t and fires/drives the shot's page actions. Everything moves from t; CSS animation is switched off.
(() => {
  const LF = window.__LF;
  const shot = LF.shot, look = LF.look, brand = LF.brand || {}, meta = LF.meta;
  const W = meta.w, H = meta.h, U = Math.min(W, H) / 1080; // layout unit
  const px = (n) => `${(n * U).toFixed(2)}px`;

  // ---- one easing curve for the whole film: cubic-bezier(0.65, 0, 0.25, 1) ----
  const bez = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t, dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-6 || !d) break; t -= e / d; } return sy(Math.min(1, Math.max(0, t))); };
  };
  const ease = bez(0.65, 0, 0.25, 1);
  const lin = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a || 1e-6)));
  const ramp = (t, a, b) => ease(lin(t, a, b));
  const mix = (a, b, p) => a + (b - a) * p;
  const show = (n, v) => { n.style.display = v > 0.001 ? "block" : "none"; n.style.opacity = String(Math.min(1, v)); };

  // ---- the closed set ----
  // Four curated palettes. Each has one accent and three data colours; colour always MEANS something (an arm,
  // a state, the hero) and scenes may only use these roles, never arbitrary hex (lf check spec enforces it).
  const PALETTES = {
    paper: { paper: "#f6f5f0", ink: "#16171a", ink2: "#5b5e66", ink3: "#858891", hair: "rgba(22,23,26,0.12)", hair2: "rgba(22,23,26,0.25)", dot: "rgba(22,23,26,0.15)",
      card: "rgba(252,251,248,0.96)", accent: "#d95a2b", data2: "#6f7f9e", data3: "#a8a59b", good: "#2f7d5b", bad: "#b8452c", ok: "#157a59",
      glass1: "rgba(255,255,255,0.55)", glass2: "rgba(255,255,255,0.2)", hatch: "rgba(22,23,26,0.035)", dark: false },
    ink: { paper: "#111317", ink: "#f2f2ef", ink2: "#a0a4ad", ink3: "#6e737e", hair: "rgba(242,242,239,0.14)", hair2: "rgba(242,242,239,0.26)", dot: "rgba(242,242,239,0.12)",
      card: "rgba(24,28,35,0.94)", accent: "#f06d42", data2: "#8fa0c4", data3: "#6c6a63", good: "#52c79a", bad: "#e0735a", ok: "#52c79a",
      glass1: "rgba(255,255,255,0.08)", glass2: "rgba(255,255,255,0.02)", hatch: "rgba(242,242,239,0.04)", dark: true },
    blueprint: { paper: "#0e2a47", ink: "#eaf1f8", ink2: "#a9bfd6", ink3: "#6f8cab", hair: "rgba(234,241,248,0.18)", hair2: "rgba(234,241,248,0.32)", dot: "rgba(234,241,248,0.16)",
      card: "rgba(18,52,86,0.94)", accent: "#ffb547", data2: "#7fb2e5", data3: "#4f6f93", good: "#7fd1a8", bad: "#ff8a6a", ok: "#7fd1a8",
      glass1: "rgba(255,255,255,0.10)", glass2: "rgba(255,255,255,0.03)", hatch: "rgba(234,241,248,0.05)", dark: true },
    cobalt: { paper: "#f1f1ee", ink: "#101114", ink2: "#50545c", ink3: "#878b93", hair: "rgba(16,17,20,0.12)", hair2: "rgba(16,17,20,0.25)", dot: "rgba(16,17,20,0.14)",
      card: "rgba(250,250,248,0.96)", accent: "#3355d9", data2: "#8a8f99", data3: "#c3c2bc", good: "#2f7d5b", bad: "#c4472f", ok: "#2f7d5b",
      glass1: "rgba(255,255,255,0.6)", glass2: "rgba(255,255,255,0.22)", hatch: "rgba(16,17,20,0.035)", dark: false },
  };
  const C = { ...PALETTES[look.palette || (look.theme === "dark" ? "ink" : "paper")] || PALETTES.paper };
  if (look.accent && look.palette !== "blueprint") C.accent = look.accent;
  Object.assign(C, look.colors || {}); // v2: director.json colour tokens override the palette
  C.data1 = C.accent; C.muted = C.ink3;
  const DARK = C.dark;
  const role = (r) => C[r] || (console.error(`[lf] unknown colour role "${r}" — use accent, data1, data2, data3, good, bad, ink, muted`), C.ink);
  const PRESETS = {
    editorial: { display: '"LF Times", "Times New Roman", Tinos, "Liberation Serif", serif', displayWeight: 400, track: "-0.01em", emph: "none", wordmark: '"LF Wordmark", serif' },
    modern: { display: '"LF Sans", ui-sans-serif, system-ui, sans-serif', displayWeight: 500, track: "-0.03em", emph: "serif-italic", wordmark: '"LF Sans", sans-serif' },
  };
  const P = { ...PRESETS[look.preset || "editorial"], ...(look.fonts || {}) };
  const F = LF.fonts; // data URLs, so fonts work on http:// pages too
  const style = document.createElement("style");
  style.textContent = `
  @font-face { font-family: "LF Serif"; font-style: italic; src: url(${F.serifItalic}) format("woff2"); }
  @font-face { font-family: "LF Sans"; font-weight: 200 800; src: url(${F.sans}) format("woff2"); }
  @font-face { font-family: "LF Mono"; font-weight: 500; src: url(${F.mono}) format("woff2"); }
  @font-face { font-family: "LF Wordmark"; src: url(${F.wordmark}) format("woff2"); }
  @font-face { font-family: "LF Times"; src: local("Times New Roman"), local("TimesNewRomanPSMT"), local("Tinos"), local("Liberation Serif"); }
  ${look.cssMotion === "sync" ? "* { caret-color: transparent !important; }" : "*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }"}
  ${(shot.hide || []).map((s) => `${s} { display: none !important; }`).join("\n")}
  ${shot.flattenBg || shot.source === "stage" ? `html, body { background: ${C.paper} !important; background-image: none !important; }` : ""}
  #LF { --lf-display: ${P.display}; position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; color: ${C.ink}; overflow: hidden;
        -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; font-feature-settings: "kern" 1, "liga" 1; }
  #LF * { box-sizing: border-box; }
  #LF .line, #LF .wm, #LF .term, #LF .code, #LF .img, #LF .pin, #LF .kick, #LF .stream, #LF .cmark, #LF .cursor, #LF .paper, #LF .black { display: none; }
  #LF .fill { position: absolute; inset: 0; }
  #LF .paper { background: ${C.paper}; } #LF .black { background: #000; }
  #LF .gwrap { position: absolute; inset: 0; overflow: hidden; }
  #LF .gwrap.center { -webkit-mask-image: radial-gradient(ellipse 52% 48% at 50% 50%, rgba(0,0,0,.18) 0%, rgba(0,0,0,.55) 55%, #000 100%); }
  #LF .grid { position: absolute; inset: -${px(128)};
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='128' height='128'><path d='M64 59v10M59 64h10' stroke='${encodeURIComponent(C.dot)}' stroke-width='1'/></svg>"), radial-gradient(circle, ${C.dot} 1.05px, transparent 1.35px);
    background-size: ${px(128)} ${px(128)}, ${px(32)} ${px(32)}; background-position: 0 0, ${px(16)} ${px(16)}; }
  #LF .reg { position: absolute; width: ${px(26)}; height: ${px(26)}; border: 0 solid ${DARK ? "rgba(242,242,239,.3)" : "rgba(22,23,26,.32)"}; }
  #LF .reg.tl { left: ${px(44)}; top: ${px(44)}; border-left-width: 1px; border-top-width: 1px; } #LF .reg.tr { right: ${px(44)}; top: ${px(44)}; border-right-width: 1px; border-top-width: 1px; }
  #LF .reg.bl { left: ${px(44)}; bottom: ${px(44)}; border-left-width: 1px; border-bottom-width: 1px; } #LF .reg.br { right: ${px(44)}; bottom: ${px(44)}; border-right-width: 1px; border-bottom-width: 1px; }
  #LF .meta { position: absolute; font-family: "LF Mono", monospace; font-size: ${px(13)}; letter-spacing: .14em; text-transform: uppercase; color: ${C.ink3}; white-space: pre; }
  #LF .meta.tr { right: ${px(84)}; top: ${px(50)}; } #LF .meta.br { right: ${px(84)}; bottom: ${px(50)}; }
  #LF .ruler { position: absolute; left: ${px(84)}; bottom: ${px(50)}; display: flex; align-items: flex-end; gap: ${px(14)}; }
  #LF .cmark { position: absolute; left: ${px(84)}; top: ${px(46)}; font-family: ${P.wordmark}; font-size: ${px(22)}; letter-spacing: .015em; line-height: 1; }
  #LF .line { position: absolute; white-space: nowrap; font-family: ${P.display}; font-weight: ${P.displayWeight}; letter-spacing: ${P.track}; line-height: 1.05; }
  #LF .mask { display: block; overflow: hidden; padding: .12em .1em .18em; margin: -.12em -.1em -.18em; }
  #LF .inner { display: block; }
  #LF em { font-style: ${P.emph === "serif-italic" ? "italic" : "normal"}; ${P.emph === "serif-italic" ? 'font-family: "LF Serif", serif; font-weight: 400; font-size: 1.16em; letter-spacing: -.01em; line-height: .9;' : ""} }
  #LF .wm { position: absolute; left: 0; top: 0; transform-origin: 0 0; font-family: ${P.wordmark}; letter-spacing: .015em; line-height: 1; white-space: pre; }
  #LF .wm .ml { display: inline-block; }
  #LF .mono { font-family: "LF Mono", monospace; }
  #LF .kick { position: absolute; font-family: "LF Mono", monospace; font-size: ${px(15)}; letter-spacing: .16em; text-transform: uppercase; color: ${C.ink2}; white-space: pre; }
  #LF .term { position: absolute; left: 0; top: 0; transform-origin: 0 0; width: ${px(820)}; border-radius: ${px(16)}; background: ${C.card}; border: 1px solid ${C.hair};
    box-shadow: 0 1px 2px rgba(18,20,24,.04), 0 18px 44px -22px rgba(18,20,24,.22); font-family: "LF Mono", monospace; font-size: ${px(21)}; line-height: 1.55; overflow: hidden; color: ${C.ink}; }
  #LF .term .head { display: flex; align-items: center; gap: ${px(8)}; height: ${px(44)}; padding: 0 ${px(18)}; border-bottom: 1px solid ${C.hair}; }
  #LF .term .dot { width: ${px(11)}; height: ${px(11)}; border-radius: 50%; border: 1.25px solid ${C.hair}; }
  #LF .term .ttl { margin: 0 auto; transform: translateX(-${px(26)}); font-size: ${px(14)}; color: ${C.ink3}; }
  #LF .term .body { padding: ${px(22)} ${px(26)} ${px(24)}; } #LF .term .prompt { display: flex; gap: ${px(14)}; white-space: pre; }
  #LF .term .pc { color: ${C.accent}; } #LF .term .caret { display: inline-block; width: ${px(11)}; height: ${px(24)}; transform: translateY(${px(5)}); background: ${C.ink}; margin-left: 2px; }
  #LF .term .log { margin-top: ${px(18)}; display: grid; gap: ${px(6)}; }
  #LF .term .row { display: grid; grid-template-columns: ${px(22)} ${px(96)} 1fr auto; align-items: center; white-space: pre; }
  #LF .term .k, #LF .term .r { color: ${C.ink3}; } #LF .term .r { font-size: ${px(17)}; }
  #LF .term .ok { width: ${px(12)}; height: ${px(12)}; border-radius: 50%; background: ${C.ok}; }
  #LF .term .spin { width: ${px(13)}; height: ${px(13)}; border-radius: 50%; border: 2px solid ${C.hair}; border-top-color: ${C.ink}; }
  #LF .term .out { color: ${C.ink2}; } #LF .term .out b { color: ${C.ink}; font-weight: 500; }
  #LF .code { position: absolute; left: 0; top: 0; border-radius: ${px(14)}; background: ${C.card}; border: 1px solid ${C.hair}; padding: ${px(26)} ${px(30)};
    font-family: "LF Mono", monospace; font-size: ${px(20)}; line-height: 1.6; white-space: pre; color: ${C.ink}; box-shadow: 0 18px 44px -24px rgba(18,20,24,.2); }
  #LF .code .cl { display: block; } #LF .code .cm { color: ${C.ink3}; } #LF .code .ttl { font-size: ${px(13)}; letter-spacing: .14em; text-transform: uppercase; color: ${C.ink3}; margin-bottom: ${px(14)}; }
  #LF .img { position: absolute; left: 0; top: 0; overflow: hidden; border-radius: ${px(12)}; box-shadow: 0 24px 60px -30px rgba(18,20,24,.3); border: 1px solid ${C.hair}; }
  #LF .img img { width: 100%; height: 100%; display: block; }
  #LF .pin { position: absolute; left: 0; top: 0; font-family: "LF Mono", monospace; font-size: ${px(15)}; letter-spacing: .14em; text-transform: uppercase; color: ${C.ink}; white-space: pre; }
  #LF .pin .p { position: absolute; left: -${px(5)}; top: -${px(5)}; width: ${px(9)}; height: ${px(9)}; border-radius: 50%; border: 1.5px solid ${C.accent}; background: ${C.paper}; }
  #LF .pin .ld { position: absolute; left: 0; top: 0; height: 1px; background: ${DARK ? "rgba(242,242,239,.45)" : "rgba(22,23,26,.45)"}; transform-origin: 0 0; }
  #LF .pin .tx { position: absolute; padding: ${px(3)} ${px(8)}; background: ${C.paper}; border: 1px solid ${C.hair}; border-radius: 4px; opacity: .96; }
  #LF .stream { position: absolute; left: 50%; top: 0; width: ${px(1180)}; margin-left: -${px(590)}; height: 100%; overflow: hidden; -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%); }
  #LF .stream .col { position: absolute; left: 0; right: 0; top: 0; }
  #LF .stream .sr { display: flex; gap: ${px(12)}; height: ${px(11)}; margin-bottom: ${px(21)}; }
  #LF .stream .bar { height: ${px(11)}; border-radius: ${px(6)}; background: ${DARK ? "rgba(242,242,239,.08)" : "rgba(22,23,26,.075)"}; }
  #LF .cursor { position: absolute; left: 0; top: 0; width: ${px(30)}; height: ${px(30)}; transform-origin: 4px 3px; }
  ${window.__LFScenes?.__css ? window.__LFScenes.__css(U, C) : ""}
  `;
  document.head.appendChild(style);
  const root = document.createElement("div"); root.id = "LF"; document.body.appendChild(root);
  const el = (cls, html = "", parent = root) => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; parent.appendChild(d); return d; };
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  // *emphasis* swallows trailing punctuation so "parts." never splits into "parts ." (failure #5)
  const markup = (s) => esc(s).replace(/\*([^*]+)\*([.,!?;:]*)/g, "<em>$1$2</em>");

  // ---- layers ----
  const paper = el("fill paper");
  const gw = el("gwrap center"); const grid = el("grid", "", gw);
  const sheet = el("fill");
  const sh = look.sheet || {};
  ["tl", "tr", "bl", "br"].forEach((c) => el(`reg ${c}`, "", sheet));
  if (sh.tr) el("meta tr", esc(sh.tr), sheet);
  if (sh.br) el("meta br", esc(sh.br), sheet);
  if (sh.ruler !== false) el("ruler", `<svg width="${168 * U}" height="${14 * U}" viewBox="0 0 168 14"><path d="M0.5 0v14M42.5 7v7M84.5 3v11M126.5 7v7M167.5 0v14M0 13.5h168" stroke="${C.ink3}" stroke-opacity=".7" stroke-width="1" fill="none"/></svg><span class="meta" style="position:static">${esc(sh.scale || "0 — 1 M")}</span>`, sheet);
  const cmark = el("cmark", esc(brand.wordmark || ""));
  const sceneLayer = el("fill"); sceneLayer.style.display = "block"; sceneLayer.style.transformOrigin = "50% 50%";
  const layer = el("fill");
  const cursor = el("cursor", `<svg viewBox="0 0 30 30" width="100%" height="100%"><path d="M4 3 L4 24 L9.6 18.6 L13.4 27 L17 25.4 L13.3 17.2 L21 17.2 Z" fill="${C.ink}" stroke="${C.paper}" stroke-width="1.6" stroke-linejoin="round"/></svg>`);
  const black = el("fill black");

  // ---- target resolution: CSS selector, "text=Label", or "js:<expr returning {x,y} or an element>" ----
  function find(target) {
    if (!target) return null;
    if (target.startsWith("text=")) {
      const want = target.slice(5).trim().toLowerCase();
      const cands = [...document.querySelectorAll("button, a, [role=button], label, summary, [role=tab], li, span, div")];
      return cands.find((n) => n.textContent.trim().toLowerCase() === want) || cands.find((n) => n.children.length < 4 && n.textContent.trim().toLowerCase().includes(want)) || null;
    }
    if (target.startsWith("js:")) { try { return (0, eval)(target.slice(3)); } catch (e) { console.error("[lf] target js", e.message); return null; } }
    return document.querySelector(target);
  }
  function pointOf(target) {
    const n = typeof target === "string" ? find(target) : target;
    if (!n) return null;
    if (typeof n.x === "number" && typeof n.y === "number" && !(n instanceof Element)) return [n.x, n.y];
    const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
  }
  const missing = new Set();
  const need = (target, what) => { const n = find(target); if (!n && !missing.has(target)) { missing.add(target); console.error(`[lf] ${what}: target not found: ${target}`); } return n; };

  // ---- elements ----
  const items = [];
  const reveal = (inner, t, tIn, tOut) => {
    const pin = ramp(t, tIn, tIn + 0.8), pout = tOut == null ? 0 : ramp(t, tOut, tOut + 0.55);
    inner.style.transform = `translateY(${(1 - pin) * 125 - pout * 34}%)`;
    inner.style.opacity = String(lin(pin, 0.12, 0.6) * (1 - lin(pout, 0, 0.7)));
    return pin > 0 && pout < 1;
  };
  const textLine = (html, cls, size) => { const n = el(`line ${cls || ""}`, `<span class="mask"><span class="inner">${html}</span></span>`, layer); n.style.fontSize = px(size); return n; };
  const capY = { low: H - 175 * U, top: 96 * U, mid: H / 2 - 30 * U, high: H * 0.2 };
  // text never leaves the frame: shrink a line until it fits inside the side margins (vertical/square formats)
  const MAXW = W - 168 * U;
  const fit = (n, size) => { n.style.fontSize = px(size); const w = n.offsetWidth; if (w > MAXW) n.style.fontSize = px(size * MAXW / w); };

  const K = { el, px, ramp, lin, mix, show, U, W, H, C, role, esc, markup, layer: sceneLayer };
  for (const e of shot.elements) {
    const it = { e };
    if (window.__LFScenes?.[e.type]) { Object.assign(it, window.__LFScenes[e.type](e, K)); items.push(it); continue; }
    if (e.type === "caption") {
      it.n = textLine(markup(e.text), "", e.size || 52);
      it.draw = (t) => { const v = reveal(it.n.firstChild.firstChild, t, e.tIn, e.tOut); it.n.style.display = v ? "block" : "none"; if (!v) return;
        fit(it.n, e.size || 52);
        const y = typeof e.y === "number" ? e.y * U : capY[e.slot] ?? capY.low; it.n.style.left = `${W / 2 - it.n.offsetWidth / 2}px`; it.n.style.top = `${y}px`; };
    } else if (e.type === "title") {
      const size = e.size || 88, lh = size * 1.12 * U;
      it.ls = e.lines.map((ln) => ({ ln, n: textLine(markup(ln.text), "", ln.size || size) }));
      it.draw = (t) => {
        const y0 = (typeof e.y === "number" ? e.y * U : H / 2) - (it.ls.length * lh) / 2;
        it.ls.forEach(({ ln, n }, i) => {
          const v = reveal(n.firstChild.firstChild, t, ln.tIn, e.tOut + i * 0.08); n.style.display = v ? "block" : "none"; if (!v) return;
          if (e.dimPrevious) { const later = it.ls.slice(i + 1).find((o) => t >= o.ln.tIn + 0.2); if (later) n.firstChild.firstChild.style.opacity = String(Number(n.firstChild.firstChild.style.opacity) * (1 - 0.62 * ramp(t, later.ln.tIn + 0.2, later.ln.tIn + 0.9))); }
          if (e.dimAt != null) n.firstChild.firstChild.style.opacity = String(Number(n.firstChild.firstChild.style.opacity) * (1 - 0.62 * ramp(t, e.dimAt, e.dimAt + 0.7)));
          fit(n, ln.size || size);
          n.style.left = `${W / 2 - n.offsetWidth / 2}px`; n.style.top = `${y0 + i * lh}px`;
        });
      };
    } else if (e.type === "kicker") {
      it.n = el("kick", esc(e.text), layer);
      it.draw = (t) => { const v = ramp(t, e.tIn, e.tIn + 0.5) * (1 - ramp(t, e.tOut, e.tOut + 0.4)); show(it.n, v); it.n.style.left = px(e.x ?? 84); it.n.style.top = px((e.y ?? 120) + (1 - v) * 8); };
    } else if (e.type === "wordmark" || e.type === "endcard") {
      const text = e.text || brand.wordmark || "";
      const size = e.size || (e.type === "endcard" ? 128 : 140);
      it.n = el("wm", [...text].map((ch) => `<span class="ml">${ch === " " ? "&nbsp;" : esc(ch)}</span>`).join(""), layer); it.n.style.fontSize = px(size);
      it.letters = [...it.n.querySelectorAll(".ml")];
      if (e.type === "endcard") {
        it.sub = e.sub ?? (brand.command ? `<b style="color:${C.accent};font-weight:500">›</b> ${esc(brand.command)}` : "");
        it.subN = el("line mono", it.sub, layer); it.subN.style.fontSize = px(24); it.subN.style.color = C.ink2; it.subN.style.fontFamily = '"LF Mono", monospace';
        it.urlN = el("line mono", esc(e.url ?? brand.url ?? ""), layer); it.urlN.style.fontSize = px(17); it.urlN.style.color = C.ink3; it.urlN.style.fontFamily = '"LF Mono", monospace';
      }
      it.draw = (t) => {
        const on = t >= e.tIn - 0.1 && t < e.tOut + 0.6;
        it.n.style.display = on ? "block" : "none"; if (!on) return;
        const out = 1 - ramp(t, e.tOut, e.tOut + 0.5);
        it.letters.forEach((sp, i) => { const p = ramp(t, e.tIn + i * 0.055, e.tIn + i * 0.055 + 0.65); sp.style.opacity = String(lin(p, 0, 0.7) * out); sp.style.transform = `translateY(${((1 - p) * 0.3).toFixed(4)}em)`; });
        it.n.style.fontSize = px(size); if (it.n.offsetWidth > MAXW) it.n.style.fontSize = px(size * MAXW / it.n.offsetWidth);
        const w = it.n.offsetWidth;
        let x = W / 2 - w / 2, y = (typeof e.y === "number" ? e.y * U : H / 2 - size * U * (e.type === "endcard" ? 0.9 : 0.55)), s = 1;
        if (e.toCorner != null) { const m = ramp(t, e.tIn + e.toCorner, e.tIn + e.toCorner + 1.05); s = mix(1, 22 / size, m); x = mix(x, 84 * U, m); y = mix(y, 46 * U, m); }
        it.n.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
        if (it.subN) {
          const c1 = ramp(t, e.tIn + 0.6, e.tIn + 1.1) * out, c2 = ramp(t, e.tIn + 0.9, e.tIn + 1.4) * out;
          show(it.subN, c1); show(it.urlN, c2);
          const yb = y + size * U * 1.32;
          it.subN.style.left = `${W / 2 - it.subN.offsetWidth / 2}px`; it.subN.style.top = `${yb + (1 - c1) * 10}px`;
          it.urlN.style.left = `${W / 2 - it.urlN.offsetWidth / 2}px`; it.urlN.style.top = `${yb + 58 * U + (1 - c2) * 10}px`;
        }
      };
    } else if (e.type === "terminal") {
      it.n = el("term", `<div class="head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="ttl">${esc(e.title || "~/" + (brand.repo || "project"))}</span></div>
        <div class="body"><div class="prompt"><span class="pc">›</span><span><span class="ty"></span><span class="caret"></span></span></div><div class="log"></div></div>`, layer);
      it.ty = it.n.querySelector(".ty"); it.caret = it.n.querySelector(".caret"); it.prompt = it.n.querySelector(".prompt");
      it.rows = (e.rows || []).map((row) => { const r = el("row", `<span class="st"></span><span class="k">${esc(row.k || "")}</span><span class="v">${esc(row.v || "")}</span><span class="r">${esc(row.r || "")}</span>`, it.n.querySelector(".log")); return { row, r, st: r.querySelector(".st") }; });
      it.draw = (t) => {
        const tin = ramp(t, e.tIn, e.tIn + 0.65), tout = ramp(t, e.tOut - 0.45, e.tOut + 0.2);
        show(it.n, tin * (1 - tout)); if (tin * (1 - tout) <= 0) return;
        const mv = e.moveAt != null ? ramp(t, e.tIn + e.moveAt, e.tIn + e.moveAt + 1.0) : (e.pos === "left" ? 1 : 0);
        const sc = mix(e.scale, 1, mv), w = 820 * U;
        const x = mix((W - w * e.scale) / 2, 120 * U, mv) - tout * 60 * U, y = mix(e.y != null ? e.y * U : H * 0.43, (e.yLeft ?? 430) * U, mv) + (1 - tin) * 16 * U;
        it.n.style.transform = `translate(${x}px, ${y}px) scale(${sc})`;
        let k = 0; while (k < e.typeTimes.length && t >= e.typeTimes[k]) k++;
        it.ty.textContent = String(e.command || "").slice(0, k);
        it.caret.style.visibility = t < e.enter && (k < e.typeTimes.length && k > 0 || Math.floor(t / 0.53) % 2 === 0) ? "visible" : "hidden";
        it.prompt.style.opacity = t > e.enter ? "0.55" : "1";
        for (const { row, r, st } of it.rows) {
          const on = t >= row.t0; r.style.display = on ? "grid" : "none"; if (!on) continue;
          r.style.opacity = String(ramp(t, row.t0, row.t0 + 0.3));
          if (row.out) { r.innerHTML = `<span></span><span class="out" style="grid-column: 2 / 5">${row.out}</span>`; continue; }
          st.innerHTML = t >= row.t1 ? `<span class="ok"></span>` : `<span class="spin" style="transform: rotate(${((t * 400) % 360).toFixed(1)}deg)"></span>`;
          if (row.progress && t < row.t1) { const items = row.progress; const i = Math.min(items.length - 1, Math.floor(lin(t, row.t0, row.t1) * items.length)); r.querySelector(".v").textContent = items[i]; r.querySelector(".r").textContent = `${i + 1}/${items.length}`; }
          else if (row.progress) { r.querySelector(".v").textContent = row.v || ""; r.querySelector(".r").textContent = row.r || ""; }
        }
      };
    } else if (e.type === "code") {
      it.n = el("code", (e.title ? `<div class="ttl">${esc(e.title)}</div>` : "") + (e.lines || []).map((l) => `<span class="cl${/^\s*(\/\/|#)/.test(l) ? " cm" : ""}">${esc(l) || " "}</span>`).join(""), layer);
      it.cls = [...it.n.querySelectorAll(".cl")];
      it.draw = (t) => { const v = ramp(t, e.tIn, e.tIn + 0.6) * (1 - ramp(t, e.tOut - 0.3, e.tOut + 0.2)); show(it.n, v); if (v <= 0) return;
        it.cls.forEach((c, i) => { c.style.opacity = String(ramp(t, e.tIn + 0.3 + i * (e.every ?? 0.18), e.tIn + 0.6 + i * (e.every ?? 0.18))); });
        it.n.style.transform = `translate(${(e.x != null ? e.x * U : W / 2 - it.n.offsetWidth / 2)}px, ${(e.y != null ? e.y * U : H / 2 - it.n.offsetHeight / 2) + (1 - v) * 14 * U}px)`; };
    } else if (e.type === "image") {
      it.n = el("img", `<img src="${e.src}" style="object-fit:${e.fit}">`, layer);
      it.draw = (t) => { const v = ramp(t, e.tIn, e.tIn + 0.7) * (1 - ramp(t, e.tOut - 0.3, e.tOut + 0.3)); show(it.n, v); if (v <= 0) return;
        const w = (e.w ?? 1200) * U, h = (e.h ?? 675) * U; it.n.style.width = `${w}px`; it.n.style.height = `${h}px`;
        const zoom = e.kenburns ? mix(1, 1.04, lin(t, e.tIn, e.tOut)) : 1;
        it.n.style.transform = `translate(${e.x != null ? e.x * U : (W - w) / 2}px, ${(e.y != null ? e.y * U : (H - h) / 2) + (1 - v) * 18 * U}px) scale(${zoom})`; };
    } else if (e.type === "pin") {
      it.n = el("pin", `<span class="ld"></span><span class="p"></span><span class="tx">${esc(e.label)}</span>`, layer);
      it.ld = it.n.querySelector(".ld"); it.tx = it.n.querySelector(".tx");
      it.draw = (t) => { const v = ramp(t, e.tIn, e.tIn + 0.4) * (1 - ramp(t, e.tOut - 0.45, e.tOut)); show(it.n, v); if (v <= 0) return;
        const p = pointOf(e.target); if (!p || !Number.isFinite(p[0])) { it.n.style.display = "none"; need(e.target, "pin"); return; }
        const dx = e.dx * U, dy = e.dy * U; it.n.style.transform = `translate(${p[0]}px, ${p[1]}px)`;
        it.ld.style.width = `${Math.hypot(dx, dy) * ramp(t, e.tIn, e.tIn + 0.5)}px`; it.ld.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
        it.tx.style.left = `${dx + (dx < 0 ? -it.tx.offsetWidth : 0)}px`; it.tx.style.top = `${dy - 26 * U}px`; };
    } else if (e.type === "stream") {
      it.n = el("stream", "", layer); let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let c = 0; c < 2; c++) { const col = el("col", "", it.n); for (let r = 0; r < 40; r++) { const row = el("sr", "", col); const n = 1 + Math.floor(rnd() * 4); let left = 1180 * (0.55 + rnd() * 0.45);
        for (let k = 0; k < n && left > 60; k++) { const w = k === n - 1 ? left * (0.4 + rnd() * 0.6) : Math.min(left, 90 + rnd() * 320); el("bar", "", row).style.width = px(w); left -= w + 12; } } }
      it.cols = [...it.n.querySelectorAll(".col")]; it.pos = 0; it.last = null;
      it.draw = (t) => { const brake = e.brakeAt != null ? e.tIn + e.brakeAt : e.tOut - 1;
        const spd = 70 + 420 * ramp(t, e.tIn, e.tIn + 1.1) - 490 * ramp(t, brake, brake + 0.75);
        if (it.last != null) it.pos += Math.max(0, spd) * U * Math.max(0, t - it.last); it.last = t;
        const v = ramp(t, e.tIn - 0.3, e.tIn + 0.6) * (1 - ramp(t, brake + 0.15, brake + 1.15)); show(it.n, v);
        const hgt = 40 * 32 * U, off = it.pos % hgt; it.cols[0].style.transform = `translateY(${-off}px)`; it.cols[1].style.transform = `translateY(${hgt - off}px)`; };
    }
    if (it.draw) items.push(it);
  }

  // ---- actions (fire once, or interpolate over dur) ----
  const acts = shot.actions.map((a) => ({ ...a, done: false }));
  const CUR_LEAD = 1.0;
  const curStops = []; // [time, point, press?]
  for (const a of acts) if (["click", "drag", "type", "hover"].includes(a.do) && a.cursor !== false) curStops.push(a);
  let curPos = [W * 0.83, H + 40 * U];
  const THUMB = 8;
  const thumb = (inp, v) => { const r = inp.getBoundingClientRect(); const f = (v - Number(inp.min || 0)) / ((Number(inp.max || 100) - Number(inp.min || 0)) || 1); return [r.left + THUMB + f * (r.width - 2 * THUMB), r.top + r.height / 2]; };
  const setVal = (inp, v) => { const step = Number(inp.step) || 1; v = Math.round(v / step) * step; if (Number(inp.value) === v) return; inp.value = String(v); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); };
  const typeVal = (inp, s) => { if (inp.value === s) return; inp.value = s; inp.dispatchEvent(new Event("input", { bubbles: true })); };

  function drawCursor(t) {
    // the cursor exists from CUR_LEAD before its first stop to 0.8 s after its last (with gaps < 2.5 s bridged)
    let vis = 0, x = curPos[0], y = curPos[1], press = 0;
    const runs = []; for (const a of curStops) { const last = runs.at(-1); if (last && a.t - (last.at(-1).t + (last.at(-1).dur || 0)) < 2.5) last.push(a); else runs.push([a]); }
    for (const run of runs) {
      const start = run[0].t - CUR_LEAD, end = run.at(-1).t + (run.at(-1).dur || 0) + 0.8;
      if (t < start || t > end + 0.4) continue;
      vis = Math.min(lin(t, start, start + 0.35), 1 - lin(t, end, end + 0.4));
      let from = [W * 0.83, H + 40 * U], prevEnd = start;
      for (const a of run) {
        const n = a.do === "drag" ? null : find(a.target);
        let to = n ? pointOf(n) : null;
        const inp = a.do === "drag" ? find(a.target) : null;
        if (inp) to = thumb(inp, a.from ?? (a._v0 ?? Number(inp.value)));
        if (!to) { need(a.target, a.do); continue; }
        // x leads y, so the path curves around centred captions instead of cutting through them (failure #7)
        const px_ = ramp(t, prevEnd, a.t - 0.08), py_ = ramp(t, prevEnd + 0.25 * (a.t - prevEnd), a.t);
        if (t >= prevEnd) { x = mix(from[0], to[0] - 4, px_); y = mix(from[1], to[1] - 2, py_); }
        if (a.do === "drag" && inp && t >= a.t) { const f = ramp(t, a.t, a.t + (a.dur || 1.2)); const tgt = thumb(inp, a.to); x = mix(to[0], tgt[0], f); y = to[1]; if (t <= a.t + (a.dur || 1.2) + 0.05) press = 1; to = tgt; }
        if (a.do === "click") press = Math.max(press, 1 - Math.abs(t - a.t) / 0.12);
        from = [to[0] - 4, to[1] - 2]; prevEnd = a.t + (a.dur || 0) + 0.15;
        if (t < prevEnd) break;
      }
      if (t > prevEnd) { const pl = ramp(t, end - 0.4, end + 0.4); x = from[0] + pl * 40 * U; y = from[1] + pl * 60 * U; }
    }
    show(cursor, vis); cursor.style.transform = `translate(${x - 4}px, ${y - 3}px) scale(${1 - 0.12 * press})`;
  }

  function runActions(t) {
    for (const a of acts) {
      if (t < a.t) continue;
      const span = a.dur || 0;
      const f = span ? ramp(t, a.t, a.t + span) : 1;
      if (a.do === "click" && !a.done) { const n = need(a.target, "click"); if (n) { n.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })); n.click(); } a.done = true; }
      else if (a.do === "eval" && !a.done) { try { (0, eval)(a.js); } catch (e) { console.error("[lf] eval", a.beat, e.message); } a.done = true; }
      else if (a.do === "key" && !a.done) { document.dispatchEvent(new KeyboardEvent("keydown", { key: a.key, bubbles: true })); a.done = true; }
      else if (a.do === "drag") { const n = need(a.target, "drag"); if (n) { if (a._v0 == null) a._v0 = a.from ?? Number(n.value); if (t <= a.t + span + 0.1 || !a.done) setVal(n, mix(a._v0, a.to, f)); if (f >= 1) a.done = true; } }
      else if (a.do === "type") { const n = need(a.target, "type"); if (n) { n.focus?.(); typeVal(n, a.text.slice(0, Math.round(a.text.length * (span ? lin(t, a.t, a.t + span) : 1)))); } }
      else if (a.do === "scroll") { if (a._y0 == null) a._y0 = window.scrollY; const y1 = a.target ? (find(a.target)?.getBoundingClientRect().top ?? 0) + a._y0 - (a.offset ?? 120) : a.y; if (!a.done) window.scrollTo(0, mix(a._y0, y1, f)); if (f >= 1) a.done = true; }
      else if (a.do === "tween") {
        const n = need(a.target, "tween"); if (!n) continue;
        const v = (k, d) => { const fr = a.from?.[k] ?? d, to = a.to?.[k] ?? fr; return mix(fr, to, f); };
        if (a.to?.opacity != null || a.from?.opacity != null) n.style.opacity = String(v("opacity", 1));
        if (["tx", "ty", "s"].some((k) => a.to?.[k] != null || a.from?.[k] != null)) { n.style.transformOrigin = "50% 50%"; n.style.transform = `translate(${v("tx", 0) * U}px, ${v("ty", 0) * U}px) scale(${v("s", 1)})`; }
      }
    }
  }

  // ---- frame ----
  const sheetMode = shot.sheet; // true | "center" | "left" | false
  if (sheetMode === "left") { gw.className = "gwrap"; gw.style.webkitMaskImage = "linear-gradient(90deg, #000 0%, rgba(0,0,0,.85) 30%, transparent 47%)"; }
  window.__film = (t) => {
    runActions(t);
    // shot cover: paper dissolve in/out between shots (or before a product page's first frame is ready)
    const cin = shot.coverIn ? 1 - ramp(t, shot.t0, shot.t0 + 0.55) : 0;
    const cout = shot.coverOut ? ramp(t, shot.t1 - 0.5, shot.t1) : 0;
    let cov = Math.max(cin, cout);
    for (const c of shot.covers || []) cov = Math.max(cov, (c.level ?? 1) * ramp(t, c.from, c.from + (c.fade ?? 0.7)) * (c.to != null ? 1 - ramp(t, c.to, c.to + (c.fade ?? 0.7)) : 1));
    show(paper, cov);
    const shOn = sheetMode && look.grid !== false ? Math.min(ramp(t, shot.t0, shot.t0 + 0.8), 1 - ramp(t, shot.t1 - 0.4, shot.t1)) : 0;
    let shV = shOn; for (const c of shot.sheetWindows || []) shV = Math.max(shV, ramp(t, c.from, c.from + 0.8) * (c.to != null ? 1 - ramp(t, c.to, c.to + 0.6) : 1));
    show(gw, shV * 0.9); show(sheet, shV);
    grid.style.transform = `translate(${((t * 5) % 128) * U}px, ${((t * 2.5) % 128) * U}px)`;
    const cm = shot.cornerMark ? Math.min(ramp(t, shot.t0, shot.t0 + 0.6), 1 - ramp(t, shot.t1 - 0.4, shot.t1)) : 0; show(cmark, cm);
    // camera: a slow push on the scene layer (captions stay still); capped at 4% by the resolver
    let sc = 1; for (const cam of shot.cameras || []) { if (t >= cam.t0 && t <= cam.t1 + 0.8) sc = 1 + cam.push * lin(t, cam.t0, cam.t1) * (1 - ramp(t, cam.t1, cam.t1 + 0.8)); }
    sceneLayer.style.transformOrigin = shot.cameraOrigin || "50% 45%"; sceneLayer.style.transform = sc !== 1 ? `scale(${sc.toFixed(5)})` : "";
    for (const it of items) it.draw(t);
    drawCursor(t);
    show(black, shot.fadeToBlack ? ramp(t, shot.t1 - 0.65, shot.t1) : 0);
  };
  window.__lfMissing = () => [...missing];
  // audit: every element that should be fully on screen at t must actually be rendered and visible (failure #21:
  // a CSS rule hid the whole overlay layer and every check still passed)
  window.__lfAudit = (t) => {
    const bad = [];
    for (const it of items) {
      const e = it.e; if (e.type === "pin" || e.type === "stream") continue;
      if (window.__LFScenes?.[e.type]) {
        // scene kit: the container is full-frame by design; audit its visible pieces instead
        if (!(t > e.tIn + 1.0 && t < e.tOut - 0.1) || !it.n || getComputedStyle(it.n).display === "none") continue;
        for (const c of it.n.querySelectorAll(":scope > div")) {
          const cs = getComputedStyle(c); if (cs.display === "none" || Number(cs.opacity) < 0.05) continue;
          const rr = c.getBoundingClientRect(); if (!rr.width) continue;
          if (rr.left < -1 || rr.right > W + 1 || rr.top < -1 || rr.bottom > H + 1) { bad.push(`${e.type} piece "${c.textContent.trim().slice(0, 30)}" is cut off by the frame at t=${t.toFixed(2)}`); break; }
        }
        continue;
      }
      const tIn = e.type === "title" ? Math.max(...e.lines.map((l) => l.tIn)) : e.tIn;
      if (!(t > tIn + 1.0 && t < e.tOut - 0.1)) continue;
      const n = it.n || it.ls?.find((x) => x.ln.text)?.n; if (!n) continue;
      const r = n.getBoundingClientRect(); let vis = r.width > 0 && r.height > 0;
      for (let p = n; vis && p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.05) vis = false; }
      if (vis && (r.right < 0 || r.left > W || r.bottom < 0 || r.top > H)) vis = false;
      if (!vis) { bad.push(`${e.type}${e.text ? ` "${e.text}"` : ""} at t=${t.toFixed(2)}`); continue; }
      const sc = e.type === "terminal" || e.type === "code" || e.type === "image" ? n : n.firstChild || n;
      const rr = sc.getBoundingClientRect();
      if (rr.left < -1 || rr.right > W + 1 || rr.top < -1 || rr.bottom > H + 1) bad.push(`${e.type}${e.text ? ` "${e.text}"` : ""} is cut off by the frame at t=${t.toFixed(2)}`);
    }
    return bad;
  };
})();
