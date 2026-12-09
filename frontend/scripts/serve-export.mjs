import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";

const outDir = resolve(process.cwd(), "out");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/studyos";
const port = Number(process.env.PORT ?? 3100);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

const server = createServer((req, res) => {
  const urlPath = (req.url ?? "/").split("?")[0];
  if (urlPath === "/") {
    res.writeHead(302, { Location: `${basePath}/` });
    res.end();
    return;
  }
  if (!urlPath.startsWith(basePath)) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  let rel = urlPath.slice(basePath.length) || "/";
  if (rel.endsWith("/")) rel += "index.html";
  let filePath = join(outDir, rel);
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(outDir, rel, "index.html");
  }
  if (!filePath.startsWith(outDir) || !existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  const ext = extname(filePath);
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream" });
  createReadStream(filePath).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Serving ${outDir} at http://127.0.0.1:${port}${basePath}/`);
});
