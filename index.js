'use strict';

const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pipeline } = require('node:stream/promises');

const HOST = '0.0.0.0';
const gameDir = path.join(__dirname, 'cyber-drone-ops');
const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.ttf':'font/ttf', '.woff2':'font/woff2',
  '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.ico':'image/x-icon'
};
const publicFiles = new Set(['index.html','style.css','game.js','audio.js','art.js','render.js','ui.js']);

// Chỉ cho phép các tệp chạy game, kể cả khi triển khai kèm thư mục Git và tests.
function publicName(rawURL) {
  const raw = rawURL.split('?',1)[0];
  if (!raw.startsWith('/') || /%2f|%5c/i.test(raw)) return null;
  let name;
  try { name = decodeURIComponent(raw); } catch { return null; }
  name = name.replace(/^\/cyber-drone-ops\//, '/').slice(1) || 'index.html';
  if (publicFiles.has(name)) return name;
  if (/^assets\/[a-z0-9_-]+\.(ttf|woff2|svg|webp|png|ico)$/i.test(name)) return name;
  return null;
}
function fail(res, status, message) {
  if (res.headersSent) { res.destroy(); return; }
  res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});
  res.end(message);
}
async function handle(req, res) {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow','GET, HEAD');return fail(res,405,'Method not allowed');
  }
  if (req.url.split('?',1)[0]==='/cyber-drone-ops') {
    res.writeHead(308,{'Location':'/cyber-drone-ops/'});res.end();return;
  }
  const name = publicName(req.url);
  if (!name) return fail(res,404,'Not found');
  let file;
  try {
    const root = await fs.realpath(gameDir);
    const full = path.join(root,name);
    if (await fs.realpath(full) !== full) return fail(res,404,'Not found');
    file = await fs.open(full,'r');
    const stat = await file.stat();
    if (!stat.isFile()) return fail(res,404,'Not found');
    res.writeHead(200,{'Content-Type':mime[path.extname(name).toLowerCase()],
      'Content-Length':stat.size,'Cache-Control':'no-cache'});
    if (req.method==='HEAD') res.end();
    else await pipeline(file.createReadStream({autoClose:false}),res);
  } catch (error) {
    if (['ENOENT','ENOTDIR','EACCES','ELOOP'].includes(error.code)) return fail(res,404,'Not found');
    if (res.destroyed || error.code==='ERR_STREAM_PREMATURE_CLOSE') return;
    console.error('Static file error',error.code || 'IO');fail(res,500,'Internal server error');
  } finally { await file?.close(); }
}
function createServer() {
  return http.createServer((req,res)=>{
    handle(req,res).catch(()=>fail(res,500,'Internal server error'));
  });
}
function start() {
  const raw = process.env.PORT || process.env.SERVER_PORT || '3000';
  if (!/^\d+$/.test(raw) || Number(raw)<1 || Number(raw)>65535) {
    console.error('Invalid server port');process.exitCode=1;return;
  }
  const server=createServer();
  server.on('error',error=>{console.error('Server error',error.code || 'IO');process.exitCode=1;});
  server.listen(Number(raw),HOST,()=>console.log('Cyber Drone Ops listening on '+HOST+':'+server.address().port));
  function shutdown(){
    server.close(()=>console.log('Server stopped'));
    setTimeout(()=>server.closeAllConnections(),5000).unref();
  }
  process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
}
if (require.main===module) start();
module.exports = {createServer,publicName};
