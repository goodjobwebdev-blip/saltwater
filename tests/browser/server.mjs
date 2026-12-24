import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const dist = new URL('../../dist/', import.meta.url);
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  woff: 'font/woff',
};

createServer(async (request, response) => {
  // Serve only the flat game directory, with no fallback at the site root.
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  const match = /^\/saltwater\/(?:([\w.-]+\.(html|css|js|woff)))?$/.exec(path);
  if (!match) return response.writeHead(404).end();

  try {
    const data = await readFile(new URL(match[1] || 'index.html', dist));
    response.writeHead(200, { 'Content-Type': types[match[2] || 'html'] }).end(data);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(4173, '127.0.0.1');
