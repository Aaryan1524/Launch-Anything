// Runs before the page's own scripts: capture the Visualize Studio scene controller so beats can drive it.
(() => {
  let scene;
  Object.defineProperty(globalThis, "STUDIO_SCENE", { configurable: true, get() { return scene; },
    set(v) { const orig = v.mount; scene = { ...v, mount(...a) { const c = orig(...a); window.__ctrl = c; return c; } }; } });
})();
