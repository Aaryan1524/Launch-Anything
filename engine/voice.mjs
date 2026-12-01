// Voice: one clip per spoken beat. Kokoro (local) by default; a file at voice/own/<beat-id>.wav (your recording,
// or a licensed TTS export) replaces that line. Unchanged lines are cached. Then voice.py trims, measures and
// verifies every line with Whisper (word timings drive the picture).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { resolveFilm } from "./resolve.mjs";
const ENGINE = dirname(fileURLToPath(import.meta.url));

export async function makeVoice(dir) {
  const film = JSON.parse(readFileSync(join(dir, "film.json"), "utf8"));
  film.__dir = dir;
  if (film.voice === false) { console.log("voice: off in film.json"); return null; }
  const cfg = { engine: "kokoro", voice: "af_heart", speed: 0.95, ...(film.voice || {}) };
  const draft = resolveFilm(film, null);
  mkdirSync(join(dir, "voice", "raw"), { recursive: true });
  const cachePath = join(dir, "voice", "cache.json");
  const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};
  let tts = null;
  const jobs = [];
  for (const v of draft.voice) {
    const own = join(dir, "voice", "own", `${v.id}.wav`);
    const key = createHash("sha1").update(JSON.stringify([cfg.voice, cfg.speed, v.text, existsSync(own) ? readFileSync(own).length : 0])).digest("hex").slice(0, 12);
    const raw = join(dir, "voice", "raw", `${v.id}.wav`);
    if (existsSync(own)) { jobs.push({ id: v.id, text: v.text, raw: own, own: true }); cache[v.id] = key; continue; }
    if (cache[v.id] !== key || !existsSync(raw)) {
      if (!tts) {
        const { KokoroTTS } = await import("kokoro-js");
        tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
      }
      const a = await tts.generate(v.text, { voice: cfg.voice, speed: cfg.speed });
      await a.save(raw);
      cache[v.id] = key;
      console.log(`  voice ${v.id}: generated`);
    }
    jobs.push({ id: v.id, text: v.text, raw });
  }
  writeFileSync(cachePath, JSON.stringify(cache, null, 1));
  writeFileSync(join(dir, "voice", "jobs.json"), JSON.stringify(jobs, null, 1));
  const py = join(ENGINE, ".venv", "bin", "python");
  const r = spawnSync(existsSync(py) ? py : "python3", [join(ENGINE, "py", "voice.py"), dir], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("voice.py failed (run scripts/setup.sh to install numpy/scipy/faster-whisper)");
  return JSON.parse(readFileSync(join(dir, "voice", "voice.json"), "utf8"));
}
