// v2 clock extension (injected after clock.js). Locks the two media v1 had to switch off:
//   • CSS animations & transitions → every frame each Animation is paused and seeked to (virtual now − its start)
//   • <video> → paused, then seeked to its timeline position; the recorder awaits __lfSyncMedia() before capture
// Proven by probe (Phase 0): CSS x = 250 px at virtual 500 ms over 3.75 s wall (v1 drifted to 1000 px);
// video.currentTime = 0.500 exactly (v1 froze at 0).
(() => {
  const starts = new WeakMap();
  const syncAnimations = () => {
    const now = window.__now();
    for (const a of document.getAnimations ? document.getAnimations() : []) {
      if (!starts.has(a)) starts.set(a, now); // first seen = its start (wall time that elapsed during load is discarded)
      try { a.pause(); a.currentTime = Math.max(0, now - starts.get(a)); } catch {}
    }
  };
  // seize animations on every clock step, so none can run on wall time between frames
  const adv = window.__advance;
  window.__advance = (ms) => { adv(ms); syncAnimations(); };
  // videos: data-lf-start (seconds, virtual) sets when playback began; default = when first seen
  const vStarts = new WeakMap();
  window.__lfSyncMedia = async () => {
    syncAnimations();
    const now = window.__now() / 1000;
    const waits = [];
    for (const v of document.querySelectorAll("video")) {
      if (!vStarts.has(v)) vStarts.set(v, v.dataset.lfStart != null ? Number(v.dataset.lfStart) : now);
      if (v.dataset.lfManual === "1") continue; // a shot module seeks this one itself
      const dur = Number.isFinite(v.duration) ? v.duration : Infinity;
      let target = (now - vStarts.get(v)) * (Number(v.dataset.lfRate) || 1) + (Number(v.dataset.lfOffset) || 0);
      target = v.loop && Number.isFinite(dur) && dur > 0 ? target % dur : Math.min(Math.max(0, target), Math.max(0, dur - 0.001));
      if (!v.paused) v.pause();
      if (Math.abs(v.currentTime - target) > 0.0005 && v.readyState >= 1) {
        waits.push(new Promise((res) => { const done = () => res(); v.addEventListener("seeked", done, { once: true }); setTimeoutReal(done, 1500); }));
        v.currentTime = target;
      }
    }
    if (waits.length) await Promise.all(waits);
  };
  const setTimeoutReal = window.__realSetTimeout || ((f, ms) => Promise.resolve().then(f));
  // shot modules can seek a video exactly and await it
  window.__lfSeekVideo = (v, t) => new Promise((res) => {
    if (!v.paused) v.pause();
    if (Math.abs(v.currentTime - t) < 0.0005) return res();
    v.addEventListener("seeked", () => res(), { once: true }); setTimeoutReal(res, 1500); v.currentTime = t;
  });
})();
