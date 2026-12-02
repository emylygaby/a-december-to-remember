/* Optional local preview only. The published site needs no Node.js or backend. */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'};
export function startServer(port = 8000) {
  const server = createServer(async (request, response) => {
    try {
      if (!['GET','HEAD'].includes(request.method)) {
        response.writeHead(405).end(); return;
      }
      let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const prefix = '/a-december-to-remember';
      if (pathname === prefix) { response.writeHead(301, {Location:prefix + '/'}).end(); return; }
      if (pathname.startsWith(prefix + '/')) pathname = pathname.slice(prefix.length);
      if (pathname.split('/').some(segment => segment.startsWith('.') || segment === 'node_modules')) throw new Error('Private path');
      let target = resolve(root, '.' + pathname);
      if (target !== resolve(root) && !target.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('Outside workspace');
      if ((await stat(target)).isDirectory()) target = resolve(target, 'index.html');
      const content = await readFile(target);
      response.writeHead(200, {'Content-Type':mime[extname(target)] || 'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch {
      response.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'}).end('Arquivo não encontrado.');
    }
  });
  return new Promise((resolveServer, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolveServer(server));
  });
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const server = await startServer(Number(process.argv[2] || 8000));
  console.log(`Diário disponível em http://127.0.0.1:${server.address().port}`);
  console.log('Encerre com Ctrl+C. Nenhum arquivo é enviado para fora do computador.');
}
