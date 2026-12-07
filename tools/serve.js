// Tiny local web server for testing in Chrome (no install needed):
//   node tools/serve.js      then open http://localhost:8080
//   stroke maker:            http://localhost:8080/tools/stroke-maker.html
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', 'www');
const PORT = Number(process.env.PORT) || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  // /tools/... is served from the project's tools folder (stroke maker); everything else from www/
  const isTool = p.startsWith('/tools/');
  const base = isTool ? path.join(ROOT, '..', 'tools') : ROOT;
  const file = path.normalize(path.join(base, isTool ? p.slice(6) : p));
  if (!file.startsWith(base)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

// If the port is busy (e.g. the app is already running in another window), try the next one.
let port = PORT;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && port < PORT + 20) {
    console.log('Port ' + port + ' is busy, trying ' + (port + 1) + '...');
    port++;
    server.listen(port);
  } else {
    console.error('Could not start the server: ' + err.message);
    process.exit(1);
  }
});
server.on('listening', () => console.log('Pattu Learn running at http://localhost:' + port + '   (Ctrl+C to stop)'));
server.listen(port);
