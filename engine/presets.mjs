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
