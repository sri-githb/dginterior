// Tiny static server:  node serve.mjs   →  http://localhost:8080
// Needed (instead of double-clicking index.html) so the browser may load the 3D model file.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".txt": "text/plain" };
const port = process.env.PORT || 8080;
createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
    let f = join(root, p); if ((await stat(f).catch(() => null))?.isDirectory()) f = join(f, "index.html");
    const data = await readFile(f);
    res.writeHead(200, { "Content-Type": types[extname(f).toLowerCase()] || "application/octet-stream" }); res.end(data);
  } catch { res.writeHead(404); res.end("Not found"); }
}).listen(port, () => console.log("DG Interiors running at http://localhost:" + port));
