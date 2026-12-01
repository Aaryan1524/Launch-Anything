// lf doctor — every dependency, labelled CORE (required) or POWER-UP (optional; a fallback is active without it).
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";

const ENGINE = dirname(fileURLToPath(import.meta.url));
const PY = existsSync(join(ENGINE, ".venv/bin/python")) ? join(ENGINE, ".venv/bin/python") : "python3";
const run = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: "utf8" }); return r.status === 0 ? (r.stdout || r.stderr || "").trim().split("\n")[0] : null; };
const pyHas = (mod) => run(PY, ["-c", `import ${mod}; print(getattr(${mod}, "__version__", "ok"))`]);
const nodeHas = (m) => existsSync(join(ENGINE, "node_modules", m, "package.json")) ? JSON.parse(spawnSync("cat", [join(ENGINE, "node_modules", m, "package.json")], { encoding: "utf8" }).stdout).version : null;
const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
const blender = ["/Applications/Blender.app/Contents/MacOS/Blender", "/usr/bin/blender"].find(existsSync) || (run("which", ["blender"]) || null);

export function doctor() {
  const rows = [
    ["CORE", "Node.js ≥ 20", run("node", ["--version"]), "brew install node"],
    ["CORE", "Chrome / Chromium", chrome, "install Google Chrome, or set CHROME_PATH"],
    ["CORE", "FFmpeg (libx264)", run("ffmpeg", ["-version"])?.slice(0, 30), "brew install ffmpeg"],
    ["CORE", "puppeteer-core (recorder)", nodeHas("puppeteer-core"), `cd ${ENGINE} && npm install`],
    ["CORE", "Python venv: numpy + scipy (score)", pyHas("numpy") && pyHas("scipy"), `bash ${join(ENGINE, "..", "scripts", "setup.sh")}`],
    ["CORE", "Kokoro TTS (kokoro-js)", nodeHas("kokoro-js"), `cd ${ENGINE} && npm install`],
    ["CORE", "Whisper (faster-whisper)", pyHas("faster_whisper"), `${PY} -m pip install faster-whisper`],
    ["CORE", "GSAP (motion lib)", nodeHas("gsap"), `cd ${ENGINE} && npm install gsap`],
    ["POWER-UP", "librosa (beat grid; JS onset fallback)", pyHas("librosa"), `${PY} -m pip install librosa`],
    ["POWER-UP", "Three.js (stage3d)", nodeHas("three"), `cd ${ENGINE} && npm install three`],
    ["POWER-UP", "Shiki + shiki-magic-move (code morphs)", nodeHas("shiki") && nodeHas("shiki-magic-move"), `cd ${ENGINE} && npm install shiki shiki-magic-move`],
    ["POWER-UP", "Rough.js + D3 (diagrams)", nodeHas("roughjs") && nodeHas("d3"), `cd ${ENGINE} && npm install roughjs d3`],
    ["POWER-UP", "Playwright (scripted UI capture)", nodeHas("playwright-core"), `cd ${ENGINE} && npm install playwright-core`],
    ["POWER-UP", "Charm VHS (terminal capture)", run("vhs", ["--version"]), "brew install vhs"],
    ["POWER-UP", "Blender (3D hero clips)", blender, "brew install --cask blender"],
    ["POWER-UP", "Chatterbox (expressive local TTS)", pyHas("chatterbox"), `${PY} -m pip install chatterbox-tts`],
    ["POWER-UP", "ACE-Step (local music model)", pyHas("acestep"), "see github.com/ace-step/ACE-Step (large download)"],
    ["POWER-UP", "Times New Roman (editorial-print medium)", existsSync("/System/Library/Fonts/Supplemental/Times New Roman.ttf") ? "system" : null, "falls back to Tinos / Liberation Serif"],
  ];
  let missingCore = 0;
  for (const [tier, name, ok, fix] of rows) {
    if (!ok && tier === "CORE") missingCore++;
    console.log(`  ${ok ? "ok  " : tier === "CORE" ? "MISS" : "off "}  ${tier.padEnd(8)}  ${name}${ok && typeof ok === "string" && ok.length < 40 ? `  (${ok})` : ""}${ok ? "" : `\n              → ${fix}${tier === "POWER-UP" ? "   (fallback active)" : ""}`}`);
  }
  console.log(missingCore ? `\ndoctor: ${missingCore} CORE dependency missing — install it before rendering` : "\ndoctor: all CORE dependencies present");
  return missingCore ? 1 : 0;
}
