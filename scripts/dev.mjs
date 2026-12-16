import http from 'node:http';
import { readFile, watch } from 'node:fs/promises';
import path from 'node:path';
import { buildAll, ROOT } from './build.mjs';

/**
 * Tiny zero-dependency dev server with rebuild-on-change.
 * Usage: npm run dev  ->  http://localhost:5173
 */
const PORT = Number(process.env.PORT || 5173);

await buildAll();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const filePath = path.resolve(ROOT, rel);
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch (err) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`[dev] Aurora Noël running at http://localhost:${PORT}`);
});

let timer = null;
let watching = false;

async function watchSrc() {
  if (watching) return;
  watching = true;
  try {
    const watcher = watch(path.join(ROOT, 'src'), { recursive: true });
    for await (const event of watcher) {
      if (!/\.(js|css|html)$/.test(event.filename || '')) continue;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          await buildAll();
          console.log(`[dev] rebuilt after ${event.filename}`);
        } catch (err) {
          console.error('[dev] build failed:', err.message);
        }
      }, 80);
    }
  } catch (err) {
    console.warn('[dev] file watching unavailable:', err.message);
  }
}

watchSrc();
