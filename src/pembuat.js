// Membuat dunia awal: kota jadi, pulau alam, atau tanah datar. Semuanya pulau, jadi tepi dunia selalu laut.
import { S, H, DASAR as G, ID, idx, KOSONGKAN } from './blok.js';
import { buatBangunan } from './bangunan.js';

const acak2 = (x, z, s = 0) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s + 11, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const halus = (t) => t * t * (3 - 2 * t);
function derau(x, z, s) {
  const a = Math.floor(x), b = Math.floor(z), u = halus(x - a), v = halus(z - b);
  return (acak2(a, b, s) * (1 - u) + acak2(a + 1, b, s) * u) * (1 - v) + (acak2(a, b + 1, s) * (1 - u) + acak2(a + 1, b + 1, s) * u) * v;
}

/** Tata jalan kota: 6x6 perempatan, lebar jalan 11 termasuk trotoar, kavling 25x25. */
export const TATA = { awal: 32, langkah: 36, lebar: 11, n: 6 };
const jalanKe = (i) => TATA.awal + i * TATA.langkah;
export const tengahJalan = (i) => jalanKe(i) + 5.5;

export function pasang(B, r, ox, oy, oz) {
  for (let y = 0; y < r.h; y++) for (let z = 0; z < r.d; z++) for (let x = 0; x < r.w; x++) {
    const n = r.isi[(y * r.d + z) * r.w + x];
    if (!n) continue;
    const X = ox + x, Y = oy + y, Z = oz + z;
    if (X < 0 || Y < 1 || Z < 0 || X >= S || Y >= H || Z >= S) continue;
    B[idx(X, Y, Z)] = n === KOSONGKAN ? 0 : n;
  }
}

function tanah(B, tinggi, permukaan) {
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    const t = tinggi(x, z), k = z << 8 | x;
    for (let y = 0; y <= t; y++) B[y << 16 | k] = y < t - 3 ? ID.batu : y < t ? (t < G ? ID.pasir : ID.tanah) : permukaan(x, z, t);
    for (let y = t + 1; y < G; y++) B[y << 16 | k] = ID.air;
  }
}
const tepi = (x, z) => Math.min(x, z, S - 1 - x, S - 1 - z) + (derau(x / 13, z / 13, 5) - 0.5) * 9;
const pantai = (e, t) => (e < 7 ? Math.max(4, Math.round(G - 8 + e)) : e < 12 ? Math.min(G, t) : t);

function hias(B, x0, z0, x1, z1, rapat, pohon, lapang) {
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    let y = H - 2;
    while (y > 1 && !B[idx(x, y, z)]) y--;
    if (B[idx(x, y, z)] !== ID.rumput || (lapang && Math.hypot(x - lapang[0], z - lapang[1]) < 17)) continue;
    const a = acak2(x, z, 77);
    if (a < rapat && x % 5 === 0 && z % 5 === 0) {
      const r = pohon[(acak2(x, z, 3) * pohon.length) | 0];
      pasang(B, r, x - (r.w >> 1), y, z - (r.d >> 1));
    } else if (a > 0.93) B[idx(x, y + 1, z)] = a > 0.985 ? ID.bungamerah : a > 0.97 ? ID.bungakuning : ID.ilalang;
  }
}

function duniaDatar(B) { tanah(B, (x, z) => pantai(tepi(x, z), G), (x, z, t) => (t < G || tepi(x, z) < 12 ? ID.pasir : ID.rumput)); }

function duniaAlam(B) {
  const t = (x, z) => {
    const e = tepi(x, z), naik = Math.min(1, Math.max(0, (e - 12) / 26));
    const b = derau(x / 46, z / 46, 1) * 26 + derau(x / 19, z / 19, 2) * 8 - 11, danau = Math.hypot(x - 128, z - 140) < 20 + derau(x / 9, z / 9, 8) * 9;
    const d = Math.hypot(x - 128, z - 190);
    return danau ? G - 3 : pantai(e, Math.round(G + Math.max(0, b) * naik * Math.min(1, Math.max(0, (d - 14) / 14))));
  };
  tanah(B, t, (x, z, y) => (y < G || tepi(x, z) < 12 ? ID.pasir : y > G + 19 ? ID.salju : y > G + 15 ? ID.batu : ID.rumput));
  hias(B, 14, 14, S - 14, S - 14, 0.2, ['pohon', 'cemara', 'pohon', 'bugenvil', 'cemara'].map(buatBangunan), [131, 189]);
  pasang(B, buatBangunan('rumah1'), 122, G, 178);
  pasang(B, buatBangunan('kandang'), 140, G, 180);
}

const rumah4 = (a, b, c, d) => [[a, 0, 0, 2], [b, 13, 0, 2], [c, 0, 13, 0], [d, 13, 13, 0]];
/** [bangunan, geser x, geser z, putaran] per kavling. Putaran 0 = muka ke selatan. */
const KAVLING = [
  [rumah4('rumah1', 'rumah2', 'rumah3', 'rumah1'), ['sekolah'], ['masjid'], ['apartemen'], rumah4('rumah3', 'rumah1', 'rumah2', 'rumah1')],
  [['pasar'], ['kantor'], ['pencakar1'], ['hotel'], ['rumahsakit']],
  [['taman'], ['pencakar2'], ['monumen'], ['apartemen'], ['balaikota']],
  [['spbu'], [['minimarket', 0, 0, 2], ['warung', 13, 0, 2], ['kafe', 0, 14, 0], ['ruko', 12, 12, 0]], ['taman'], ['kantor'], ['lapangan']],
  [[['tingkat1', 0, 0, 2], ['modern', 10, 12, 0]], rumah4('rumah2', 'rumah3', 'rumah1', 'rumah2'), ['kolam'], ['kastil'], [['tingkat2', 0, 12, 0], ['modern', 9, 0, 2]]],
];

function duniaKota(B) {
  const { awal, langkah, lebar, n } = TATA, akhir = jalanKe(n - 1) + lebar;
  const bukit = (x, z) => { const e = tepi(x, z), luar = Math.max(awal - 3 - x, awal - 3 - z, x - akhir - 2, 0); return e < 12 ? pantai(e, G) : z > akhir ? G : G + Math.round(Math.min(luar, e - 11) * derau(x / 15, z / 15, 4) * 1.1); };
  tanah(B, bukit, (x, z, t) => (t < G || tepi(x, z) < 12 || (z > akhir + 6 && tepi(x, z) < 26) ? ID.pasir : ID.rumput));
  const P = (x, z, id) => { B[idx(x, G, z)] = id; };
  // jalan
  for (let i = 0; i < n; i++) for (let a = awal; a < akhir; a++) for (let b = 0; b < lebar; b++) {
    const s = b < 2 || b > lebar - 3 ? ID.trotoar : b === 5 ? (a % 3 === 2 ? ID.aspal : ID.aspalgaris) : ID.aspal, j = jalanKe(i) + b;
    if (B[idx(j, G, a)] === ID.rumput || s !== ID.trotoar) P(j, a, s);
    if (B[idx(a, G, j)] === ID.rumput || s !== ID.trotoar) P(a, j, s === ID.aspalgaris ? ID.aspalgaris + 1 : s);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = jalanKe(i), z = jalanKe(j);
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) P(x + 2 + a, z + 2 + b, ID.aspal);
    // Trotoar di tepi luar kota tidak dipotong jalan yang tidak ada
    if (i === 0) for (let b = 2; b < 9; b++) for (const a of [0, 1]) P(x + a, z + b, ID.trotoar);
    if (i === n - 1) for (let b = 2; b < 9; b++) for (const a of [9, 10]) P(x + a, z + b, ID.trotoar);
    if (j === 0) for (let b = 2; b < 9; b++) for (const a of [0, 1]) P(x + b, z + a, ID.trotoar);
    if (j === n - 1) for (let b = 2; b < 9; b++) for (const a of [9, 10]) P(x + b, z + a, ID.trotoar);
    for (let a = 2; a < 9; a++) {
      if (j > 0) P(x + a, z - 1, ID.zebra); if (j < n - 1) P(x + a, z + lebar, ID.zebra);
      if (i > 0) P(x - 1, z + a, ID.zebra + 1); if (i < n - 1) P(x + lebar, z + a, ID.zebra + 1);
    }
  }
  // kavling
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const x = jalanKe(i) + lebar, z = jalanKe(j) + lebar, isi = KAVLING[j][i];
    for (const e of typeof isi[0] === 'string' ? [isi] : isi) {
      const r = buatBangunan(e[0]).putar(e[3] || 0);
      pasang(B, r, x + (e[1] ?? (25 - r.w) >> 1), G, z + (e[2] ?? 25 - r.d));
    }
  }
  // lampu dan pohon tepi jalan
  const lampu = buatBangunan('lampujalan'), teduh = [buatBangunan('pohon'), buatBangunan('bugenvil')];
  for (let i = 0; i < n; i++) for (let k = 0; k < n - 1; k++) for (const a of [4, 12, 20]) {
    const u = jalanKe(k) + lebar + a;
    for (const b of [1, lebar - 2]) { pasang(B, lampu, jalanKe(i) + b, G, u); if (a !== 12) pasang(B, lampu, u, G, jalanKe(i) + b); }
  }
  for (let j = 0; j < n - 1; j++) for (const x of [awal - 6, akhir - 1]) pasang(B, teduh[j % 2], x, G, jalanKe(j) + 20);
  // pantai selatan, mercusuar, dermaga
  const palem = buatBangunan('palem');
  for (let x = 30; x < 226; x += 17) pasang(B, palem, x, G, akhir + 4 + ((x * 7) % 5));
  const m = 236;
  for (let z = 226; z < 254; z++) for (let x = 124; x < 131; x++) { P(x, z, ID.papan); if (x === 124 || x === 130 || z === 253) B[idx(x, G + 1, z)] = z % 6 === 0 ? ID.lampu : ID.pagar; if (z % 5 === 0 && (x === 124 || x === 130)) for (let y = 4; y < G; y++) B[idx(x, y, z)] = ID.batang; }
  for (let z = m - 6; z < m + 6; z++) for (let x = m - 6; x < m + 6; x++) for (let y = 4; y <= G; y++) if (Math.hypot(x - m + 0.5, z - m + 0.5) < 6.5) B[idx(x, y, z)] = ID.batubulat;
  for (let x = 222; x < m; x++) for (let y = 4; y <= G; y++) for (const z of [228, 229, 230]) B[idx(x, y, z)] ||= ID.batubulat, y === G && (B[idx(x, y, z)] = ID.batubulat);
  pasang(B, buatBangunan('mercusuar'), m - 5, G, m - 5);
  hias(B, 13, 12, S - 12, awal - 2, 0.5, [buatBangunan('cemara'), buatBangunan('pohon'), buatBangunan('bugenvil')]);
  hias(B, 13, awal - 2, awal - 6, akhir, 0.5, [buatBangunan('cemara'), buatBangunan('pohon')]);
  hias(B, akhir + 7, awal - 2, S - 12, akhir, 0.5, [buatBangunan('cemara'), buatBangunan('pohon')]);
}

export const MULAI = { kota: [127.5, G + 1, 149.5, 0], datar: [128.5, G + 1, 128.5, 0], alam: [128.5, G + 1, 196.5, 0] };
export function buatDunia(jenis) {
  const B = new Uint8Array(S * S * H);
  ({ kota: duniaKota, alam: duniaAlam, datar: duniaDatar })[jenis](B);
  return B;
}
