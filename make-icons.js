// アイコン生成スクリプト（Node.js 標準モジュールのみ）
// 使い方: node make-icons.js
// 夕焼け色のグラデーションを粗いブロックで表現し、中央に明るい円を置いたデザイン
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const GRID = 8;        // ブロック数（縦横）
const GAP = 0.025;     // ブロック間の隙間（アイコン幅に対する比率）
const BG = [17, 17, 17];
const FROM = [255, 126, 95];
const TO = [106, 61, 232];
const SUN = [255, 226, 154];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// ブロック (i, j) の色
function blockColor(i, j) {
  const cx = (GRID - 1) / 2;
  const dist = Math.hypot(i - cx, j - cx);
  if (dist < 1.9) return mix(SUN, FROM, dist / 1.9 * 0.6);
  return mix(FROM, TO, (i + j) / (2 * (GRID - 1)));
}

// size x size の RGBA ピクセルを生成
function render(size) {
  const buf = Buffer.alloc(size * size * 4);
  const cell = size / GRID;
  const gap = size * GAP / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = Math.min(GRID - 1, Math.floor(x / cell));
      const j = Math.min(GRID - 1, Math.floor(y / cell));
      const fx = x - i * cell, fy = y - j * cell;
      const inGap = fx < gap || fx > cell - gap || fy < gap || fy > cell - gap;
      const [r, g, b] = inGap ? BG : blockColor(i, j);
      const o = (y * size + x) * 4;
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
    }
  }
  return buf;
}

// ---- PNG エンコード ----
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;   // 8bit, RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;   // フィルタなし
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputs = { 'icon-32.png': 32, 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 };
for (const [name, size] of Object.entries(outputs)) {
  fs.writeFileSync(path.join(__dirname, name), encodePng(size, render(size)));
  console.log(`作成: ${name} (${size}x${size})`);
}
