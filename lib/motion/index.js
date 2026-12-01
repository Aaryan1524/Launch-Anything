// lf/motion — GSAP (free since 2025, incl. SplitText, MorphSVG, DrawSVG, Flip, CustomEase) wired for
// deterministic film: every timeline is PAUSED and driven by seek(shotTime); nothing runs on the ticker.
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText.js";
import { CustomEase } from "gsap/CustomEase.js";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin.js";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin.js";
import { Flip } from "gsap/Flip.js";
gsap.registerPlugin(SplitText, CustomEase, DrawSVGPlugin, MorphSVGPlugin, Flip);
gsap.ticker.lagSmoothing(0);
// force3D off: promoted GPU layers get re-rasterised on wall-clock heuristics, which made moving text differ between runs
gsap.config({ autoSleep: 60, force3D: false });

export { gsap, SplitText, CustomEase, DrawSVGPlugin, MorphSVGPlugin, Flip };

/** A paused timeline. Drive it from render(): seek(tl, state.shotTime). */
export const timeline = (vars = {}) => gsap.timeline({ paused: true, ...vars });
export const seek = (tl, t) => { tl.seek(Math.max(0, t), false); };

/** Register the film's named eases from director.motion.eases ({ enter: "expo.out", settle: "M0,0 C…" }). */
export function eases(director) {
  const out = {};
  for (const [name, def] of Object.entries(director?.motion?.eases || {})) {
    if (/^M\s*0/.test(def)) { CustomEase.create(`lf-${name}`, def); out[name] = `lf-${name}`; } else out[name] = def;
  }
  return out;
}

/** SplitText with film defaults: chars/words/lines, masked lines so letters never peek (v1 rule #4). */
export function split(el, { type = "lines,words,chars", mask = "lines", ...rest } = {}) {
  return SplitText.create(el, { type, mask, linesClass: "lf-line", wordsClass: "lf-word", charsClass: "lf-char", ...rest });
}

/** Common, tasteful text entrances. Returns the timeline for chaining. at = seconds into the shot. */
export function typeIn(tl, el, { at = 0, style = "rise", ease = "expo.out", dur = 0.9, stagger = 0.035 } = {}) {
  const s = split(el, { type: style === "chars-rise" ? "lines,chars" : "lines,words" });
  const units = style === "chars-rise" ? s.chars : s.words;
  if (style === "rise" || style === "chars-rise") tl.from(units, { yPercent: 115, duration: dur, ease, stagger }, at);
  else if (style === "fade-up") tl.from(units, { y: 24, autoAlpha: 0, duration: dur, ease, stagger }, at);
  else if (style === "weight") tl.from(units, { fontVariationSettings: '"wght" 100', autoAlpha: 0.2, duration: dur * 1.4, ease, stagger }, at);
  else if (style === "slam") tl.from(units, { scale: 1.6, autoAlpha: 0, duration: dur * 0.45, ease: "power4.out", stagger: stagger * 0.6, transformOrigin: "50% 60%" }, at);
  return s;
}

/** Decode/scramble text deterministically (no Math.random): rng from ctx. */
export function scramble(el, finalText, p, rng, glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") {
  const n = finalText.length, k = Math.floor(p * n);
  let s = finalText.slice(0, k);
  for (let i = k; i < n; i++) s += finalText[i] === " " ? " " : glyphs[Math.floor(rng() * glyphs.length)];
  el.textContent = s;
}
