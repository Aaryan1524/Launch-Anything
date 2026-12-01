// Virtual clock, injected before any page script runs. The recorder advances time per frame, so motion is exact
// no matter how slow the capture is. Also exposes a hook so a shot's preload can capture app internals.
(() => {
  let now = 0;
  const t0 = Date.now();
  let rafId = 0, rafs = new Map(), timerId = 0;
  const timers = new Map();
  performance.now = () => now;
  Date.now = () => t0 + now;
  window.requestAnimationFrame = (cb) => { rafs.set(++rafId, cb); return rafId; };
  window.cancelAnimationFrame = (i) => { rafs.delete(i); };
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++timerId, { at: now + Math.max(0, +ms || 0), fn, a }); return timerId; };
  window.clearTimeout = (i) => { timers.delete(i); };
  window.setInterval = (fn, ms = 0, ...a) => { const id = ++timerId; const every = Math.max(1, +ms || 1); timers.set(id, { at: now + every, fn, a, every }); return id; };
  window.clearInterval = (i) => { timers.delete(i); };
  window.__now = () => now;
  window.__advance = (ms) => {
    const target = now + ms;
    for (let guard = 0; guard < 10000; guard++) {
      let next = null;
      for (const [id, t] of timers) if (t.at <= target && (!next || t.at < next[1].at)) next = [id, t];
      if (!next) break;
      const [id, t] = next;
      now = Math.max(now, t.at);
      if (t.every) t.at += t.every; else timers.delete(id);
      try { if (typeof t.fn === "function") t.fn(...t.a); } catch (e) { console.error("[lf] timer", e?.message || e); }
    }
    now = target;
    const cbs = rafs; rafs = new Map();
    for (const cb of cbs.values()) { try { cb(now); } catch (e) { console.error("[lf] raf", e?.message || e); } }
  };
  // CSS animations and transitions run on the compositor clock; the runtime disables them and drives motion itself.
  // Media: pause autoplaying audio/video so the page stays silent and deterministic.
  document.addEventListener("play", (e) => { try { e.target.pause(); } catch {} }, true);
})();
