import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';

const root = resolve(process.env.ANU_WEB_ROOT ?? 'apps/mobile/dist');
const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 8085);
const mimeTypes = {
  '.css': 'text/css', '.html': 'text/html', '.ico': 'image/x-icon', '.jpg': 'image/jpeg',
  '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method ?? '')) {
    response.writeHead(405, { allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    let file = resolve(root, `.${pathname}`);
    if (file !== root && !file.startsWith(`${root}${sep}`)) {
      response.writeHead(403).end('Forbidden');
      return;
    }
    try {
      if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html');
      await stat(file);
    } catch {
      if (extname(pathname)) {
        response.writeHead(404).end('Not found');
        return;
      }
      file = resolve(root, 'index.html');
    }
    const contentType = mimeTypes[extname(file)] ?? 'application/octet-stream';
    response.writeHead(200, {
      'cache-control': extname(file) === '.html' ? 'no-cache' : 'public, max-age=3600',
      'content-type': `${contentType}; charset=utf-8`,
      'x-content-type-options': 'nosniff',
    });
    if (request.method === 'HEAD') { response.end(); return; }
    await pipeline(createReadStream(file), response);
  } catch (error) {
    if (!response.headersSent) response.writeHead(400).end('Bad request');
    else response.destroy(error instanceof Error ? error : undefined);
  }
});

server.listen(port, host, () => console.log(`ANU_WEB_READY http://${host}:${port}`));
