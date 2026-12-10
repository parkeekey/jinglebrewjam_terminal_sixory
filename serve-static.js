// Zero-dependency static server for the exported site (out/), basePath aware.
// Usage: node serve-static.js [port]
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "out");
const BASE = "/jinglebrewjam_terminal_sixory";
const PORT = Number(process.argv[2] || process.env.PORT || 3010);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function resolveFile(urlPath) {
  let p = urlPath.split("?")[0].split("#")[0];
  if (p === BASE) p = "/";
  if (p.startsWith(BASE + "/")) p = p.slice(BASE.length);
  if (!p.startsWith("/")) p = "/" + p;
  p = decodeURIComponent(p);

  const candidates = [];
  if (p.endsWith("/")) candidates.push(path.join(ROOT, p, "index.html"));
  else {
    candidates.push(path.join(ROOT, p));
    candidates.push(path.join(ROOT, p + ".html"));
    candidates.push(path.join(ROOT, p, "index.html"));
  }
  for (const c of candidates) {
    const norm = path.normalize(c);
    if (!norm.startsWith(ROOT)) continue;
    try {
      if (fs.statSync(norm).isFile()) return norm;
    } catch {
      /* keep looking */
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  const file = resolveFile(req.url || "/");
  if (!file) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("404 " + req.url);
    return;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    "content-type": MIME[ext] || "application/octet-stream",
    "cache-control": "no-store",
  });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`static out/ → http://127.0.0.1:${PORT}${BASE}/`);
});
