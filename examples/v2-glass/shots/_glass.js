// shared helpers for this film: word times (shot time), a per-frame seeded rng (pure in t), the lit black ground
export const wordAt = (ctx, re, fallback) => { const w = ctx.words.find((x) => re.test(x.n ?? String(x.w).toLowerCase().replace(/[^a-z0-9]/g, ""))); return (w ? w.t0 : ctx.shot.t0 + fallback) - ctx.shot.t0; };
export const frameRng = (t, salt = 1) => { let a = (Math.floor(t * 30) * 2654435761 + salt * 97) | 0; return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
export async function ground(ctx, amount = 0.012) {
  ctx.container.style.background = "var(--bg)"; const c = ctx.director.color;
  const { shaderLayer } = await ctx.lib("shaders");
  return shaderLayer(ctx, { program: "mesh", colors: [c.bg, c.data[2], c.bg, c.data[2]], amount });
}
export const clamp = (v) => Math.min(1, Math.max(0, v));
