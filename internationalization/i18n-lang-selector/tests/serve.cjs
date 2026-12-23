// A small static server for the tests: serves <dir> at <prefix> (default /scope/), 404 for anything missing, HEAD and Range like a host.
//   const { serve } = require('./serve.cjs'); const s = await serve(dir, { prefix: '/scope/' }); s.url; s.log; await s.close();
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
function serve(dir, { prefix = '/scope/', overrides = {}, missing = [] } = {}) {
  const log = [];
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0].split('#')[0]);
    log.push(q.method + ' ' + u);
    if (!u.startsWith(prefix)) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end('<p>404</p>'); }
    const relp = u.slice(prefix.length);
    if (missing.includes(relp)) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end('<p>404</p>'); }
    if (Object.prototype.hasOwnProperty.call(overrides, relp)) { const b = Buffer.from(overrides[relp]); r.writeHead(200, { 'content-type': TYPES[path.extname(relp)] || 'text/plain', 'content-length': b.length }); return r.end(q.method === 'HEAD' ? '' : b); }
    let p = path.join(dir, relp);
    if (u.endsWith('/')) p = path.join(p, 'index.html');
    else if (fs.existsSync(p) && fs.statSync(p).isDirectory()) { r.writeHead(301, { location: u + '/' }); return r.end(); }
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404, { 'content-type': 'text/html' }); return r.end('<p>404</p>'); }
    const buf = fs.readFileSync(p), type = TYPES[path.extname(p)] || 'application/octet-stream';
    const m = /bytes=(\d+)-(\d+)/.exec(q.headers.range || '');
    if (m) { const a = +m[1], b = Math.min(+m[2], buf.length - 1); r.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${buf.length}` }); return r.end(q.method === 'HEAD' ? '' : buf.slice(a, b + 1)); }
    r.writeHead(200, { 'content-type': type, 'content-length': buf.length, 'last-modified': fs.statSync(p).mtime.toUTCString() });
    r.end(q.method === 'HEAD' ? '' : buf);
  });
  return new Promise((res) => srv.listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${srv.address().port}${prefix}`, log, close: () => new Promise((z) => srv.close(z)) })));
}
module.exports = { serve };
