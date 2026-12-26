// Server Kota Kita: menyajikan game, menyambungkan layar (TV/laptop) dengan kamera (HP/iPad), dan menyimpan dunia.
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { WebSocketServer } from 'ws';
import selfsigned from 'selfsigned';

const AKAR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3200);
const PORT_AMAN = Number(process.env.PORT_AMAN || 3643);
const DEV = process.argv.includes('--dev');

const opsiBangun = {
  entryPoints: { layar: 'src/layar.js', kamera: 'src/kamera.js', pekerja: 'src/pekerja.js', 'pekerja-dunia': 'src/pekerja-dunia.js', gaya: 'src/gaya.css' },
  absWorkingDir: AKAR,
  outdir: 'dist',
  bundle: true,
  format: 'esm',
  target: ['es2020', 'chrome87', 'safari15'],
  minify: !DEV,
  sourcemap: DEV,
  loader: { '.woff2': 'file', '.woff': 'file' },
  logLevel: 'warning',
};
if (DEV) await (await esbuild.context(opsiBangun)).watch();
else await esbuild.build(opsiBangun);

const TIPE = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.map': 'application/json',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json',
};

// connect-src sengaja sempit: MediaPipe mencoba mengirim metrik pemakaian ke Google, dan di sini diblokir.
const CSP = [
  "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self'",
  "connect-src 'self' ws: wss: blob: data: https://storage.googleapis.com/mediapipe-models/", "object-src 'none'", "base-uri 'none'",
].join('; ');

export function alamatLan() {
  const semua = Object.entries(os.networkInterfaces()).flatMap(([nama, daftar]) =>
    (daftar || []).filter((a) => a.family === 'IPv4' && !a.internal).map((a) => ({ nama, ip: a.address })));
  const nilai = ({ nama, ip }) => (/^(en|eth|wl|wi)/i.test(nama) ? 0 : 5) + (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
  return semua.sort((a, b) => nilai(a) - nilai(b)).map((a) => a.ip);
}

// ---------- ruang: satu layar, satu atau lebih kamera ----------
const ruang = new Map();
const bersihkanKode = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
function ambilRuang(kode) {
  if (!ruang.has(kode)) ruang.set(kode, { layar: new Set(), kamera: new Map(), pesanLayar: null });
  return ruang.get(kode);
}
function kabari(r) {
  const hidup = [...r.kamera.values()].filter((k) => k.ws || Date.now() - k.terakhir < 4000).length;
  if (hidup === r.jumlahTerkabar) return;
  r.jumlahTerkabar = hidup;
  for (const l of r.layar) if (l.readyState === 1) l.send(JSON.stringify({ t: 'kamera', jumlah: hidup }));
}
function keLayar(r, teks) {
  for (const l of r.layar) if (l.readyState === 1 && l.bufferedAmount < 65536) l.send(teks);
}
setInterval(() => {
  for (const [kode, r] of ruang) {
    for (const [id, k] of r.kamera) if (!k.ws && Date.now() - k.terakhir > 4000) r.kamera.delete(id);
    kabari(r);
    if (!r.layar.size && !r.kamera.size) ruang.delete(kode);
  }
}, 1500).unref();

const wss = new WebSocketServer({ noServer: true, maxPayload: 262144 });
wss.on('connection', (ws, _req, { kode, peran, id }) => {
  const r = ambilRuang(kode);
  ws.hidup = true;
  ws.on('pong', () => { ws.hidup = true; });
  if (peran === 'layar') {
    r.layar.add(ws);
    r.jumlahTerkabar = undefined;
    ws.on('message', (d) => {
      const teks = d.toString();
      r.pesanLayar = teks;
      for (const k of r.kamera.values()) k.ws ? k.ws.send(teks) : (k.antre = teks);
    });
    ws.on('close', () => r.layar.delete(ws));
  } else {
    r.kamera.set(id, { ws, terakhir: Date.now() });
    if (r.pesanLayar) ws.send(r.pesanLayar);
    ws.on('message', (d) => keLayar(r, d.toString()));
    ws.on('close', () => { if (r.kamera.get(id)?.ws === ws) r.kamera.delete(id); kabari(r); });
  }
  kabari(r);
});
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.hidup) { ws.terminate(); continue; }
    ws.hidup = false;
    ws.ping();
  }
}, 10000).unref();

function saatUpgrade(req, soket, kepala) {
  const u = new URL(req.url, 'http://x');
  const kode = bersihkanKode(u.searchParams.get('ruang'));
  const peran = u.searchParams.get('peran') === 'layar' ? 'layar' : 'kamera';
  // Halaman web lain tidak boleh menumpang ke soket lokal ini
  const asal = req.headers.origin ? new URL(req.headers.origin).hostname : null;
  const tuanRumah = (req.headers.host || '').replace(/:\d+$/, '');
  if (u.pathname !== '/ws' || !kode || (asal && asal !== tuanRumah)) return soket.destroy();
  wss.handleUpgrade(req, soket, kepala, (ws) =>
    wss.emit('connection', ws, req, { kode, peran, id: u.searchParams.get('id') || Math.random().toString(36) }));
}

function kirimBerkas(res, berkas, tembolok) {
  fs.stat(berkas, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Tidak ada'); }
    res.writeHead(200, {
      'content-type': TIPE[path.extname(berkas)] || 'application/octet-stream', 'content-length': st.size,
      'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
      'cache-control': tembolok ? 'public, max-age=86400' : 'no-cache',
    });
    fs.createReadStream(berkas).pipe(res);
  });
}

// ---------- simpanan dunia: satu berkas per dunia, di folder simpanan/ ----------
const SIMPANAN = process.env.SIMPANAN || path.join(AKAR, 'simpanan');
const BATAS_SIMPANAN = 12e6;
function urusDunia(req, res, slot) {
  const berkas = path.join(SIMPANAN, slot + '.kota');
  const selesai = (kode) => { if (!res.headersSent) { res.writeHead(kode); res.end(); } };
  const asal = req.headers.origin ? new URL(req.headers.origin).host : null;
  if (asal && asal !== req.headers.host) return selesai(403);
  if (req.method === 'GET') return fs.existsSync(berkas) ? kirimBerkas(res, berkas) : selesai(204);
  if (req.method === 'DELETE') return fs.rm(berkas, { force: true }, (e) => selesai(e ? 500 : 204));
  if (req.method !== 'PUT') return selesai(405);
  const potong = [];
  let n = 0;
  req.on('data', (d) => { n += d.length; if (n > BATAS_SIMPANAN) { selesai(413); req.destroy(); } else potong.push(d); });
  req.on('end', () => {
    // Tulis ke berkas sementara dulu, supaya listrik mati di tengah jalan tidak merusak kota
    const sementara = `${berkas}.${Date.now()}.tmp`;
    try {
      fs.mkdirSync(SIMPANAN, { recursive: true });
      fs.writeFileSync(sementara, Buffer.concat(potong));
      fs.renameSync(sementara, berkas);
      selesai(204);
    } catch (e) { console.error('Gagal menyimpan dunia:', e.message); selesai(500); }
  });
}

function dalam(akar, sisa) {
  const p = path.normalize(path.join(akar, sisa));
  return p.startsWith(akar + path.sep) ? p : null;
}

function tangani(req, res) {
  const u = new URL(req.url, 'http://x');
  let jalan;
  try { jalan = decodeURIComponent(u.pathname); } catch { res.writeHead(400); return res.end(); }

  if (jalan === '/api/info') {
    const ip = alamatLan();
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify({ ip: ip[0] || null, semua: ip, port: PORT, portAman: PORT_AMAN }));
  }
  // Cadangan untuk iPhone: Safari sering menolak WebSocket bila sertifikatnya buatan sendiri
  if (jalan === '/api/kirim' && req.method === 'POST') {
    const kode = bersihkanKode(u.searchParams.get('ruang'));
    const id = String(u.searchParams.get('id') || '').slice(0, 32);
    if (!kode || !id) { res.writeHead(400); return res.end(); }
    let isi = '';
    req.on('data', (d) => { isi += d; if (isi.length > 262144) req.destroy(); });
    req.on('end', () => {
      const r = ambilRuang(kode);
      let k = r.kamera.get(id);
      if (!k || k.ws) { k = { ws: null, antre: r.pesanLayar }; r.kamera.set(id, k); }
      k.terakhir = Date.now();
      kabari(r);
      for (const baris of isi.split('\n')) if (baris) keLayar(r, baris);
      const balas = k.antre || '';
      k.antre = null;
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-layar': String(r.layar.size) });
      res.end(balas);
    });
    return;
  }
  const slot = /^\/api\/dunia\/(kota|alam|datar)$/.exec(jalan)?.[1];
  if (slot) return urusDunia(req, res, slot);
  if (jalan === '/' || jalan === '/tv') return kirimBerkas(res, path.join(AKAR, 'public/index.html'));
  if (jalan === '/kamera') return kirimBerkas(res, path.join(AKAR, 'public/kamera.html'));
  if (jalan.startsWith('/mp/')) {
    const p = dalam(path.join(AKAR, 'node_modules/@mediapipe/tasks-vision/wasm'), jalan.slice(4));
    return p ? kirimBerkas(res, p, true) : (res.writeHead(404), res.end());
  }
  if (jalan.startsWith('/dist/')) {
    const p = dalam(path.join(AKAR, 'dist'), jalan.slice(6));
    return p ? kirimBerkas(res, p) : (res.writeHead(404), res.end());
  }
  const p = dalam(path.join(AKAR, 'public'), jalan.slice(1));
  return p ? kirimBerkas(res, p) : (res.writeHead(404), res.end());
}

async function sertifikat() {
  const map = path.join(AKAR, '.sertifikat');
  const berkas = path.join(map, 'tls.json');
  const ips = ['127.0.0.1', ...alamatLan()];
  try {
    const s = JSON.parse(fs.readFileSync(berkas, 'utf8'));
    if (ips.every((i) => s.ips.includes(i)) && s.sampai > Date.now() + 864e5) return s;
  } catch { /* belum ada */ }
  const sampai = Date.now() + 365 * 864e5;
  const hasil = await selfsigned.generate([{ name: 'commonName', value: 'Kota Kita' }], {
    keySize: 2048, algorithm: 'sha256', notAfterDate: new Date(sampai),
    extensions: [
      { name: 'basicConstraints', cA: false },
      { name: 'keyUsage', digitalSignature: true, keyEncipherment: true },
      { name: 'extKeyUsage', serverAuth: true },
      { name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }, ...ips.map((ip) => ({ type: 7, ip }))] },
    ],
  });
  const s = { key: hasil.private, cert: hasil.cert, ips, sampai };
  fs.mkdirSync(map, { recursive: true, mode: 0o700 });
  fs.writeFileSync(berkas, JSON.stringify(s), { mode: 0o600 });
  return s;
}

const biasa = http.createServer(tangani).on('upgrade', saatUpgrade);
const { key, cert } = await sertifikat();
const aman = https.createServer({ key, cert }, tangani).on('upgrade', saatUpgrade);
for (const [s, p] of [[biasa, PORT], [aman, PORT_AMAN]]) {
  s.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `Port ${p} sedang dipakai program lain. Coba: PORT=3300 PORT_AMAN=3743 npm start` : e.message);
    process.exit(1);
  });
}
await new Promise((ok) => aman.listen(PORT_AMAN, ok));
biasa.listen(PORT, () => {
  const ip = alamatLan()[0];
  console.log(`
  KOTA KITA siap.

  Laptop ini      http://localhost:${PORT}
  Browser TV      ${ip ? `http://${ip}:${PORT}/tv` : '(belum tersambung Wi-Fi)'}
  HP atau iPad    ${ip ? `https://${ip}:${PORT_AMAN}/kamera` : '(belum tersambung Wi-Fi)'}

  HP dan TV harus satu Wi-Fi dengan laptop. Tekan Ctrl+C untuk berhenti.
`);
});
