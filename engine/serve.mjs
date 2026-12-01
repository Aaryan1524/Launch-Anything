// Tiny static server for v2 renders: module shots need http (ES modules + import maps), and <video> seeking
// needs byte-range requests. Routes: /engine/ /lib/ /nm/ (engine node_modules) /fonts/ /film/ (the film folder).
import http from "node:http";
import { createReadStream, statSync, existsSync } from "node:fs";
import { join, extname, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ENGINE = dirname(fileURLToPath(import.meta.url));
const SKILL = join(ENGINE, "..");
const MIME = { ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".html": "text/html", ".css": "text/css",
  ".woff2": "font/woff2", ".ttf": "font/ttf", ".wasm": "application/wasm", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime",
  ".wav": "audio/wav", ".mp3": "audio/mpeg", ".glsl": "text/plain", ".txt": "text/plain", ".map": "application/json" };

export function serve(filmDir) {
  const roots = { engine: ENGINE, lib: join(SKILL, "lib"), nm: join(ENGINE, "node_modules"), fonts: join(ENGINE, "assets", "fonts"), film: filmDir };
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const [, root, ...rest] = url.split("/");
    const base = roots[root];
    const file = base ? normalize(join(base, ...rest)) : null;
    if (!file || !file.startsWith(base) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end("not found"); }
    const size = statSync(file).size, type = MIME[extname(file).toLowerCase()] || "application/octet-stream";
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
    if (range) {
      const start = range[1] ? Number(range[1]) : 0, end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      res.writeHead(206, { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
      return createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, "Content-Length": size }); createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) })));
}
