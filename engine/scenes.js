// launch-film scene kit — animated, data-bound scenes for repos where the story is in the data or the structure,
// not in a UI. Every scene draws inside the closed set (palette roles, one easing curve, the film's type) and moves
// only when its data or state changes. Registered on window.__LFScenes; runtime.js calls build(e, K) per element.
(() => {
  const S = (window.__LFScenes = {});
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const lock = (c) => `<svg width="22" height="26" viewBox="0 0 24 28"><rect x="2" y="12" width="20" height="14" rx="3" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M6 12V8a6 6 0 0112 0v4" fill="none" stroke="${c}" stroke-width="1.6"/></svg>`;
  const fmtNum = (v, d = 0) => Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

  // ------------------------------------------------------------------ tiles: every run is a tile
  S.tiles = (e, K) => {
    const { el, px, ramp, lin, show, U, W, H, C, role, esc } = K;
    const root = el("scene tiles", "", K.layer);
    const of = e.of ?? Math.max(...e.rows.map((r) => r.of ?? r.value));
    const per = e.per ?? 1, cols = e.cols ?? Math.ceil(of / per);
    const nameW = 300 * U, numW = 250 * U, gapX = 44 * U, side = 150 * U;
    const avail = W - 2 * side - nameW - numW - 2 * gapX;
    // few tiles → big tiles; many → small. Rows are spaced so each reads as its own line.
    const maxCell = (e.cell ?? (cols * per <= 40 ? 44 : cols * per <= 120 ? 22 : 16)) * U;
    const cs = Math.min(maxCell, avail / (cols * 1.33)), gap = cs / 3;
    const gridW = cols * cs + (cols - 1) * gap, blockH = per * cs + (per - 1) * gap;
    const left = (W - (nameW + gapX + gridW + gapX + numW)) / 2;
    const step = Math.max(blockH + 70 * U, blockH * 1.9);
    const stackH = (e.rows.length - 1) * step + blockH;
    const top0 = e.y != null ? e.y * U : Math.max(170 * U, (H - 300 * U - stackH) / 2 + 50 * U);
    const rows = e.rows.map((r, si) => {
      const y = top0 + si * step;
      const name = el("tl-name", `${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ""}`, root);
      Object.assign(name.style, { left: `${left}px`, top: `${y + blockH / 2}px`, width: `${nameW}px` });
      const cells = [];
      for (let i = 0; i < cols * per; i++) {
        const c = Math.floor(i / per), rr = i % per;
        const d = el("tl-c", "", root);
        Object.assign(d.style, { left: `${left + nameW + gapX + c * (cs + gap)}px`, top: `${y + rr * (cs + gap)}px`, width: `${cs}px`, height: `${cs}px`, borderRadius: `${cs * 0.18}px` });
        cells.push(d);
      }
      const num = el("tl-num", "", root);
      Object.assign(num.style, { left: `${left + nameW + gapX + gridW + gapX}px`, top: `${y + blockH / 2}px` });
      return { r, si, y, name, cells, num, col: role(r.color || ["data3", "data2", "data1"][si % 3]) };
    });
    const legend = e.legend ? el("tl-legend", esc(e.legend), root) : null;
    if (legend) Object.assign(legend.style, { left: `${84 * U}px`, top: `${116 * U}px` });
    let br = null;
    if (e.bracket) {
      br = { line: el("tl-br", "", root), lab: el("tl-brl", `${esc(e.bracket.label || "")}${e.bracket.sub ? `<br><span>${esc(e.bracket.sub)}</span>` : ""}`, root) };
      const a = rows[e.bracket.from ?? 0], b = rows[e.bracket.to ?? rows.length - 1];
      const bx = left + nameW + gapX + gridW + gapX + numW - 24 * U;
      Object.assign(br.line.style, { left: `${bx}px`, top: `${a.y + blockH / 2}px`, height: `${b.y - a.y}px`, width: `${20 * U}px` });
      Object.assign(br.lab.style, { left: `${bx + 36 * U}px`, top: `${(a.y + b.y) / 2 + blockH / 2}px` });
    }
    const fillAt = e.fillAt ?? e.tIn + 0.5, dur = e.fillDur ?? 2.2, stag = e.stagger ?? 0.35;
    const bAt = e.bracket?.at ?? fillAt + dur + stag * rows.length + 0.2;
    return { n: root, draw(t) {
      const v = ramp(t, e.tIn, e.tIn + 0.5) * (1 - ramp(t, e.tOut - 0.4, e.tOut + 0.1)); show(root, v); if (v <= 0) return;
      if (legend) legend.style.opacity = String(ramp(t, e.tIn + 0.2, e.tIn + 0.8));
      for (const R of rows) {
        const t0 = fillAt + R.si * stag; let filled = 0;
        R.name.style.opacity = String(ramp(t, e.tIn + R.si * 0.12, e.tIn + 0.5 + R.si * 0.12));
        R.cells.forEach((d, i) => {
          if (i >= (R.r.of ?? of)) { d.style.display = "none"; return; }
          const on = i < R.r.value; const ti = t0 + (i / (R.r.of ?? of)) * dur;
          const p = on ? ramp(t, ti, ti + 0.22) : 0; if (on && t >= ti + 0.11) filled++;
          d.style.background = on && p > 0 ? R.col : "transparent";
          d.style.borderColor = on && p > 0.5 ? R.col : C.hair;
          d.style.opacity = String(on ? 0.35 + 0.65 * p : ramp(t, e.tIn, e.tIn + 0.6));
          d.style.transform = `scale(${on ? 0.72 + 0.28 * p : 1})`;
          const hl = e.highlight && e.highlight.row === R.si && i >= e.highlight.from && i < R.r.value;
          d.style.boxShadow = hl ? `0 0 0 ${3 * U}px ${R.col}38` : "none";
          if (hl) d.style.opacity = String((0.35 + 0.65 * p) * 1);
          if (hl && t < bAt) d.style.boxShadow = `0 0 0 ${3 * U * ramp(t, bAt - 0.4, bAt)}px ${R.col}38`;
        });
        const of_ = R.r.of ?? of, n = Math.min(R.r.value, filled);
        R.num.innerHTML = `<b style="color:${R.si === (e.focus ?? -1) ? R.col : "inherit"}">${n}</b><span> / ${of_} · ${(n / of_ * 100).toFixed(R.r.decimals ?? 1)}%</span>`;
        R.num.style.opacity = String(ramp(t, t0 - 0.1, t0 + 0.3));
      }
      if (br) { const p = ramp(t, bAt, bAt + 0.5); br.line.style.opacity = String(p); br.line.style.transform = `scaleY(${0.6 + 0.4 * p})`; br.lab.style.opacity = String(ramp(t, bAt + 0.25, bAt + 0.75)); }
    } };
  };

  // ------------------------------------------------------------------ flow: a system as a living machine
  S.flow = (e, K) => {
    const { el, px, ramp, lin, mix, show, U, W, H, C, role, esc } = K;
    const root = el("scene flow", "", K.layer);
    const wallX = e.wall ? (e.wall.x ?? 0.69) * W : null;
    const A = e.area ? { x: e.area.x * U, y: e.area.y * U, w: e.area.w * U, h: e.area.h * U }
      : { x: 170 * U, y: 210 * U, w: (wallX ? wallX - 260 * U : W - 170 * U) - 170 * U, h: H - 210 * U - 330 * U };
    const svg = svgEl("svg", { width: W, height: H, style: "position:absolute;left:0;top:0;overflow:visible" }, root);
    const nodes = e.nodes;
    const loop = (e.layout || "loop") === "loop";
    // geometry: stadium (loop) or line (row). point(s) for s in [0,1)
    const r = A.h / 2, L = Math.max(0, A.w - 2 * r), P = 2 * L + 2 * Math.PI * r;
    const point = (s) => {
      if (!loop) return [A.x + s * A.w, A.y + A.h / 2];
      s = ((s % 1) + 1) % 1; let d = s * P;
      if (d < L) return [A.x + r + d, A.y];
      d -= L; if (d < Math.PI * r) { const a = -Math.PI / 2 + d / r; return [A.x + r + L + r * Math.cos(a), A.y + r + r * Math.sin(a)]; }
      d -= Math.PI * r; if (d < L) return [A.x + r + L - d, A.y + A.h];
      d -= L; const a = Math.PI / 2 + d / r; return [A.x + r + r * Math.cos(a), A.y + r + r * Math.sin(a)];
    };
    const sOf = nodes.map((n, i) => (n.s != null ? n.s : loop ? (e.start ?? 0.04) + i / nodes.length : nodes.length > 1 ? i / (nodes.length - 1) : 0.5));
    const idx = Object.fromEntries(nodes.map((n, i) => [n.id, i]));
    const poly = (s0, s1, n = 40) => { const pts = []; for (let k = 0; k <= n; k++) pts.push(point(mix(s0, s1, k / n))); return pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "); };
    // faint full track + build-in segments
    const track = loop ? svgEl("polyline", { points: poly(0, 1, 160), fill: "none", stroke: C.ink, "stroke-opacity": ".22", "stroke-width": 1.5, "stroke-dasharray": `2 ${8 * U}`, "stroke-linecap": "round" }, svg)
      : svgEl("line", { x1: A.x, y1: A.y + A.h / 2, x2: A.x + A.w, y2: A.y + A.h / 2, stroke: C.ink, "stroke-opacity": ".22", "stroke-width": 1.5, "stroke-dasharray": `2 ${8 * U}` }, svg);
    const segs = nodes.map((n, i) => {
      if (i === 0 && !loop) return null;
      const a = i === 0 ? sOf[nodes.length - 1] : sOf[i - 1], b = i === 0 ? sOf[0] + 1 : sOf[i];
      const pl = svgEl("polyline", { points: poly(a, b < a ? b + 1 : b), fill: "none", stroke: C.ink, "stroke-opacity": ".55", "stroke-width": 1.5 }, svg);
      const len = pl.getTotalLength ? pl.getTotalLength() : 1000; pl.style.strokeDasharray = `${len}`; pl.style.strokeDashoffset = `${len}`;
      return { pl, len, at: i === 0 ? nodes[nodes.length - 1].at : n.at }; // the closing segment appears with the last node
    });
    const nodeEls = nodes.map((n, i) => {
      const d = el("fl-node", `${esc(n.label)}${n.sub ? `<small>${esc(n.sub)}</small>` : ""}`, root);
      const [x, y] = point(sOf[i]); Object.assign(d.style, { left: `${x}px`, top: `${y}px` });
      return d;
    });
    const stamps = (e.stamps || []).map((s) => { const d = el("fl-stamp", esc(s.text), root); const [x, y] = point(sOf[idx[s.node]]); Object.assign(d.style, { left: `${x + (s.dx ?? 0) * U}px`, top: `${y + (s.dy ?? -58) * U}px`, color: role(s.color || "accent"), borderColor: role(s.color || "accent") }); return { s, d }; });
    // tokens: a real unit (a run, a request, a job) travelling the path
    const toks = (e.tokens || []).map((tk) => {
      const g = svgEl("g", {}, svg); const col = role(tk.color || "accent");
      const trail = Array.from({ length: 10 }, (_, k) => svgEl("polyline", { fill: "none", stroke: col, "stroke-width": 3.5 * U, "stroke-linecap": "round", "stroke-opacity": ((k + 1) / 10 * 0.75).toFixed(2) }, g));
      const head = el("fl-tok", "", root); head.style.background = col; head.style.boxShadow = `0 0 0 ${6 * U}px ${col}26`;
      const path = tk.path.map((id) => { if (!(id in idx)) console.error(`[lf] flow token: unknown node ${id}`); return sOf[idx[id]]; });
      const ss = [path[0]]; for (let k = 1; k < path.length; k++) { let b = path[k]; while (loop && b <= ss[k - 1]) b += 1; ss.push(b); }
      return { tk, trail, head, ss, col };
    });
    let wall = null, outs = [];
    if (e.wall) {
      wall = el("fl-wall", `<span>${esc(e.wall.label || "")}</span>`, root);
      Object.assign(wall.style, { left: `${wallX - 42 * U}px`, top: `${A.y - 60 * U}px`, height: `${A.h + 120 * U}px`, width: `${84 * U}px` });
      outs = (e.outside || []).map((o, k) => { const d = el("fl-out", `<h4>${esc(o.label)}</h4>${o.sub ? `<p>${esc(o.sub)}</p>` : ""}`, root);
        Object.assign(d.style, { left: `${wallX + 110 * U}px`, top: `${A.y + A.h / 2 - 70 * U + k * 170 * U}px`, width: `${Math.min(360 * U, W - wallX - 190 * U)}px` }); return { o, d }; });
      const [rx, ry] = point(loop ? 0.25 + (L / P) / 2 * 0 : 1); // rightmost point of the stadium
      const yMid = A.y + A.h / 2, xr = loop ? A.x + A.w : A.x + A.w;
      wall.conn = svgEl("line", { x1: xr, y1: yMid, x2: wallX + 140 * U, y2: yMid, stroke: C.ink, "stroke-opacity": ".35", "stroke-width": 1.5, "stroke-dasharray": `${4 * U} ${6 * U}` }, svg);
    }
    return { n: root, draw(t) {
      const v = ramp(t, e.tIn, e.tIn + 0.4) * (1 - ramp(t, e.tOut - 0.4, e.tOut + 0.1)); show(root, v); if (v <= 0) return;
      const first = Math.min(...nodes.map((n) => n.at ?? e.tIn));
      track.style.opacity = String(ramp(t, first, first + 0.8));
      nodes.forEach((n, i) => { const a = n.at ?? e.tIn + i * 0.3; const p = ramp(t, a, a + 0.45); nodeEls[i].style.opacity = String(p); nodeEls[i].style.transform = `translate(-50%,-50%) scale(${0.92 + 0.08 * p})`; });
      segs.forEach((g) => { if (!g) return; const a = (g.at ?? e.tIn) - 0.1; g.pl.style.strokeDashoffset = String(g.len * (1 - ramp(t, a, a + 0.5))); });
      for (const T of toks) {
        const t0 = T.tk.at, t1 = T.tk.arrive ?? T.tk.at + (T.tk.dur ?? 2.5);
        const vis = t >= t0 - 0.2 && t <= t1 + (T.tk.hold ?? 0.6);
        T.head.style.display = vis ? "block" : "none"; for (const tr of T.trail) tr.style.display = vis ? "inline" : "none"; if (!vis) continue;
        const f = ramp(t, t0, t1), sTot = T.ss[T.ss.length - 1] - T.ss[0];
        let sNow = T.ss[0] + f * sTot;
        // a token never runs ahead of the machine: it waits just before a node that hasn't been built yet
        for (let k = 1; k < T.ss.length; k++) { const nd = nodes[idx[T.tk.path[k]]]; if ((nd.at ?? e.tIn) > t) { sNow = Math.min(sNow, T.ss[k] - 0.03); break; } }
        const [x, y] = point(sNow);
        T.head.style.left = `${x}px`; T.head.style.top = `${y}px`; T.head.style.opacity = String(Math.min(lin(t, t0 - 0.2, t0 + 0.1), 1 - lin(t, t1 + (T.tk.hold ?? 0.6) - 0.3, t1 + (T.tk.hold ?? 0.6))));
        const tl = Math.min(0.08, sNow - T.ss[0]);
        T.trail.forEach((pl, k) => { const a = sNow - tl * (1 - k / 10), b = sNow - tl * (1 - (k + 1) / 10); pl.setAttribute("points", poly(a, b, 3)); });
        // node it is passing lights up in the token colour
        T.ss.forEach((s, k) => { const id = T.tk.path[k]; const ne = nodeEls[idx[id]]; if (!ne) return; const near = Math.abs(sNow - s) < 0.02 && t <= t1 + 0.2; ne.style.borderColor = near ? T.col : ""; ne.style.boxShadow = near ? `0 0 0 ${4 * U}px ${T.col}22` : ""; });
      }
      for (const { s, d } of stamps) { const p = ramp(t, s.at, s.at + 0.3); d.style.opacity = String(p); d.style.transform = `translate(-50%,-50%) rotate(-6deg) scale(${1.25 - 0.25 * p})`; }
      if (wall) { const a = e.wall.at ?? e.tIn; const p = ramp(t, a, a + 0.6); wall.style.opacity = String(p); wall.style.transform = `scaleY(${0.9 + 0.1 * p})`; wall.conn.style.opacity = String(p);
        outs.forEach(({ o, d }) => { const b = o.at ?? a + 0.4; const q = ramp(t, b, b + 0.5); d.style.opacity = String(q); d.style.transform = `translateY(${(1 - q) * 12 * U}px)`; }); }
    } };
  };

  // ------------------------------------------------------------------ diff: the one change that matters, typed in, with what's locked
  S.diff = (e, K) => {
    const { el, ramp, lin, show, U, W, H, C, role, esc } = K;
    const root = el("scene diff", "", K.layer);
    const cardW = Math.min(860 * U, W - 2 * 120 * U);
    const card = el("df-card", `<div class="df-hd"><span>${esc(e.title || "")}</span><span class="df-st">${e.status ? `● ${esc(e.status)}` : ""}</span></div>`, root);
    card.style.width = `${cardW}px`;
    const typeAt = e.typeAt ?? e.tIn + 0.9, typeDur = e.typeDur ?? 2.2;
    const total = (e.slots || []).reduce((a, s) => a + (s.add || []).join("").length, 0) || 1;
    let charBase = 0;
    const slots = (e.slots || []).map((s) => {
      const d = el(`df-slot${s.active ? " on" : " dim"}`, `<div class="df-k">${esc(s.name)}</div>` + (s.lines || []).map((l) => `<div class="df-ln">${esc(l)}</div>`).join(""), card);
      const adds = (s.add || []).map((l) => { const n = el("df-ln add", "", d); const start = charBase; charBase += l.length; return { l, n, start }; });
      return { s, d, adds };
    });
    const lockEls = (e.locked || []).map((lk, i) => { const d = el("df-lock", `${lock(C.ink3)}<div>${esc(lk.label)}${lk.sub ? `<small>${esc(lk.sub)}</small>` : ""}</div>`, root); return { lk, d, i }; });
    return { n: root, draw(t) {
      const v = ramp(t, e.tIn, e.tIn + 0.6) * (1 - ramp(t, e.tOut - 0.4, e.tOut + 0.1)); show(root, v); if (v <= 0) return;
      const ch = card.offsetHeight;
      const cx = (W - cardW) / 2, cy = e.y != null ? e.y * U : Math.max(150 * U, (H - 300 * U - ch) / 2 + 40 * U);
      card.style.transform = `translate(${cx}px, ${cy + (1 - ramp(t, e.tIn, e.tIn + 0.7)) * 16 * U}px)`;
      const typed = Math.round(total * lin(t, typeAt, typeAt + typeDur));
      for (const S_ of slots) {
        const act = S_.s.active ? ramp(t, typeAt - 0.5, typeAt) : 0;
        S_.d.style.setProperty("--act", String(act));
        S_.adds.forEach(({ l, n, start }) => {
          const k = Math.max(0, Math.min(l.length, typed - start));
          n.style.display = k > 0 ? "block" : "none";
          const caret = k > 0 && k < l.length || (k === l.length && start + l.length === total && t < typeAt + typeDur + 0.8 && Math.floor(t / 0.5) % 2 === 0);
          n.innerHTML = `<b>+</b> ${esc(l.slice(0, k))}${caret ? '<i class="df-caret"></i>' : ""}`;
        });
      }
      const st = card.querySelector(".df-st"); if (st) st.style.opacity = String(ramp(t, typeAt - 0.4, typeAt));
      // locked parts sit in two columns either side of the card
      const colL = cx - 70 * U, colR = cx + cardW + 70 * U, bw = Math.min(300 * U, cx - 110 * U);
      lockEls.forEach(({ d, i }) => {
        const leftSide = i % 2 === 0, row = Math.floor(i / 2);
        const a = (e.lockedAt ?? e.tIn + 0.3) + i * 0.15, p = ramp(t, a, a + 0.5);
        d.style.width = `${bw}px`; d.style.opacity = String(p);
        d.style.transform = `translate(${leftSide ? colL - bw : colR}px, ${cy + 40 * U + row * 140 * U + (1 - p) * 10 * U}px)`;
        d.style.display = bw > 140 * U ? "flex" : "none";
      });
    } };
  };

  // ------------------------------------------------------------------ counter: one number that matters, counted from a true start
  S.counter = (e, K) => {
    const { el, ramp, lin, show, U, W, H, role, esc } = K;
    const root = el("scene counter", `<div class="ct-n"></div><div class="ct-l">${esc(e.label || "")}</div>${e.sub ? `<div class="ct-s">${esc(e.sub)}</div>` : ""}`, K.layer);
    const num = root.querySelector(".ct-n"); num.style.fontSize = `${(e.size ?? 170) * U}px`; num.style.color = role(e.color || "ink");
    const at = e.countAt ?? e.tIn + 0.3, dur = e.countDur ?? (e.value === (e.from ?? 0) ? 0 : 1.3);
    return { n: root, draw(t) {
      const v = ramp(t, e.tIn, e.tIn + 0.5) * (1 - ramp(t, e.tOut - 0.4, e.tOut + 0.1)); show(root, v); if (v <= 0) return;
      const f = dur ? ramp(t, at, at + dur) : 1; const val = (e.from ?? 0) + ((e.value ?? 0) - (e.from ?? 0)) * f;
      num.textContent = `${e.prefix || ""}${fmtNum(val, e.decimals ?? 0)}${e.suffix || ""}`;
      const x = e.x != null ? e.x * U : W / 2, y = e.y != null ? e.y * U : H / 2 - 120 * U;
      root.style.transform = `translate(${x - root.offsetWidth / 2}px, ${y + (1 - ramp(t, e.tIn, e.tIn + 0.6)) * 14 * U}px)`;
    } };
  };

  // ------------------------------------------------------------------ compare: values with their uncertainty, never without it
  S.compare = (e, K) => {
    const { el, ramp, lin, show, U, W, H, role, esc, C } = K;
    const root = el("scene compare", "", K.layer);
    const items = e.items; const max = e.max ?? Math.max(...items.map((i) => i.hi ?? i.value)) * 1.08, min = e.min ?? 0;
    const labW = 300 * U, valW = 240 * U, barW = Math.min(980 * U, W - 2 * 150 * U - labW - valW - 80 * U);
    const left = (W - (labW + 40 * U + barW + 40 * U + valW)) / 2, rowH = 104 * U;
    const top = e.y != null ? e.y * U : (H - 300 * U - items.length * rowH) / 2 + 60 * U;
    const X = (v) => left + labW + 40 * U + ((v - min) / (max - min)) * barW;
    const rows = items.map((it, i) => {
      const y = top + i * rowH, col = role(it.color || ["data3", "data2", "data1"][i % 3]);
      const lab = el("cp-lab", `${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ""}`, root); Object.assign(lab.style, { left: `${left}px`, top: `${y}px`, width: `${labW}px` });
      const bar = el("cp-bar", "", root); Object.assign(bar.style, { left: `${X(min)}px`, top: `${y - 13 * U}px`, height: `${26 * U}px`, background: col });
      const ci = it.lo != null ? el("cp-ci", "", root) : null; if (ci) Object.assign(ci.style, { left: `${X(it.lo)}px`, width: `${X(it.hi) - X(it.lo)}px`, top: `${y - 1}px` });
      const val = el("cp-val", "", root); Object.assign(val.style, { left: `${left + labW + 40 * U + barW + 40 * U}px`, top: `${y}px` });
      return { it, i, lab, bar, ci, val, col };
    });
    const at = e.growAt ?? e.tIn + 0.4, dur = e.growDur ?? 1.2, stag = e.stagger ?? 0.25;
    return { n: root, draw(t) {
      const v = ramp(t, e.tIn, e.tIn + 0.5) * (1 - ramp(t, e.tOut - 0.4, e.tOut + 0.1)); show(root, v); if (v <= 0) return;
      for (const R of rows) {
        const a = at + R.i * stag, p = ramp(t, a, a + dur);
        R.lab.style.opacity = String(ramp(t, a - 0.3, a + 0.2));
        R.bar.style.width = `${Math.max(0, X(min + (R.it.value - min) * p) - X(min))}px`;
        R.val.innerHTML = `${fmtNum(R.it.value * p, e.decimals ?? 1)}${esc(e.unit || "")}${R.it.note ? `<span>${esc(R.it.note)}</span>` : ""}`;
        R.val.style.opacity = String(ramp(t, a, a + 0.3));
        if (R.ci) { const q = ramp(t, a + dur, a + dur + 0.4); R.ci.style.opacity = String(q); R.ci.style.transform = `scaleX(${q})`; }
      }
    } };
  };

  // ------------------------------------------------------------------ stamp: a decision, made visible
  S.stamp = (e, K) => {
    const { el, ramp, show, U, W, H, role, esc } = K;
    const d = el("scene fl-stamp solo", esc(e.text), K.layer); d.style.color = role(e.color || "accent"); d.style.borderColor = role(e.color || "accent");
    return { n: d, draw(t) {
      const p = ramp(t, e.tIn, e.tIn + 0.3) * (1 - ramp(t, e.tOut - 0.3, e.tOut)); show(d, p); if (p <= 0) return;
      d.style.left = `${(e.x ?? W / U / 2) * U}px`; d.style.top = `${(e.y ?? H / U / 2) * U}px`;
      d.style.transform = `translate(-50%,-50%) rotate(${e.rotate ?? -6}deg) scale(${1.25 - 0.25 * ramp(t, e.tIn, e.tIn + 0.3)})`;
    } };
  };

  // shared styles for the kit; colours come from palette roles through CSS variables set by runtime.js
  S.__css = (U, C) => `
  #LF .scene { position: absolute; inset: 0; display: none; }
  #LF .tl-name { position: absolute; transform: translateY(-50%); text-align: right; font-family: var(--lf-display); font-size: ${40 * U}px; line-height: 1; }
  #LF .tl-name small, #LF .cp-lab small { display: block; font-family: "LF Mono", monospace; font-size: ${13 * U}px; letter-spacing: .14em; text-transform: uppercase; color: ${C.ink3}; margin-top: ${8 * U}px; }
  #LF .tl-c { position: absolute; border: 1.5px solid ${C.hair}; box-sizing: border-box; }
  #LF .tl-num { position: absolute; transform: translateY(-50%); font-family: "LF Mono", monospace; font-size: ${34 * U}px; white-space: nowrap; }
  #LF .tl-num span { font-size: ${16 * U}px; color: ${C.ink3}; margin-left: ${8 * U}px; }
  #LF .tl-legend { position: absolute; font-family: "LF Mono", monospace; font-size: ${13 * U}px; letter-spacing: .14em; text-transform: uppercase; color: ${C.ink2}; }
  #LF .tl-br { position: absolute; border: 1.5px solid ${C.ink}; border-left: none; border-radius: 0 ${6 * U}px ${6 * U}px 0; transform-origin: 0 50%; }
  #LF .tl-brl { position: absolute; transform: translateY(-50%); font-family: "LF Mono", monospace; font-size: ${17 * U}px; line-height: 1.5; white-space: nowrap; }
  #LF .tl-brl span { color: ${C.ink3}; }
  #LF .fl-node { position: absolute; transform: translate(-50%,-50%); background: ${C.card}; border: 1.5px solid ${C.ink}; border-radius: 999px; padding: ${11 * U}px ${24 * U}px; font-family: var(--lf-display); font-size: ${30 * U}px; white-space: nowrap; }
  #LF .fl-node small { font-family: "LF Mono", monospace; font-size: ${11 * U}px; letter-spacing: .14em; text-transform: uppercase; color: ${C.ink3}; margin-left: ${10 * U}px; }
  #LF .fl-node { z-index: 2; } #LF .fl-stamp { z-index: 3; }
  #LF .fl-tok { z-index: 1; position: absolute; width: ${22 * U}px; height: ${22 * U}px; margin: -${11 * U}px 0 0 -${11 * U}px; border-radius: ${5 * U}px; }
  #LF .fl-stamp { position: absolute; font-family: "LF Mono", monospace; font-size: ${15 * U}px; letter-spacing: .2em; border: 2px solid; padding: ${5 * U}px ${12 * U}px; border-radius: 4px; background: ${C.paper}; white-space: nowrap; }
  #LF .fl-stamp.solo { display: none; inset: auto; }
  #LF .fl-wall { position: absolute; border-radius: ${14 * U}px; background: linear-gradient(90deg, ${C.glass1}, ${C.glass2}); border: 1px solid ${C.hair}; box-shadow: inset 0 0 0 1px ${C.glass1}, 0 20px 50px -30px rgba(18,20,24,.25); transform-origin: 50% 50%; }
  #LF .fl-wall span { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%) rotate(-90deg); font-family: "LF Mono", monospace; font-size: ${13 * U}px; letter-spacing: .3em; color: ${C.ink2}; white-space: nowrap; }
  #LF .fl-out { position: absolute; border: 1.5px dashed ${C.ink}; border-radius: ${16 * U}px; padding: ${22 * U}px ${24 * U}px; background: ${C.card}; }
  #LF .fl-out h4 { font-weight: 400; font-family: var(--lf-display); font-size: ${32 * U}px; margin: 0; }
  #LF .fl-out p { font-family: "LF Mono", monospace; font-size: ${13 * U}px; letter-spacing: .1em; text-transform: uppercase; color: ${C.ink3}; margin: ${6 * U}px 0 0; }
  #LF .df-card { position: absolute; left: 0; top: 0; border-radius: ${16 * U}px; background: ${C.card}; border: 1.5px solid ${C.ink}; box-shadow: 0 30px 70px -40px rgba(18,20,24,.35); overflow: hidden; }
  #LF .df-hd { display: flex; justify-content: space-between; padding: ${18 * U}px ${26 * U}px; border-bottom: 1px solid ${C.hair}; font-family: "LF Mono", monospace; font-size: ${15 * U}px; letter-spacing: .14em; text-transform: uppercase; color: ${C.ink2}; }
  #LF .df-st { color: ${C.accent}; }
  #LF .df-slot { padding: ${20 * U}px ${26 * U}px ${22 * U}px ${30 * U}px; border-bottom: 1px solid ${C.hair}; position: relative; --act: 0; }
  #LF .df-slot:last-child { border-bottom: none; }
  #LF .df-slot.on { background: color-mix(in srgb, ${C.accent} calc(var(--act) * 6%), transparent); }
  #LF .df-slot.on::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: ${4 * U}px; background: ${C.accent}; opacity: var(--act); }
  #LF .df-k { font-family: "LF Mono", monospace; font-size: ${14 * U}px; letter-spacing: .16em; text-transform: uppercase; color: ${C.ink3}; margin-bottom: ${10 * U}px; }
  #LF .df-slot.on .df-k { color: color-mix(in srgb, ${C.accent} calc(var(--act) * 100%), ${C.ink3}); }
  #LF .df-ln { font-family: "LF Mono", monospace; font-size: ${20 * U}px; line-height: 1.65; color: ${C.ink2}; white-space: pre-wrap; }
  #LF .df-slot.dim .df-ln { opacity: .5; }
  #LF .df-ln.add { color: ${C.ink}; } #LF .df-ln.add b { color: ${C.accent}; font-weight: 500; }
  #LF .df-caret { display: inline-block; width: ${11 * U}px; height: ${23 * U}px; background: ${C.ink}; transform: translateY(${3 * U}px); margin-left: 1px; }
  #LF .df-lock { position: absolute; left: 0; top: 0; height: ${104 * U}px; gap: ${16 * U}px; align-items: center; padding-left: ${22 * U}px; border: 1.5px dashed ${C.hair2}; border-radius: ${12 * U}px;
    background: repeating-linear-gradient(135deg, ${C.hatch} 0 2px, transparent 2px 9px); color: ${C.ink3}; font-family: var(--lf-display); font-size: ${28 * U}px; box-sizing: border-box; }
  #LF .df-lock small { display: block; font-family: "LF Mono", monospace; font-size: ${12 * U}px; letter-spacing: .14em; text-transform: uppercase; margin-top: ${4 * U}px; }
  #LF .ct-n { font-family: var(--lf-display); line-height: 1; text-align: center; letter-spacing: -0.02em; }
  #LF .ct-l { font-family: "LF Mono", monospace; font-size: ${16 * U}px; letter-spacing: .18em; text-transform: uppercase; color: ${C.ink2}; text-align: center; margin-top: ${18 * U}px; }
  #LF .ct-s { font-family: "LF Mono", monospace; font-size: ${13 * U}px; letter-spacing: .12em; text-transform: uppercase; color: ${C.ink3}; text-align: center; margin-top: ${8 * U}px; }
  #LF .scene.counter { inset: auto; left: 0; top: 0; }
  #LF .cp-lab { position: absolute; transform: translateY(-50%); text-align: right; font-family: var(--lf-display); font-size: ${34 * U}px; line-height: 1; }
  #LF .cp-bar { position: absolute; border-radius: ${4 * U}px; }
  #LF .cp-ci { position: absolute; height: 2px; background: ${C.ink}; transform-origin: 50% 50%; }
  #LF .cp-ci::before, #LF .cp-ci::after { content: ""; position: absolute; top: -${9 * U}px; width: 2px; height: ${20 * U}px; background: ${C.ink}; }
  #LF .cp-ci::before { left: 0; } #LF .cp-ci::after { right: 0; }
  #LF .cp-val { position: absolute; transform: translateY(-50%); font-family: "LF Mono", monospace; font-size: ${30 * U}px; white-space: nowrap; }
  #LF .cp-val span { display: block; font-size: ${13 * U}px; color: ${C.ink3}; letter-spacing: .1em; text-transform: uppercase; margin-top: ${4 * U}px; }
  `;
})();
