import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { DEFAULT_BASE_PATH, DEFAULT_SERVE_PORT, DIST_DIR } from './lib/constants.mjs';
import { normalizeBasePath } from './templates/layout.mjs';

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
});

const port = Number(process.env.PORT || DEFAULT_SERVE_PORT);
const basePath = normalizeBasePath(process.env.BASE_PATH ?? DEFAULT_BASE_PATH);
const distRoot = path.resolve(DIST_DIR);

function resolveSafeFilePath(requestPathname) {
  let relativePath = requestPathname;
  if (basePath) {
    if (requestPathname === '/') {
      return { redirect: `${basePath}/` };
    }
    if (!requestPathname.startsWith(`${basePath}/`) && requestPathname !== basePath) {
      return { status: 404 };
    }
    if (requestPathname === basePath) {
      return { redirect: `${basePath}/` };
    }
    relativePath = requestPathname.slice(basePath.length);
  }

  const decoded = decodeURIComponent(relativePath).replace(/^\/+/, '');
  const candidate = path.resolve(distRoot, decoded);

  if (candidate !== distRoot && !candidate.startsWith(`${distRoot}${path.sep}`)) {
    return { status: 403 };
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const indexPath = path.join(candidate, 'index.html');
    return fs.existsSync(indexPath) ? { filePath: indexPath } : { status: 404 };
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return { filePath: candidate };
  }

  return { status: 404 };
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url || '/', `http://127.0.0.1:${port}`);
  const resolution = resolveSafeFilePath(url.pathname);

  if (resolution.redirect) {
    response.writeHead(302, { Location: resolution.redirect });
    response.end();
    return;
  }

  if (!resolution.filePath) {
    const code = resolution.status || 404;
    response.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(`${code} Not Found`);
    return;
  }

  const ext = path.extname(resolution.filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  response.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(resolution.filePath).pipe(response);
});

server.listen(port, '127.0.0.1', () => {
  const displayUrl = `http://127.0.0.1:${port}${basePath}/`;
  process.stdout.write(`Serving ${distRoot} at ${displayUrl}\n`);
});
