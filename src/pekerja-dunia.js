// Pekerja dunia: menyimpan salinan balok, menghitung cahaya, dan membuat jala tiap potong 16x16 di luar layar utama.
import { S, H } from './blok.js';
import { buatDunia } from './pembuat.js';
import { hitungCahaya } from './cahaya.js';
import { jalaPotong } from './jala.js';

const L = new Uint8Array(S * S * H);
let B = null, kotor = new Set(), segera = new Set(), pusat = [8, 8], radius = 7, jadwal = false, versi = 0, sudah = false;

const saluran = new MessageChannel();
saluran.port1.onmessage = kerja;
const lanjut = () => { if (!jadwal && (kotor.size || segera.size || !sudah)) { jadwal = true; saluran.port2.postMessage(0); } };

function kerja() {
  jadwal = false;
  let k = null;
  if (segera.size) { for (k of segera) break; segera.delete(k); } else {
    let min = (radius + 0.5) ** 2; // yang jauh dibiarkan sampai pemain mendekat, supaya TV tidak keberatan
    for (const c of kotor) { const d = ((c & 15) - pusat[0]) ** 2 + ((c >> 4) - pusat[1]) ** 2; if (d < min) { min = d; k = c; } }
  }
  if (k == null) { if (!sudah) { sudah = true; self.postMessage({ t: 'beres', versi }); } return; }
  kotor.delete(k);
  const j = jalaPotong(B, L, k & 15, k >> 4), pindah = [];
  for (const e of [j.padat, j.kaca, j.air]) if (e) pindah.push(e.pos.buffer, e.uv.buffer, e.cah.buffer, e.ind.buffer);
  self.postMessage({ t: 'potong', k, versi, ...j }, pindah);
  lanjut();
}

function mulai(isi) {
  B = isi;
  versi++;
  hitungCahaya(B, L);
  kotor = new Set(Array.from({ length: 256 }, (_, i) => i));
  segera.clear();
  sudah = false;
  const salin = B.slice();
  self.postMessage({ t: 'dunia', B: salin, versi }, [salin.buffer]);
  lanjut();
}

function ubah(daftar, nilai) {
  let x0 = S, z0 = S, x1 = 0, z1 = 0;
  for (let a = 0; a < daftar.length; a++) {
    const i = daftar[a], x = i & 255, z = (i >> 8) & 255;
    B[i] = nilai[a];
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  const tandai = (a, b, c, d) => { for (let z = Math.max(0, b) >> 4; z <= Math.min(S - 1, d) >> 4; z++) for (let x = Math.max(0, a) >> 4; x <= Math.min(S - 1, c) >> 4; x++) segera.add((z << 4) | x); };
  tandai(x0 - 1, z0 - 1, x1 + 1, z1 + 1);
  const a = Math.max(0, x0 - 15), b = Math.max(0, z0 - 15), c = Math.min(S - 1, x1 + 15), d = Math.min(S - 1, z1 + 15), w = c - a + 1, h = d - b + 1;
  const lama = new Uint8Array(w * h * H);
  for (let y = 0, o = 0; y < H; y++) for (let z = b; z <= d; z++, o += w) { const i = (y << 16) | (z << 8) | a; lama.set(L.subarray(i, i + w), o); }
  hitungCahaya(B, L, a, b, c, d);
  // Hanya potong yang cahayanya benar-benar berubah yang dibuat ulang
  const beda = new Uint8Array(w * h);
  for (let y = 0, o = 0; y < H; y++) for (let z = 0; z < h; z++) { const i = (y << 16) | ((z + b) << 8) | a; for (let x = 0; x < w; x++, o++) if (lama[o] !== L[i + x]) beda[z * w + x] = 1; }
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (beda[z * w + x]) tandai(a + x - 1, b + z - 1, a + x + 1, b + z + 1);
  lanjut();
}

self.onmessage = ({ data }) => {
  if (data.t === 'buat') mulai(buatDunia(data.jenis));
  else if (data.t === 'muat') mulai(data.B);
  else if (data.t === 'ubah') ubah(data.i, data.n);
  else if (data.t === 'pusat') { pusat = data.p; radius = data.r; lanjut(); } else if (data.t === 'lepas') { for (const k of data.k) kotor.add(k); }
};
