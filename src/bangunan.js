// Bangunan jadi: dari pohon sampai pencakar langit, lengkap dengan isinya. Muka bangunan menghadap selatan (+z).
// Lapis y=0 menggantikan permukaan tanah, jadi lantainya rata dengan jalan.
import { ID, KOSONGKAN, DEF, putarId } from './blok.js';

const X = KOSONGKAN;
const id = (n) => { if (typeof n === 'number') return n; const i = ID[n]; if (i == null) throw new Error('Balok tidak dikenal: ' + n); return i; };

export class Rancangan {
  constructor(w, h, d, isi) { this.w = w; this.h = h; this.d = d; this.isi = isi || new Uint8Array(w * h * d); }
  baca(x, y, z) { return x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.h || z >= this.d ? 0 : this.isi[(y * this.d + z) * this.w + x]; }
  s(x, y, z, n) { if (x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.h && z < this.d) this.isi[(y * this.d + z) * this.w + x] = id(n); return this; }
  k(x0, y0, z0, x1, y1, z1, n) { const i = id(n); for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.s(x, y, z, i); return this; }
  /** Empat dinding keliling, dalamnya dikosongkan. */
  ruang(x0, y0, z0, x1, y1, z1, n) { this.k(x0, y0, z0, x1, y1, z1, n); return this.k(x0 + 1, y0, z0 + 1, x1 - 1, y1, z1 - 1, X); }
  pintu(x, z, r = 2, y = 1) { return this.s(x, y, z, ID.pintu + r).s(x, y + 1, z, ID.pintu + 4 + r); }
  /** Atap pelana memanjang di sumbu x. */
  atap(x0, y, z0, x1, z1, bahan, dinding) {
    const u = ID['undak' + bahan];
    let a = z0, b = z1, t = y;
    while (a < b) { this.k(x0, t, a, x1, t, a, u + 2); this.k(x0, t, b, x1, t, b, u); if (b - a > 2 && dinding) { for (const x of [x0 + 1, x1 - 1]) this.k(x, t, a + 1, x, t, b - 1, dinding); this.k(x0 + 2, t, a + 1, x1 - 2, t, b - 1, X); } a++; b--; t++; }
    if (a === b) this.k(x0, t, a, x1, t, a, 'pelat' + bahan);
    return this;
  }
  /** Atap limas empat sisi. */
  limas(x0, y, z0, x1, z1, bahan) {
    const u = ID['undak' + bahan];
    for (let t = y; x0 <= x1 && z0 <= z1; x0++, z0++, x1--, z1--, t++) {
      this.k(x0, t, z0, x1, t, z1, bahan);
      this.k(x0, t, z0, x1, t, z0, u + 2).k(x0, t, z1, x1, t, z1, u).k(x0, t, z0, x0, t, z1, u + 1).k(x1, t, z0, x1, t, z1, u + 3);
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) this.s(x, t, z, 'pelat' + bahan);
    }
    return this;
  }
  tempel(lain, ox, oy, oz) { for (let y = 0; y < lain.h; y++) for (let z = 0; z < lain.d; z++) for (let x = 0; x < lain.w; x++) { const n = lain.baca(x, y, z); if (n) this.s(ox + x, oy + y, oz + z, n); } return this; }
  /** Putar 90 derajat searah jarum jam, r kali. */
  putar(r = 1) {
    let a = this;
    for (r &= 3; r; r--) {
      const b = new Rancangan(a.d, a.h, a.w);
      for (let y = 0; y < a.h; y++) for (let z = 0; z < a.d; z++) for (let x = 0; x < a.w; x++) { const n = a.baca(x, y, z); if (n) b.s(a.d - 1 - z, y, x, n === X ? X : putarId(n, 1)); }
      a = b;
    }
    return a;
  }
}
const R = (w, h, d) => new Rancangan(w, h, d);

function rumahKecil(tembok = 'catkrem', atap = 'genteng') {
  const r = R(11, 10, 11);
  r.k(0, 0, 0, 10, 0, 10, 'rumput').k(1, 0, 1, 9, 0, 8, 'tegel').k(5, 0, 9, 5, 0, 10, 'conblock').k(0, 1, 9, 10, 9, 10, X);
  r.ruang(1, 1, 1, 9, 4, 7, tembok).k(1, 1, 1, 9, 1, 1, 'batubulat').k(2, 4, 2, 8, 4, 6, X);
  for (const [x, z] of [[1, 1], [9, 1], [1, 7], [9, 7]]) r.k(x, 1, z, x, 4, z, 'batang');
  r.pintu(5, 7).k(3, 2, 7, 3, 3, 7, 'kaca').k(7, 2, 7, 7, 3, 7, 'kaca').k(1, 2, 4, 1, 3, 4, 'kaca').k(9, 2, 4, 9, 3, 4, 'kaca').k(4, 3, 1, 6, 3, 1, 'kaca');
  r.atap(0, 5, 0, 10, 8, atap, tembok);
  r.s(2, 1, 2, ID.kasur + 2).s(3, 1, 2, 'lemari').s(8, 1, 2, 'kompor').s(7, 1, 2, 'kulkas').s(2, 1, 5, ID.sofa + 1).s(8, 1, 5, ID.tv + 3).s(5, 1, 3, 'meja').s(4, 1, 3, ID.kursi + 1).s(5, 4, 4, 'lampuputih');
  r.k(1, 1, 8, 1, 3, 8, 'pagar').k(9, 1, 8, 9, 3, 8, 'pagar').s(3, 1, 8, 'potbunga').s(7, 1, 8, 'potbunga').s(1, 1, 10, 'bungamerah').s(2, 1, 10, 'bungakuning').s(9, 1, 10, 'bungamerah').s(8, 1, 10, 'bungakuning');
  return r;
}

function rumahTingkat(tembok = 'catputih', atap = 'gentengbiru') {
  const r = R(14, 15, 13), a = atap === 'gentengbiru' ? 'semen' : 'genteng';
  r.k(0, 0, 0, 13, 0, 12, 'rumput').k(1, 0, 1, 12, 0, 9, 'keramik').k(6, 0, 10, 7, 0, 12, 'conblock').k(0, 1, 10, 13, 14, 12, X);
  for (const y of [1, 5]) {
    r.ruang(1, y, 1, 12, y + 2, 9, tembok).k(1, y + 3, 1, 12, y + 3, 9, y === 1 ? 'papantua' : tembok);
    for (const x of [3, 4, 9, 10]) r.k(x, y + 1, 9, x, y + 1 + (y > 1 ? 1 : 0), 9, 'kaca').k(x, y + 1, 1, x, y + 1, 1, 'kaca');
    for (const x of [1, 12]) r.k(x, y + 1, 4, x, y + 1, 6, 'kaca');
  }
  r.k(6, 1, 9, 7, 2, 9, X).pintu(6, 9).pintu(7, 9).k(6, 3, 9, 7, 3, 9, 'papantua');
  r.k(5, 4, 10, 8, 4, 11, 'papantua').k(5, 1, 11, 5, 3, 11, 'marmer').k(8, 1, 11, 8, 3, 11, 'marmer').k(5, 5, 11, 8, 5, 11, 'pagarbesi').s(5, 5, 10, 'pagarbesi').s(8, 5, 10, 'pagarbesi').pintu(6, 9, 2, 5);
  for (let i = 0; i < 4; i++) { r.s(10 - i, 1 + i, 2, ID.undakpapan + 3); if (i) r.k(10 - i, 1, 2, 10 - i, i, 2, 'papan'); r.k(10 - i, Math.max(4, 2 + i), 2, 10 - i, 4, 2, i === 3 ? ID.undakpapan + 3 : X); }
  r.atap(0, 9, 0, 13, 10, a, tembok);
  r.s(2, 1, 7, ID.sofa + 1).s(2, 1, 6, ID.sofa + 1).s(11, 1, 7, ID.tv + 3).k(3, 1, 5, 4, 1, 5, 'karpetmerah').s(11, 1, 4, 'kulkas').s(11, 1, 5, 'kompor').s(2, 1, 3, 'rakbuku').s(2, 2, 3, 'rakbuku');
  r.s(2, 5, 2, ID.kasur + 2).s(3, 5, 2, ID.kasur + 2).s(11, 5, 7, 'lemari').s(11, 6, 7, 'lemari').s(2, 5, 7, 'meja').s(2, 6, 7, ID.komputer + 1).s(3, 5, 7, ID.kursi + 3).s(6, 3, 5, 'lampuputih').s(6, 7, 5, 'lampuputih');
  r.k(0, 1, 12, 4, 1, 12, 'pagar').k(9, 1, 12, 13, 1, 12, 'pagar').s(1, 1, 11, 'bungamerah').s(12, 1, 11, 'bungakuning').s(2, 1, 11, 'daun').s(11, 1, 11, 'daun');
  return r;
}

function rumahModern() {
  const r = R(15, 10, 13);
  r.k(0, 0, 0, 14, 0, 12, 'rumput').k(1, 0, 1, 13, 0, 8, 'papantua').k(1, 0, 9, 5, 0, 12, 'conblock').k(0, 1, 9, 14, 9, 12, X);
  r.ruang(1, 1, 1, 13, 3, 8, 'catputih').k(1, 4, 1, 13, 4, 9, 'catabutua').ruang(6, 5, 1, 13, 7, 9, 'catputih').k(5, 8, 1, 14, 8, 9, 'catabutua');
  r.k(7, 1, 8, 12, 3, 8, 'kaca').k(7, 5, 9, 12, 7, 9, 'kaca').k(13, 2, 3, 13, 2, 6, 'kaca').k(13, 6, 4, 13, 6, 7, 'kaca').k(2, 1, 8, 4, 3, 8, 'seng').pintu(6, 8).s(6, 3, 8, 'papantua');
  r.k(1, 5, 1, 5, 5, 1, 'pagarbesi').k(1, 5, 2, 1, 5, 9, 'pagarbesi').k(2, 5, 9, 5, 5, 9, 'pagarbesi').pintu(6, 5, 3, 5).k(12, 1, 2, 12, 7, 2, ID.panjat).s(12, 4, 2, ID.panjat).k(12, 5, 2, 12, 7, 2, ID.panjat);
  r.k(13, 1, 9, 13, 3, 9, 'catabutua').s(9, 1, 3, ID.sofa + 2).s(10, 1, 3, ID.sofa + 2).s(9, 1, 6, ID.tv).k(8, 1, 4, 11, 1, 5, 'karpetbiru').s(7, 1, 2, 'kulkas').s(8, 1, 2, 'kompor').s(9, 3, 4, 'lampuputih').s(9, 5, 4, ID.kasur + 2).s(8, 5, 4, ID.kasur + 2).s(7, 5, 3, 'lemari').s(9, 7, 6, 'lampuputih').s(3, 3, 4, 'lampuputih').s(2, 5, 3, 'potbunga').s(3, 5, 7, 'potbunga');
  r.k(9, 0, 10, 13, 0, 11, 'air').k(7, 1, 12, 14, 1, 12, 'daun');
  return r;
}

/** Gedung bertingkat umum: lobi, kantor atau kamar tiap lantai, tangga panjat sampai atap. */
function gedung({ w, d, lantai, tembok, kaca, isi = 'kantor', mahkota }) {
  const T = 4, r = R(w, 1 + lantai * T + 9, d), cx = w >> 1;
  r.k(0, 0, 0, w - 1, 0, d - 1, 'trotoar');
  for (let l = 0; l < lantai; l++) {
    const y = 1 + l * T;
    r.k(1, y - 1, 1, w - 2, y - 1, d - 2, l ? 'keramik' : 'marmer').ruang(1, y, 1, w - 2, y + 2, d - 2, l ? kaca : 'kaca').ruang(1, y + 3, 1, w - 2, y + 3, d - 2, tembok);
    if (l) r.k(1, y - 1, 1, w - 2, y - 1, d - 2, 'keramik').k(1, y - 1, 1, w - 2, y - 1, 1, tembok).k(1, y - 1, d - 2, w - 2, y - 1, d - 2, tembok).k(1, y - 1, 1, 1, y - 1, d - 2, tembok).k(w - 2, y - 1, 1, w - 2, y - 1, d - 2, tembok);
    for (let x = 1; x < w; x += 4) for (const z of [1, d - 2]) r.k(x, y, z, x, y + 2, z, tembok);
    for (let z = 1; z < d; z += 4) for (const x of [1, w - 2]) r.k(x, y, z, x, y + 2, z, tembok);
    r.k(w - 2, y, 1, w - 2, y + 2, 1, tembok).k(w - 2, y, d - 2, w - 2, y + 2, d - 2, tembok).k(1, y, d - 2, 1, y + 2, d - 2, tembok);
    for (let x = 4; x < w - 3; x += 4) for (let z = 4; z < d - 3; z += 4) r.s(x, y + 2, z, 'lampuputih');
    if (!l) { r.k(cx - 2, y, 3, cx + 2, y, 3, 'marmer').s(cx, y + 1, 3, ID.komputer).s(3, y, d - 4, ID.sofa + 1).s(3, y, d - 5, ID.sofa + 1).s(w - 4, y, d - 4, 'potbunga').k(cx - 1, y, d - 5, cx + 1, y, d - 3, 'karpetmerah'); continue; }
    if (isi === 'kantor') for (let x = 4; x < w - 4; x += 3) for (let z = 4; z < d - 3; z += 4) r.s(x, y, z, 'meja').s(x, y + 1, z, ID.komputer + 2).s(x, y, z + 1, ID.kursi);
    else for (let x = 3; x < w - 3; x += 4) { r.s(x, y, 3, ID.kasur + 2).s(x + 1, y, 3, 'lemari').s(x, y, d - 4, ID.sofa).s(x, y, d - 6 > 5 ? d - 6 : 5, ID.tv + 2); }
  }
  r.k(cx - 1, 1, d - 2, cx + 1, 3, d - 2, X).pintu(cx - 1, d - 2).pintu(cx, d - 2).pintu(cx + 1, d - 2).k(cx - 2, 4, d - 1, cx + 2, 4, d - 1, tembok);
  const y = 1 + lantai * T;
  r.k(1, y - 1, 1, w - 2, y - 1, d - 2, tembok).k(2, 1, 2, 2, y - 1, 2, ID.panjat + 3);
  for (let i = 1; i <= w - 2; i++) r.s(i, y, 1, tembok).s(i, y, d - 2, tembok);
  for (let i = 1; i <= d - 2; i++) r.s(1, y, i, tembok).s(w - 2, y, i, tembok);
  if (mahkota === 'antena') { r.k(cx - 2, y, 4, cx + 2, y + 1, d - 5, tembok).k(cx, y + 2, d >> 1, cx, y + 7, d >> 1, 'tiang').s(cx, y + 8, d >> 1, 'neonmerah'); }
  else if (mahkota === 'taman') { r.k(4, y, 4, w - 5, y, d - 5, 'pelatpapan').s(4, y, 4, 'daun').s(w - 5, y, 4, 'daun').s(4, y, d - 5, 'daun').s(w - 5, y, d - 5, 'daun'); }
  else if (mahkota === 'heli') { r.k(3, y, 3, w - 4, y, d - 4, 'catabutua').k(cx - 2, y, (d >> 1) - 2, cx - 2, y, (d >> 1) + 2, 'catkuning').k(cx + 2, y, (d >> 1) - 2, cx + 2, y, (d >> 1) + 2, 'catkuning').k(cx - 1, y, d >> 1, cx + 1, y, d >> 1, 'catkuning'); }
  else if (mahkota === 'tandon') r.k(w - 6, y, 3, w - 4, y + 2, 5, 'catbiru').s(4, y, d - 5, 'besi');
  return r;
}

function toko(nama, warna, warna2, isi) {
  const r = R(12, 8, 11);
  r.k(0, 0, 0, 11, 0, 10, 'conblock').k(1, 0, 1, 10, 0, 7, 'keramik').k(0, 1, 8, 11, 7, 10, X);
  r.ruang(1, 1, 1, 10, 4, 7, 'catputih').k(1, 5, 1, 10, 5, 7, 'catabu').k(2, 1, 7, 9, 3, 7, 'kaca').pintu(5, 7).pintu(6, 7);
  r.k(1, 4, 7, 10, 5, 7, warna).k(1, 6, 7, 10, 6, 7, warna2).k(1, 4, 8, 10, 4, 8, 'pelat' + 'semen').s(3, 5, 8, warna2).s(8, 5, 8, warna2);
  if (isi === 'minimarket') { for (const x of [3, 4, 7, 8]) r.s(x, 1, 3, ID.rakdagang + 2).s(x, 2, 3, ID.rakdagang + 2).s(x, 1, 2, ID.rakdagang).s(x, 2, 2, ID.rakdagang); r.k(2, 1, 5, 3, 1, 5, 'catputih').s(2, 2, 5, ID.komputer + 2).s(9, 1, 4, 'kulkas').s(9, 1, 5, 'kulkas'); }
  else { for (const x of [3, 8]) r.s(x, 1, 4, 'meja').s(x - 1, 1, 4, ID.kursi + 1).s(x + 1, 1, 4, ID.kursi + 3); r.k(4, 1, 2, 7, 1, 2, 'papantua').s(2, 1, 2, 'kompor').s(9, 1, 2, 'kulkas').s(3, 1, 9, 'meja').s(2, 1, 9, ID.kursi + 1).s(8, 1, 9, 'meja').s(9, 1, 9, ID.kursi + 3); }
  r.s(3, 4, 4, 'lampuputih').s(8, 4, 4, 'lampuputih').s(0, 1, 8, 'potbunga').s(11, 1, 8, 'potbunga');
  return r;
}

function masjid() {
  const r = R(23, 30, 23), m = 'marmer';
  r.k(0, 0, 0, 22, 0, 22, 'keramik').k(0, 1, 18, 22, 1, 22, X);
  r.ruang(3, 1, 2, 19, 7, 17, m).k(3, 8, 2, 19, 8, 17, m).k(4, 0, 3, 18, 0, 16, 'cathijau').k(4, 1, 3, 18, 1, 16, 'karpethijau');
  for (const x of [5, 8, 14, 17]) for (const z of [2, 17]) r.k(x, 3, z, x, 5, z, 'kacahijau');
  for (const z of [5, 9, 13]) for (const x of [3, 19]) r.k(x, 3, z, x, 5, z + 1, 'kacahijau');
  r.k(10, 1, 17, 12, 4, 17, X).s(11, 5, 17, X).k(9, 1, 17, 9, 5, 17, 'cathijau').k(13, 1, 17, 13, 5, 17, 'cathijau').k(10, 5, 17, 10, 6, 17, 'cathijau').k(12, 5, 17, 12, 6, 17, 'cathijau').s(11, 6, 17, 'cathijau');
  r.k(10, 1, 2, 12, 4, 2, 'cathijau').k(11, 1, 2, 11, 3, 2, m).s(14, 1, 3, 'undakpapan').k(3, 9, 2, 19, 9, 2, 'undakmarmer').k(3, 9, 17, 19, 9, 17, ID.undakmarmer + 2);
  const cy = 9, cx = 11, cz = 10;
  for (let y = 0; y <= 8; y++) for (let z = -6; z <= 6; z++) for (let x = -6; x <= 6; x++) {
    const j = Math.hypot(x, y * 0.85, z);
    if (y < 1 ? Math.hypot(x, z) <= 6.2 && Math.hypot(x, z) > 5 : j <= 6.2 && j > 5) r.s(cx + x, cy + y, cz + z, y < 1 ? m : 'cathijau');
    else if (j <= 5) r.s(cx + x, cy + y - (y ? 0 : 1), cz + z, X);
  }
  r.k(cx, 17, cz, cx, 18, cz, 'emas').s(cx, 19, cz, 'emas').s(cx, 13, cz, 'lampu');
  for (const x of [1, 21]) { // menara
    r.k(x - 1, 1, 18, x + 1, 20, 20, m).k(x - 1, 12, 18, x + 1, 12, 20, 'cathijau').k(x - 1, 21, 18, x + 1, 23, 20, X).k(x, 21, 19, x, 23, 19, m).k(x - 1, 21, 18, x + 1, 21, 20, 'pagarbesi').s(x, 21, 19, m).k(x - 1, 24, 18, x + 1, 24, 20, 'cathijau').k(x, 25, 19, x, 26, 19, 'cathijau').s(x, 27, 19, 'emas');
  }
  for (const x of [6, 16]) for (const z of [6, 13]) r.k(x, 1, z, x, 7, z, m).s(x + 1, 6, z, 'lampuputih');
  r.k(5, 0, 19, 8, 0, 20, 'air').k(14, 0, 19, 17, 0, 20, 'air').s(4, 1, 21, 'potbunga').s(18, 1, 21, 'potbunga');
  return r;
}

function sekolah() {
  const r = R(25, 13, 22);
  r.k(0, 0, 0, 24, 0, 21, 'conblock').k(1, 0, 1, 23, 0, 8, 'keramik').k(0, 1, 9, 24, 12, 21, X);
  for (const y of [1, 5]) {
    r.ruang(1, y, 1, 23, y + 2, 7, 'catkrem').k(1, y + 3, 1, 23, y + 3, 9, y === 1 ? 'semen' : 'catkrem');
    for (const x of [1, 8, 9, 15, 16, 23]) r.k(x, y, 1, x, y + 2, 7, 'catkrem');
    for (const x of [2, 10, 17]) {
      r.k(x + 1, y + 1, 7, x + 3, y + 1, 7, 'kaca').k(x + 1, y + 1, 1, x + 4, y + 1, 1, 'kaca').pintu(x, 7, 2, y).k(x + 1, y + 1, 2, x + 3, y + 1, 2, X).s(x + 2, y + 2, 4, 'lampuputih');
      for (const a of [0, 2, 4]) for (const z of [4, 6]) if (x + a < x + 5) r.s(x + a, y, z - 1, 'meja').s(x + a, y, z, ID.kursi);
      r.s(x + 4, y, 2, 'rakbuku');
    }
    for (const x of [1, 5, 9, 13, 17, 23]) r.k(x, y, 9, x, y + 2, 9, 'catputih');
  }
  r.k(1, 5, 9, 23, 5, 9, 'pagarbesi').atap(0, 9, 0, 24, 10, 'genteng', 'catkrem');
  for (let i = 0; i < 4; i++) { r.s(21 - i, 1 + i, 8, ID.undaksemen + 3); if (i) r.k(21 - i, 1, 8, 21 - i, i, 8, 'semen'); if (i < 3) r.s(21 - i, 4, 8, X); }
  r.k(12, 1, 15, 12, 8, 15, 'tiang').k(13, 8, 15, 15, 8, 15, 'catmerah').k(13, 7, 15, 15, 7, 15, 'catputih').k(11, 0, 14, 13, 0, 16, 'marmer');
  r.k(0, 1, 21, 9, 1, 21, 'pagarbesi').k(15, 1, 21, 24, 1, 21, 'pagarbesi').k(10, 1, 21, 10, 4, 21, 'catmerah').k(14, 1, 21, 14, 4, 21, 'catmerah').k(10, 5, 21, 14, 5, 21, 'catputih');
  for (const x of [2, 6, 18, 22]) r.s(x, 0, 19, 'rumput').s(x, 1, 19, 'daun');
  return r;
}

function rumahSakit() {
  const r = gedung({ w: 21, d: 17, lantai: 4, tembok: 'catputih', kaca: 'kacabiru', isi: 'kamar', mahkota: 'heli' });
  r.k(9, 13, 16, 11, 13, 16, 'catmerah').k(10, 12, 16, 10, 14, 16, 'catmerah').k(8, 5, 16, 12, 5, 16, 'catmerah');
  return r;
}

function spbu() {
  const r = R(21, 9, 17);
  r.k(0, 0, 0, 20, 0, 16, 'aspal').k(1, 0, 1, 8, 0, 5, 'keramik').k(0, 1, 6, 20, 8, 16, X).ruang(1, 1, 1, 8, 3, 5, 'catputih').k(1, 4, 1, 8, 4, 5, 'catmerah').k(4, 1, 5, 7, 2, 5, 'kaca').pintu(3, 5);
  r.s(5, 1, 2, ID.rakdagang + 2).s(6, 1, 2, ID.rakdagang + 2).s(2, 1, 2, 'kulkas').s(5, 3, 3, 'lampuputih').k(4, 5, 7, 18, 5, 14, 'catputih').k(4, 5, 14, 18, 5, 14, 'catmerah').k(4, 5, 7, 18, 5, 7, 'catmerah').k(4, 5, 7, 4, 5, 14, 'catmerah').k(18, 5, 7, 18, 5, 14, 'catmerah');
  for (const x of [7, 15]) { r.k(x - 1, 0, 9, x + 1, 0, 12, 'trotoar').k(x, 1, 9, x, 4, 9, 'catputih').k(x, 1, 12, x, 4, 12, 'catputih').s(x, 1, 10, 'catmerah').s(x, 2, 10, 'besi').s(x, 1, 11, 'catmerah').s(x, 2, 11, 'besi').s(x, 4, 10, 'lampuputih').s(x + 1, 4, 11, 'lampuputih'); }
  return r;
}

function lapangan() {
  const r = R(25, 9, 23);
  r.k(0, 0, 0, 24, 0, 22, 'conblock').k(3, 0, 4, 21, 0, 18, 'cathijau').k(0, 1, 0, 24, 8, 22, X);
  for (let x = 3; x < 22; x += 4) r.k(x, 0, 4, Math.min(x + 1, 21), 0, 18, 'catlimau');
  const p = 'catputih';
  r.k(3, 0, 4, 21, 0, 4, p).k(3, 0, 18, 21, 0, 18, p).k(3, 0, 4, 3, 0, 18, p).k(21, 0, 4, 21, 0, 18, p).k(12, 0, 4, 12, 0, 18, p);
  for (let a = 0; a < 24; a++) r.s(Math.round(12 + Math.cos(a / 24 * 6.283) * 3), 0, Math.round(11 + Math.sin(a / 24 * 6.283) * 3), p);
  for (const [x, dx] of [[3, -1], [21, 1]]) r.k(x, 1, 9, x, 2, 9, 'tiang').k(x, 1, 13, x, 2, 13, 'tiang').k(x, 3, 9, x, 3, 13, 'pelatmarmer').k(x + dx, 1, 9, x + dx, 2, 13, 'kacatipis');
  for (let i = 0; i < 3; i++) r.k(3, 1 + i, 2 - i, 21, 1 + i, 2 - i, 'undaksemen').k(3, 1, 2 - i, 21, Math.max(1, i), 2 - i, i ? 'semen' : 'undaksemen').k(3, 1 + i, 20 + i, 21, 1 + i, 20 + i, ID.undaksemen + 2).k(3, 1, 20 + i, 21, Math.max(1, i), 20 + i, i ? 'semen' : ID.undaksemen + 2);
  for (const x of [1, 23]) for (const z of [2, 20]) r.k(x, 1, z, x, 6, z, 'tiang').s(x, 7, z, 'lampu');
  return r;
}

function taman() {
  const r = R(25, 13, 25);
  r.k(0, 0, 0, 24, 0, 24, 'rumput').k(0, 1, 0, 24, 1, 24, X).k(11, 0, 0, 13, 0, 24, 'conblock').k(0, 0, 11, 24, 0, 13, 'conblock').tempel(airMancur(), 8, 0, 8);
  r.k(2, 0, 16, 8, 0, 21, 'pasir').k(3, 0, 17, 7, 0, 20, 'air');
  for (const [x, z] of [[1, 1], [18, 1], [18, 17]]) r.tempel(pohon('daun'), x, 0, z);
  r.tempel(pohon('daunbunga'), 3, 0, 4);
  for (const [x, z, a] of [[6, 10, 2], [18, 10, 2], [6, 14, 0], [18, 14, 0]]) r.s(x, 1, z, ID.sofa + a);
  for (const [x, z] of [[10, 5], [14, 5], [10, 19], [14, 19]]) r.tempel(lampuJalan(), x, 0, z);
  for (let i = 0; i < 24; i++) { const x = (i * 7 + 3) % 25, z = (i * 11 + 5) % 25; if (r.baca(x, 0, z) === ID.rumput && !r.baca(x, 1, z) || r.baca(x, 1, z) === X && r.baca(x, 0, z) === ID.rumput) r.s(x, 1, z, ['bungamerah', 'bungakuning', 'ilalang'][i % 3]); }
  return r;
}

function airMancur() {
  const r = R(9, 6, 9);
  for (let z = 0; z < 9; z++) for (let x = 0; x < 9; x++) { const j = Math.hypot(x - 4, z - 4); if (j < 4.5) r.s(x, 0, z, 'marmer'); if (j < 4.5 && j >= 3.3) r.s(x, 1, z, 'pelatmarmer'); if (j < 3.3) r.s(x, 1, z, 'air'); }
  return r.k(4, 1, 4, 4, 3, 4, 'marmer').k(3, 3, 4, 5, 3, 4, 'air').k(4, 3, 3, 4, 3, 5, 'air').s(4, 3, 4, 'lampu').s(4, 4, 4, 'air');
}

function monumen() {
  const r = R(21, 42, 21);
  r.k(0, 0, 0, 20, 0, 20, 'conblock').k(2, 0, 2, 18, 0, 18, 'rumput').k(9, 0, 0, 11, 0, 20, 'conblock').k(0, 0, 9, 20, 0, 11, 'conblock').k(0, 1, 0, 20, 1, 20, X);
  r.k(6, 1, 6, 14, 1, 14, 'pelatmarmer').k(7, 1, 7, 13, 1, 13, 'marmer').k(8, 2, 8, 12, 3, 12, 'marmer').k(6, 4, 6, 14, 4, 14, 'marmer').k(5, 5, 5, 15, 5, 15, 'marmer').k(5, 6, 5, 15, 6, 15, 'pagarbesi').k(6, 6, 6, 14, 6, 14, X);
  r.k(9, 6, 9, 11, 24, 11, 'marmer').k(10, 25, 10, 10, 34, 10, 'marmer').k(9, 25, 10, 11, 28, 10, 'marmer').k(10, 25, 9, 10, 28, 11, 'marmer').k(8, 33, 8, 12, 33, 12, 'marmer').k(8, 34, 8, 12, 34, 12, 'pagarbesi').k(9, 34, 9, 11, 34, 11, 'marmer');
  r.k(9, 35, 9, 11, 36, 11, 'emas').k(10, 37, 10, 10, 39, 10, 'emas').s(10, 40, 10, 'lampu').s(9, 37, 10, 'emas').s(10, 37, 11, 'emas');
  for (const [x, z] of [[3, 3], [17, 3], [3, 17], [17, 17]]) r.s(x, 1, z, 'daunbunga').s(x, 1, z === 3 ? 5 : 15, 'bungakuning').s(x === 3 ? 5 : 15, 1, z, 'bungamerah');
  for (const [x, z] of [[5, 5], [15, 5], [5, 15], [15, 15]]) r.s(x, 0, z, 'lampu');
  return r;
}

function balaiKota() {
  const r = R(23, 26, 17);
  r.k(0, 0, 0, 22, 0, 16, 'marmer').k(0, 1, 12, 22, 25, 16, X).ruang(1, 1, 1, 21, 8, 11, 'bataputih').k(1, 9, 1, 21, 9, 11, 'marmer').k(2, 5, 2, 20, 5, 10, 'papantua').k(17, 5, 3, 19, 5, 3, X);
  for (const x of [3, 5, 7, 15, 17, 19]) for (const y of [2, 6]) for (const z of [1, 11]) r.k(x, y, z, x, y + 1, z, 'kaca');
  r.pintu(10, 11).pintu(11, 11).pintu(12, 11).k(8, 4, 12, 14, 4, 14, 'marmer');
  for (const x of [8, 11, 14]) if (x !== 11) r.k(x, 1, 14, x, 3, 14, 'marmer');
  r.k(8, 1, 1, 14, 21, 5, 'bataputih').k(9, 1, 2, 13, 20, 4, X).k(9, 9, 2, 13, 9, 4, 'marmer').k(10, 1, 5, 12, 3, 5, X).k(9, 1, 2, 9, 20, 2, ID.panjat + 3).k(9, 16, 6, 13, 20, 6, 'catputih').k(11, 18, 7, 11, 20, 7, ID.panjat).k(11, 18, 7, 11, 20, 7, X).k(11, 18, 6, 11, 20, 6, 'cathitam').k(11, 18, 6, 12, 18, 6, 'cathitam').limas(7, 22, 0, 15, 6, 'genteng');
  for (let i = 0; i < 4; i++) r.s(19 - i, 1 + i, 3, ID.undakpapan + 3).k(19 - i, 1, 3, 19 - i, i, 3, i ? 'papan' : ID.undakpapan + 3);
  r.s(16, 5, 3, ID.undakpapan + 3).k(16, 1, 3, 16, 4, 3, 'papan');
  r.k(10, 1, 7, 12, 1, 11, 'karpetmerah').s(5, 1, 6, 'meja').s(5, 1, 7, ID.kursi).s(5, 2, 6, ID.komputer + 2).s(17, 1, 8, 'rakbuku').s(18, 1, 8, 'rakbuku').s(5, 4, 5, 'lampuputih').s(17, 4, 7, 'lampuputih').s(6, 8, 6, 'lampuputih').s(16, 8, 8, 'lampuputih').s(11, 4, 8, 'lampuputih').s(5, 6, 6, 'meja').s(4, 6, 6, ID.kursi + 1);
  return r;
}

function pasar() {
  const r = R(23, 7, 19), w = ['catmerah', 'catkuning', 'cathijau', 'catbiru', 'catoranye', 'catpink'];
  r.k(0, 0, 0, 22, 0, 18, 'conblock').k(0, 1, 0, 22, 6, 18, X);
  for (let b = 0; b < 2; b++) for (let i = 0; i < 4; i++) {
    const x = 1 + i * 5 + (i > 1 ? 2 : 0), z = b ? 12 : 3, c = w[(i + b * 3) % 6];
    for (const [a, e] of [[0, 0], [3, 0], [0, 3], [3, 3]]) r.k(x + a, 1, z + e, x + a, 2, z + e, 'pagar');
    r.k(x, 3, z, x + 3, 3, z + 3, 'catputih').k(x, 3, z, x, 3, z + 3, c).k(x + 2, 3, z, x + 2, 3, z + 3, c).k(x + 1, 1, z + (b ? 0 : 3), x + 2, 1, z + (b ? 0 : 3), 'papan').s(x + 1, 1, z + (b ? 3 : 0), 'labu').s(x + 2, 1, z + (b ? 3 : 0), 'peti').s(x + 1, 2, z + 1, 'lampion');
  }
  return r;
}

function kolam() {
  const r = R(23, 7, 17);
  r.k(0, 0, 0, 22, 0, 16, 'keramik').k(0, 1, 0, 22, 6, 16, X).k(3, 0, 3, 16, 0, 12, 'air').k(0, 1, 0, 22, 1, 0, 'pagarbesi').k(0, 1, 0, 0, 1, 16, 'pagarbesi').k(22, 1, 0, 22, 1, 16, 'pagarbesi').k(0, 1, 16, 8, 1, 16, 'pagarbesi').k(13, 1, 16, 22, 1, 16, 'pagarbesi');
  for (const z of [3, 6, 9]) r.s(19, 1, z, ID.kasur + 3).k(20, 1, z + 1, 20, 3, z + 1, 'tiang').k(19, 4, z, 21, 4, z + 2, z === 6 ? 'pelatsemen' : 'pelatgenteng');
  r.k(1, 1, 7, 1, 3, 7, 'catbiru').s(1, 4, 7, 'catbiru').s(2, 3, 7, ID.undakmarmer + 3).s(3, 2, 7, ID.undakmarmer + 3).s(4, 1, 7, ID.undakmarmer + 3).k(1, 1, 8, 1, 4, 8, ID.panjat);
  return r;
}

function kastil() {
  const r = R(25, 18, 25), b = 'batabatu';
  r.k(0, 0, 0, 24, 0, 24, 'air').k(3, 0, 3, 21, 0, 21, 'batubulat').k(0, 1, 0, 24, 17, 24, X).ruang(4, 1, 4, 20, 7, 20, b);
  for (let i = 4; i <= 20; i += 2) for (const [x, z] of [[i, 4], [i, 20], [4, i], [20, i]]) r.s(x, 8, z, b);
  for (const [x, z] of [[2, 2], [18, 2], [2, 18], [18, 18]]) { r.k(x, 0, z, x + 4, 0, z + 4, b).ruang(x, 1, z, x + 4, 11, z + 4, b).k(x, 10, z, x + 4, 10, z + 4, b).limas(x - 0, 12, z - 0, x + 4, z + 4, 'genteng').s(x + 2, 9, z + 2, 'lampuputih'); for (const a of [1, 3]) r.s(x + a, 11, z, X).s(x + a, 11, z + 4, X); }
  r.ruang(8, 1, 7, 16, 11, 14, 'batubulat').k(8, 12, 7, 16, 12, 14, b).k(9, 6, 8, 15, 6, 13, 'papantua').k(9, 0, 8, 15, 0, 13, 'papantua');
  for (const x of [10, 12, 14]) r.k(x, 8, 14, x, 9, 14, 'kaca').k(x, 8, 7, x, 9, 7, 'kaca');
  r.pintu(12, 14).k(9, 1, 8, 9, 12, 8, ID.panjat + 3).s(12, 1, 8, ID.sofa + 2).s(11, 1, 8, 'emas').s(13, 1, 8, 'emas').k(12, 1, 9, 12, 1, 13, 'karpetmerah').s(12, 5, 11, 'lampion').s(12, 11, 11, 'lampion').s(14, 7, 9, ID.kasur + 2).s(15, 7, 12, 'peti');
  r.k(11, 1, 20, 13, 4, 20, X).k(11, 0, 21, 13, 0, 24, 'papantua').s(10, 3, 21, 'obor').s(14, 3, 21, 'obor');
  return r;
}

function mercusuar() {
  const r = R(9, 27, 9);
  for (let y = 0; y < 20; y++) for (let z = 0; z < 9; z++) for (let x = 0; x < 9; x++) { const j = Math.hypot(x - 4, z - 4), a = 3.6 - y * 0.055; if (j <= a) r.s(x, y, z, y === 0 ? 'batabatu' : j > a - 1.05 ? ((y >> 2) % 2 ? 'catputih' : 'catmerah') : X); }
  r.k(4, 1, 2, 4, 20, 2, ID.panjat).k(1, 20, 1, 7, 20, 7, 'semen').s(4, 20, 2, ID.panjat).k(1, 21, 1, 7, 21, 7, 'pagarbesi').k(2, 21, 2, 6, 23, 6, X).k(3, 21, 3, 5, 23, 5, 'kaca').k(4, 21, 4, 4, 23, 4, 'lampu').limas(2, 24, 2, 6, 6, 'genteng').k(4, 1, 5, 4, 2, 8, X).pintu(4, 7);
  return r;
}

function kincir() {
  const r = R(15, 20, 11);
  for (let y = 0; y < 13; y++) { const a = Math.floor(y / 5); r.k(4 + a, y, 1 + a, 10 - a, y, 7 - a, y ? 'bataputih' : 'papantua'); if (y) r.k(5 + a, y, 2 + a, 9 - a, y, 6 - a, X); }
  r.limas(5, 13, 2, 9, 6, 'genteng').pintu(7, 7).k(7, 10, 6, 7, 10, 8, 'batang').s(6, 1, 3, 'jerami').s(8, 1, 3, 'jerami').s(7, 4, 3, 'lampuputih');
  for (let i = 1; i < 8; i++) for (const [x, y] of [[7 + i, 10 + (i >> 2)], [7 - i, 10 - (i >> 2)], [7 - (i >> 2), 10 + i], [7 + (i >> 2), 10 - i]]) r.s(x, y, 8, 'papan').s(x, y, 9, i > 1 ? 'catputih' : 'papan');
  return r;
}

function jembatan() {
  const r = R(9, 10, 27);
  for (let z = 0; z < 27; z++) {
    const t = Math.round(Math.sin(z / 26 * Math.PI) * 4), naik = Math.round(Math.sin((z + 1) / 26 * Math.PI) * 4), turun = Math.round(Math.sin((z - 1) / 26 * Math.PI) * 4);
    r.k(0, t, z, 8, t, z, 'aspal').k(4, t, z, 4, t, z, 'aspalgaris').k(0, t, z, 0, t, z, 'semen').k(8, t, z, 8, t, z, 'semen').k(0, t + 1, z, 0, t + 1, z, 'pagarbesi').k(8, t + 1, z, 8, t + 1, z, 'pagarbesi').k(1, t + 1, z, 7, t + 3, z, X);
    if (naik > t && z < 13) r.k(1, t + 1, z, 7, t + 1, z, ID.undaksemen + 2);
    if (turun > t && z > 13) r.k(1, t + 1, z, 7, t + 1, z, 'undaksemen');
    if (z % 6 === 4) for (const x of [0, 8]) r.k(x, t + 2, z, x, t + 3, z, 'tiang').s(x, t + 4, z, 'lampu');
  }
  return r;
}

function pohon(d = 'daun') {
  const r = R(7, 9, 7);
  for (let y = 4; y < 9; y++) for (let z = 0; z < 7; z++) for (let x = 0; x < 7; x++) if (Math.hypot(x - 3, (y - 5.6) * 1.15, z - 3) < 3.05 - ((x * 7 + z * 13 + y * 5) % 5 === 0 ? 0.5 : 0)) r.s(x, y, z, d);
  return r.k(3, 1, 3, 3, 5, 3, 'batang');
}
function cemara() {
  const r = R(7, 12, 7);
  for (let y = 2; y < 11; y++) { const a = [3.2, 2.3, 1.5][(y - 2) % 3] * (1 - (y - 2) / 14); for (let z = 0; z < 7; z++) for (let x = 0; x < 7; x++) if (Math.hypot(x - 3, z - 3) <= a) r.s(x, y, z, 'daunpinus'); }
  return r.k(3, 1, 3, 3, 9, 3, 'batang').s(3, 10, 3, 'daunpinus').s(3, 11, 3, 'daunpinus');
}
function palem() {
  const r = R(9, 11, 9).k(4, 1, 4, 4, 8, 4, 'batangputih');
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const p = a && b ? 2 : 4; for (let i = 1; i <= p; i++) r.s(4 + a * i, i > 2 ? 8 : 9, 4 + b * i, 'daun'); }
  return r.s(4, 9, 4, 'daun').s(5, 8, 4, 'labu');
}
function lampuJalan() { return R(1, 7, 1).s(0, 0, 0, 'trotoar').k(0, 1, 0, 0, 4, 0, 'tiang').s(0, 5, 0, 'lampu').s(0, 6, 0, 'pelatsemen'); }
function jalanLurus() { const r = R(11, 4, 12); r.k(0, 0, 0, 10, 0, 11, 'aspal').k(0, 0, 0, 1, 0, 11, 'trotoar').k(9, 0, 0, 10, 0, 11, 'trotoar').k(5, 0, 0, 5, 0, 11, 'aspalgaris').k(0, 1, 0, 10, 3, 11, X); return r; }
function perempatan() {
  const r = R(17, 4, 17); r.k(0, 0, 0, 16, 0, 16, 'trotoar').k(5, 0, 0, 11, 0, 16, 'aspal').k(0, 0, 5, 16, 0, 11, 'aspal').k(0, 1, 0, 16, 3, 16, X);
  r.k(5, 0, 2, 11, 0, 3, 'zebra').k(5, 0, 13, 11, 0, 14, 'zebra').k(2, 0, 5, 3, 0, 11, ID.zebra + 1).k(13, 0, 5, 14, 0, 11, ID.zebra + 1);
  return r;
}
function danau() {
  const r = R(21, 4, 17);
  for (let z = 0; z < 17; z++) for (let x = 0; x < 21; x++) { const j = Math.hypot((x - 10) / 10.4, (z - 8) / 8.4) + Math.sin(x * 1.3 + z) * 0.05; if (j < 1) r.s(x, 0, z, j < 0.8 ? 'air' : 'pasir').k(x, 1, z, x, 2, z, X); }
  r.k(9, 1, 0, 10, 1, 7, 'pelatpapan');
  for (const [x, z] of [[2, 7], [4, 13], [17, 12], [18, 6], [15, 2]]) r.s(x, 1, z, 'ilalang');
  return r;
}
function sungai() { const r = R(9, 3, 16); r.k(0, 1, 0, 8, 2, 15, X).k(0, 0, 0, 8, 0, 15, 'pasir').k(1, 0, 0, 7, 0, 15, 'air'); for (const [x, z] of [[0, 3], [8, 7], [0, 12], [8, 14]]) r.s(x, 1, z, 'ilalang'); return r; }
function airTerjun() {
  const r = R(15, 14, 14);
  for (let z = 0; z < 7; z++) for (let x = 0; x < 15; x++) { const t = Math.round(11 - Math.abs(x - 7) * 0.75 - Math.max(0, z - 3) * 1.3 + Math.sin(x * 2 + z) * 0.6); if (t > 0) r.k(x, 0, z, x, t, z, 'batu').s(x, t, z, 'rumput'); }
  r.k(5, 1, 4, 9, 13, 8, X).k(5, 0, 1, 9, 9, 3, 'batu').k(6, 10, 0, 8, 13, 3, X).k(6, 9, 0, 8, 9, 3, 'air').k(6, 1, 4, 8, 9, 4, 'air');
  for (let z = 4; z < 14; z++) for (let x = 1; x < 14; x++) { const j = Math.hypot((x - 7) / 6.3, (z - 8) / 5.4); if (j < 1 && !(r.baca(x, 1, z) && r.baca(x, 1, z) !== X && r.baca(x, 1, z) !== ID.air)) r.s(x, 0, z, j < 0.82 ? 'air' : 'kerikil'); }
  return r;
}
function parkiran() { const r = R(17, 4, 13); r.k(0, 0, 0, 16, 0, 12, 'aspal').k(0, 1, 0, 16, 3, 12, X); for (let x = 0; x < 17; x += 4) r.k(x, 0, 0, x, 0, 5, 'catputih'); r.k(0, 1, 0, 16, 1, 0, 'pelatsemen').s(16, 1, 12, ID.rambu + 2); return r; }
function sawah() { const r = R(17, 3, 15); r.k(0, 0, 0, 16, 0, 14, 'tanah').k(0, 1, 0, 16, 2, 14, X); for (let z = 1; z < 14; z++) for (let x = 1; x < 16; x++) if (x % 8 && z % 7) r.s(x, 0, z, (z % 7) % 3 === 2 ? 'air' : 'tanah').s(x, 1, z, (z % 7) % 3 === 2 ? X : 'padi'); return r; }
function kandang() { const r = R(13, 7, 12); r.k(0, 0, 0, 12, 0, 11, 'rumput').k(0, 1, 0, 12, 6, 11, X).k(0, 1, 11, 12, 1, 11, 'pagar').k(0, 1, 0, 0, 1, 11, 'pagar').k(12, 1, 0, 12, 1, 11, 'pagar').ruang(1, 1, 0, 11, 3, 4, 'papan').k(4, 1, 4, 8, 3, 4, X).atap(0, 4, 0, 12, 5, 'papan', 'papan').s(2, 1, 1, 'jerami').s(2, 2, 1, 'jerami').s(3, 1, 1, 'jerami').s(10, 1, 1, 'peti').s(6, 3, 2, 'lampuputih').s(6, 1, 11, X); return r; }

/** Katalog bangunan yang muncul di tas. */
export const BANGUNAN = [
  ['Rumah', [
    ['rumah1', 'Rumah kecil', () => rumahKecil()], ['rumah2', 'Rumah toska', () => rumahKecil('cattoska', 'papan')], ['rumah3', 'Rumah bata', () => rumahKecil('bata', 'genteng')],
    ['tingkat1', 'Rumah tingkat', () => rumahTingkat()], ['tingkat2', 'Rumah pink', () => rumahTingkat('catpink', 'genteng')], ['modern', 'Rumah modern', rumahModern],
    ['kandang', 'Kandang', kandang], ['kastil', 'Kastil', kastil]]],
  ['Kota', [
    ['minimarket', 'Minimarket', () => toko('m', 'catbiru', 'catkuning', 'minimarket')], ['warung', 'Warung makan', () => toko('w', 'catoranye', 'catmerah', 'makan')], ['kafe', 'Kafe', () => toko('k', 'catcoklat', 'catkrem', 'makan')],
    ['pasar', 'Pasar', pasar], ['masjid', 'Masjid', masjid], ['sekolah', 'Sekolah', sekolah], ['rumahsakit', 'Rumah sakit', rumahSakit], ['balaikota', 'Balai kota', balaiKota], ['spbu', 'SPBU', spbu], ['lapangan', 'Lapangan bola', lapangan], ['kolam', 'Kolam renang', kolam]]],
  ['Gedung', [
    ['kantor', 'Kantor', () => gedung({ w: 19, d: 15, lantai: 6, tembok: 'semen', kaca: 'kacabiru', mahkota: 'tandon' })],
    ['apartemen', 'Apartemen', () => gedung({ w: 21, d: 15, lantai: 9, tembok: 'catkrem', kaca: 'kaca', isi: 'kamar', mahkota: 'taman' })],
    ['hotel', 'Hotel', () => gedung({ w: 21, d: 17, lantai: 12, tembok: 'catmerah', kaca: 'kacagelap', isi: 'kamar', mahkota: 'heli' })],
    ['pencakar1', 'Pencakar langit', () => gedung({ w: 21, d: 21, lantai: 16, tembok: 'catputih', kaca: 'kacabiru', mahkota: 'antena' })],
    ['pencakar2', 'Menara hijau', () => gedung({ w: 17, d: 17, lantai: 14, tembok: 'catabutua', kaca: 'kacahijau', mahkota: 'antena' })],
    ['ruko', 'Ruko', () => gedung({ w: 13, d: 13, lantai: 3, tembok: 'catkuning', kaca: 'kaca', mahkota: 'tandon' })],
    ['mercusuar', 'Mercusuar', mercusuar], ['kincir', 'Kincir angin', kincir]]],
  ['Taman & jalan', [
    ['jalan', 'Jalan lurus', jalanLurus], ['perempatan', 'Perempatan', perempatan], ['jembatan', 'Jembatan', jembatan], ['parkiran', 'Parkiran', parkiran], ['lampujalan', 'Lampu jalan', lampuJalan],
    ['taman', 'Taman kota', taman], ['danau', 'Danau', danau], ['sungai', 'Sungai', sungai], ['airterjun', 'Air terjun', airTerjun], ['airmancur', 'Air mancur', airMancur], ['monumen', 'Monumen emas', monumen], ['sawah', 'Sawah', sawah],
    ['pohon', 'Pohon', () => pohon()], ['bugenvil', 'Pohon bugenvil', () => pohon('daunbunga')], ['cemara', 'Cemara', cemara], ['palem', 'Palem', palem]]],
];
const PETA = new Map(BANGUNAN.flatMap(([, d]) => d.map(([k, label, buat]) => [k, { label, buat }])));
export const labelBangunan = (k) => PETA.get(k)?.label;
export const buatBangunan = (k) => PETA.get(k).buat();
export const semuaBangunan = [...PETA.keys()];
