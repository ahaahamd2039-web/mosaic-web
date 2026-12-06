// 確認用の簡易サーバー（Node.js 標準モジュールのみ）
// 使い方: node serve.js [ポート番号]
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const port = Number(process.argv[2]) || 8000;
const root = __dirname;
// 配信を許可するファイルの種類（serve.js などのスクリプトは配信しない）
const types = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.slice(1);
  const file = path.join(root, rel);
  // ルート直下の許可された種類のファイルだけを配信する
  if (rel.includes('/') || rel.includes('\\') || !types[path.extname(rel)]) {
    res.writeHead(404); res.end('Not Found'); return;
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => {
  console.log('起動しました。iPhone の Safari で次のいずれかを開いてください。');
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list) {
      if (i.family === 'IPv4' && !i.internal) console.log(`  http://${i.address}:${port}`);
    }
  }
});
