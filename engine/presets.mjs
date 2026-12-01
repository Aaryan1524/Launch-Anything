// Platform presets. Sizes are CSS pixels; renders use 2× device pixels for the master and deliver 1×.
// Duration targets are what performs, not hard platform limits (those change; check before posting).
export const PRESETS = {
  x:        { w: 1920, h: 1080, fps: 30, target: [30, 60],  hardMax: 140, label: "X / Twitter (16:9)" },
  linkedin: { w: 1920, h: 1080, fps: 30, target: [45, 90],  hardMax: 600, label: "LinkedIn (16:9)" },
  "linkedin-portrait": { w: 1080, h: 1350, fps: 30, target: [30, 75], hardMax: 600, label: "LinkedIn feed (4:5)" },
  youtube:  { w: 1920, h: 1080, fps: 30, target: [60, 150], hardMax: 3600, label: "YouTube (16:9)" },
  vertical: { w: 1080, h: 1920, fps: 30, target: [20, 40],  hardMax: 60,  label: "Reels / Shorts / TikTok (9:16)" },
  square:   { w: 1080, h: 1080, fps: 30, target: [20, 45],  hardMax: 140, label: "Square (1:1)" },
  "web-hero": { w: 1920, h: 1080, fps: 30, target: [10, 20], hardMax: 30, label: "Website hero loop (silent)" },
};
export function preset(name) {
  const p = PRESETS[name];
  if (!p) throw new Error(`unknown format preset "${name}". Use one of: ${Object.keys(PRESETS).join(", ")}`);
  return { name, ...p };
}

// v2 multi-aspect: one film.json → several platform cuts. safe = platform HUD insets (px) every shot must keep text out of.
export const ASPECTS = {
  "16:9": { w: 1920, h: 1080, safe: { top: 54, right: 96, bottom: 70, left: 96 } },
  "4:5":  { w: 1080, h: 1350, safe: { top: 70, right: 64, bottom: 150, left: 64 } },
  "1:1":  { w: 1080, h: 1080, safe: { top: 64, right: 64, bottom: 96, left: 64 } },
  "9:16": { w: 1080, h: 1920, safe: { top: 230, right: 90, bottom: 420, left: 64 } },
};
export const aspectOf = (p) => { const r = p.w / p.h; return r > 1.6 ? "16:9" : r > 0.95 ? "1:1" : r > 0.7 ? "4:5" : "9:16"; };
