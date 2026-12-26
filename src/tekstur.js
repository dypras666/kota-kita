// Semua tekstur 16x16 dilukis di sini, titik demi titik. Tidak ada gambar dari luar.
import { NAMA_TEKSTUR, CAT } from './blok.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function acakDari(s) { let a = 7; for (const c of s) a = (a * 31 + c.charCodeAt(0)) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

class Kanvas {
  constructor(nama) { this.p = new Uint8Array(1024); this.r = acakDari(nama); }
  titik(x, y, w, k = 1) {
    if (x < 0 || y < 0 || x > 15 || y > 15) return;
    const i = ((15 - y) * 16 + x) * 4, c = typeof w === 'string' ? hex(w) : w; // baris 0 = bawah, sesuai WebGL
    for (let j = 0; j < 3; j++) this.p[i + j] = Math.max(0, Math.min(255, c[j] * k));
    this.p[i + 3] = 255;
  }
  isi(w, ragam = 0.08) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) this.titik(x, y, w, 1 - ragam / 2 + this.r() * ragam); return this; }
  kotak(x0, y0, x1, y1, w, ragam = 0) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.titik(x, y, w, 1 - ragam / 2 + this.r() * ragam); return this; }
  bintik(n, w, k = 1) { for (let i = 0; i < n; i++) this.titik((this.r() * 16) | 0, (this.r() * 16) | 0, w, k); return this; }
  bingkai(w) { for (let i = 0; i < 16; i++) { this.titik(i, 0, w); this.titik(i, 15, w); this.titik(0, i, w); this.titik(15, i, w); } return this; }
  bersih(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.p[((15 - y) * 16 + x) * 4 + 3] = 0; return this; }
}

const papan = (w, g) => (k) => { k.isi(w, 0.07); for (let b = 0; b < 4; b++) { const y = b * 4; k.kotak(0, y + 3, 15, y + 3, g); k.kotak((b * 5 + 3) % 16, y, (b * 5 + 3) % 16, y + 2, g); for (let i = 0; i < 3; i++) { const x = (k.r() * 12) | 0; k.kotak(x, y + 1, x + 3, y + 1, w, 0).kotak(x, y + 1, x + 2, y + 1, g, 0.3); } k.kotak(0, y, 15, y, w, 0.04); } };
const bata = (w, s, l = 8) => (k) => { k.isi(s, 0.05); for (let b = 0; b < 4; b++) for (let i = -1; i < 3; i++) { const x = i * l + (b % 2) * (l / 2), c = 0.88 + k.r() * 0.2; for (let y = 0; y < 3; y++) for (let a = 0; a < l - 1; a++) if (x + a >= 0 && x + a < 16) k.titik(x + a, b * 4 + y, w, c * (y === 0 ? 1.08 : 1) * (0.96 + k.r() * 0.08)); } };
const daun = (w, bunga) => (k) => { k.isi(w, 0.3).bintik(46, w, 0.6).bintik(34, w, 1.25); if (bunga) k.bintik(70, bunga).bintik(30, bunga, 0.8); };
const genteng = (w) => (k) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const b = y >> 2, a = (x + (b % 2) * 2) % 4; k.titik(x, y, w, [0.78, 1, 1.12, 0.96][a] * [1.05, 1, 0.94, 0.66][y % 4] * (0.97 + k.r() * 0.06)); } };
const kacaGedung = (w) => (k) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) k.titik(x, y, w, 0.92 + ((x + y) % 16 < 5 ? 0.16 : 0) + ((x + y) % 16 === 8 ? 0.1 : 0)); k.kotak(0, 15, 15, 15, w).kotak(0, 0, 0, 15, '#D5DBDC').kotak(0, 15, 15, 15, '#AAB3B6'); };
const kain = (w) => (k) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) k.titik(x, y, w, (x + y) % 2 ? 1 : 0.92); };
const garis = (sumbuX) => (k) => { k.isi('#4B4F54', 0.12); sumbuX ? k.kotak(2, 7, 13, 8, '#EFEBDD', 0.06) : k.kotak(7, 2, 8, 13, '#EFEBDD', 0.06); };
const zebra = (sumbuX) => (k) => { k.isi('#4B4F54', 0.12); for (const a of [2, 10]) sumbuX ? k.kotak(0, a, 15, a + 3, '#EFEBDD', 0.06) : k.kotak(a, 0, a + 3, 15, '#EFEBDD', 0.06); };
const bunga = (w) => (k) => { k.kotak(7, 8, 7, 15, '#3E8A38').kotak(8, 11, 9, 11, '#3E8A38').kotak(5, 13, 6, 13, '#3E8A38').kotak(6, 4, 8, 7, w).kotak(5, 5, 9, 6, w).kotak(7, 5, 7, 6, '#FFF0B0'); };
const neon = (w) => (k) => { k.isi(w, 0.04).bingkai('#FFFFFF').kotak(5, 5, 10, 10, '#FFFFFF').kotak(6, 6, 9, 9, w); };

const LUKIS = {
  rumput: (k) => k.isi('#6DB24A', 0.16).bintik(26, '#5A9C3C').bintik(16, '#86C95C'),
  tanah: (k) => k.isi('#8A6242', 0.16).bintik(22, '#6E4C32').bintik(12, '#A57B57'),
  rumputsisi: (k) => { LUKIS.tanah(k); for (let x = 0; x < 16; x++) k.kotak(x, 0, x, 2 + ((k.r() * 3) | 0), '#6DB24A', 0.14); },
  pasir: (k) => k.isi('#E6D29B', 0.07).bintik(18, '#D2BB80'),
  batu: (k) => { k.isi('#8C9092', 0.08); for (let i = 0; i < 7; i++) { const x = (k.r() * 13) | 0, y = (k.r() * 16) | 0; k.kotak(x, y, x + 3, y, '#777B7E', 0.05); } },
  kerikil: (k) => k.isi('#8B8580', 0.22).bintik(50, '#6E6863').bintik(30, '#ABA49D'),
  salju: (k) => k.isi('#F4F8FB', 0.03).bintik(12, '#DDE8F0'),
  es: (k) => { k.isi('#A9D3EE', 0.05); for (let i = 0; i < 9; i++) k.titik(3 + i, 12 - i, '#E3F3FC'); },
  air: (k) => { k.isi('#3C8FC4', 0.06); for (let i = 0; i < 6; i++) { const x = (k.r() * 12) | 0, y = (k.r() * 16) | 0; k.kotak(x, y, x + 3, y, '#6CB4DD'); } },
  batang: (k) => { for (let x = 0; x < 16; x++) { const c = 0.8 + k.r() * 0.35; for (let y = 0; y < 16; y++) k.titik(x, y, '#6E4F31', c * (0.92 + k.r() * 0.14)); } },
  batangatas: (k) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); k.titik(x, y, d > 7 ? '#6E4F31' : '#C39C63', d > 7 ? 1 : (d | 0) % 2 ? 0.85 : 1); } },
  batangputih: (k) => { k.isi('#B79B73', 0.1); for (const y of [2, 6, 10, 14]) k.kotak(0, y, 15, y, '#8D7350', 0.1); },
  daun: daun('#4B9138'), daunpinus: daun('#2E6B4A'), daunbunga: daun('#4B9138', '#DB4F92'),
  bungamerah: bunga('#D8392F'), bungakuning: bunga('#F3C22E'),
  ilalang: (k) => { for (let x = 2; x < 14; x += 2) { const t = 5 + ((k.r() * 6) | 0); k.kotak(x, t, x, 15, '#5FA544', 0.25).titik(x + 1, t + 2, '#7CC058'); } },
  padi: (k) => { for (let x = 1; x < 15; x += 2) { const t = 3 + ((k.r() * 4) | 0); k.kotak(x, t + 3, x, 15, '#93B347', 0.2).kotak(x, t, x + (x % 4 === 1 ? 1 : 0), t + 3, '#E4B940', 0.15); } },
  kaktus: (k) => { k.isi('#4F8F43', 0.1); for (const x of [2, 6, 10, 14]) k.kotak(x, 0, x, 15, '#3B7434'); k.bintik(12, '#E8EBC4'); },
  labu: (k) => { k.isi('#DE8424', 0.08); for (const x of [0, 5, 10, 15]) k.kotak(x, 0, x, 15, '#B9651A'); },
  labuatas: (k) => k.isi('#DE8424', 0.1).kotak(6, 6, 9, 9, '#5C7A2B'),
  jerami: (k) => { k.isi('#DDB44E', 0.2); k.kotak(0, 4, 15, 4, '#9C5A2B').kotak(0, 11, 15, 11, '#9C5A2B'); },
  papan: papan('#C79A5E', '#9C7340'), papantua: papan('#7E5333', '#5B3A22'), papanputih: papan('#E9E1CF', '#C4B9A1'),
  bata: bata('#B2503B', '#CDBFAE'), bataputih: bata('#EDE6D9', '#C6BDAE'), batabatu: bata('#92979A', '#6A6F73'),
  batubulat: (k) => { k.isi('#61666A', 0.08); for (const [x, y, w, h] of [[0, 0, 4, 3], [6, 0, 5, 4], [12, 1, 3, 4], [1, 5, 5, 4], [8, 6, 4, 3], [13, 7, 2, 4], [0, 11, 3, 4], [5, 11, 5, 4], [11, 12, 4, 3]]) k.kotak(x, y, x + w - 1, y + h - 1, '#9A9EA0', 0.12); },
  semen: (k) => k.isi('#B4B6B1', 0.06).bintik(14, '#A0A29D'),
  marmer: (k) => { k.isi('#F1EEE8', 0.03); for (let i = 0; i < 14; i++) k.titik((i + 2) % 16, (i * 2 + (k.r() * 2)) % 16 | 0, '#CFCBC6'); k.kotak(0, 15, 15, 15, '#D9D5CE'); },
  keramik: (k) => { k.isi('#F2F3EF', 0.02); k.kotak(0, 7, 15, 7, '#C8CEC9').kotak(0, 15, 15, 15, '#C8CEC9').kotak(7, 0, 7, 15, '#C8CEC9').kotak(15, 0, 15, 15, '#C8CEC9'); },
  tegel: (k) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = Math.min(x, 15 - x), b = Math.min(y, 15 - y), s = a + b; k.titik(x, y, s < 3 ? '#B5452F' : s === 7 || s === 8 ? '#E9B44C' : a > 5 && b > 5 ? '#B5452F' : s > 8 ? '#F0E4C8' : '#2C6C6B'); } },
  genteng: genteng('#C0563A'), gentengbiru: genteng('#3B6A98'),
  kaca: (k) => { k.kotak(0, 0, 15, 15, '#CFE6EC').bersih(1, 1, 14, 14); for (const [x, y] of [[3, 5], [4, 4], [5, 3], [10, 12], [11, 11], [12, 10], [4, 5], [5, 4]]) k.titik(x, y, '#F2FCFF'); },
  kacabiru: kacaGedung('#5DA3CB'), kacagelap: kacaGedung('#39505F'), kacahijau: kacaGedung('#5EAB98'),
  besi: (k) => { k.isi('#CBD0D2', 0.03).kotak(0, 15, 15, 15, '#A5ACAF').kotak(0, 0, 15, 0, '#E4E8E9'); },
  emas: (k) => { k.isi('#F0BC3C', 0.06).bingkai('#D69B22'); for (let i = 3; i < 10; i++) k.titik(i, 12 - i, '#FFE593'); },
  seng: (k) => { for (let x = 0; x < 16; x++) k.kotak(x, 0, x, 15, '#A9B7BC', 0.03).kotak(x, 0, x, 15, '#A9B7BC', 0); for (let x = 0; x < 16; x += 4) k.kotak(x, 0, x, 15, '#84949B').kotak(x + 2, 0, x + 2, 15, '#C8D4D8'); },
  pintuatas: (k) => { k.isi('#8C5B34', 0.06).bingkai('#5E3B20').kotak(3, 3, 12, 9, '#5E3B20').bersih(4, 4, 11, 8).kotak(7, 4, 8, 8, '#5E3B20'); },
  pintubawah: (k) => { k.isi('#8C5B34', 0.06).bingkai('#5E3B20').kotak(3, 4, 12, 12, '#744A29').kotak(4, 5, 11, 11, '#8C5B34').kotak(12, 1, 13, 2, '#F0BC3C'); },
  panjat: (k) => { k.kotak(2, 0, 3, 15, '#A87B45').kotak(12, 0, 13, 15, '#A87B45'); for (const y of [2, 6, 10, 14]) k.kotak(1, y, 14, y, '#C79A5E'); },
  aspal: (k) => k.isi('#4B4F54', 0.12).bintik(16, '#5E6368'),
  garisz: garis(false), garisx: garis(true), zebraz: zebra(false), zebrax: zebra(true),
  trotoar: (k) => k.isi('#BDB8AC', 0.06).bingkai('#A39E92'),
  conblock: bata('#C07C5E', '#9A5E45', 8),
  rambu: (k) => { k.kotak(0, 0, 15, 15, '#1F6FB2').bingkai('#F1EDE4').kotak(7, 4, 8, 12, '#F1EDE4').kotak(5, 6, 10, 6, '#F1EDE4').kotak(6, 5, 9, 5, '#F1EDE4'); },
  lemari: (k) => { LUKIS.papantua(k); k.bingkai('#4A2E1A').kotak(7, 0, 8, 15, '#4A2E1A').kotak(5, 7, 5, 9, '#F0BC3C').kotak(10, 7, 10, 9, '#F0BC3C'); },
  rakbuku: (k) => { k.isi('#5B3A22', 0.05); for (const y of [1, 9]) for (let x = 1; x < 15; x++) k.kotak(x, y + ((k.r() * 2) | 0), x, y + 5, ['#B2503B', '#2C6C6B', '#E9B44C', '#3C4A9C', '#EDE6D9'][(k.r() * 5) | 0]); k.kotak(0, 7, 15, 8, '#C79A5E').kotak(0, 15, 15, 15, '#C79A5E').kotak(0, 0, 15, 0, '#C79A5E'); },
  peti: (k) => { LUKIS.papan(k); k.bingkai('#5B3A22').kotak(0, 5, 15, 5, '#5B3A22').kotak(7, 4, 8, 7, '#D8DCDD'); },
  layar: (k) => { k.isi('#2467A8', 0.05).kotak(0, 9, 15, 15, '#57A845').kotak(10, 2, 12, 4, '#FFE593').kotak(3, 6, 6, 11, '#E9E1CF').kotak(2, 5, 7, 6, '#C0563A'); },
  kompor: (k) => { k.isi('#3A3D40', 0.05); for (const [x, y] of [[2, 2], [9, 2], [2, 9], [9, 9]]) k.kotak(x, y, x + 4, y + 4, '#6E7478').kotak(x + 1, y + 1, x + 3, y + 3, '#24262B'); },
  kulkas: (k) => { k.isi('#E6EAEB', 0.02).bingkai('#B4BBBD').kotak(0, 6, 15, 6, '#9AA2A5').kotak(12, 2, 12, 4, '#7E878A').kotak(12, 8, 12, 12, '#7E878A'); },
  dagangan: (k) => { k.isi('#5C6468', 0.03); for (const y of [0, 5, 10]) { for (let x = 1; x < 15; x += 2) k.kotak(x, y + 1, x + 1, y + 3, ['#C23B2E', '#F2BE3A', '#3587C9', '#4E9A45', '#F1EDE4', '#E8822E'][(k.r() * 6) | 0]); k.kotak(0, y + 4, 15, y + 4, '#D5DBDC'); } },
  lampu: (k) => { k.isi('#FFE08A', 0.06).bingkai('#E0A63C').kotak(4, 4, 11, 11, '#FFF6D2'); },
  lampuputih: (k) => k.isi('#FFFDF2', 0.01),
  lampion: (k) => { k.isi('#E2432F', 0.05); for (const y of [1, 5, 9, 13]) k.kotak(0, y, 15, y, '#FFB04A'); },
  neonmerah: neon('#FF4A3D'), neonbiru: neon('#3FB4FF'), neonhijau: neon('#4FE07A'), neonpink: neon('#FF6FC0'),
  kainmerah: kain('#B83A34'), kainhijau: kain('#3E8A58'), kainbiru: kain('#3E70AE'),
};
for (const [n, w] of CAT) LUKIS['cat' + n] = (k) => k.isi(w, 0.045);

/** Satu larik besar RGBA, 16x16 per lapis. */
export function lukisSemua() {
  const isi = new Uint8Array(NAMA_TEKSTUR.length * 1024);
  NAMA_TEKSTUR.forEach((n, i) => {
    if (!LUKIS[n]) throw new Error('Tekstur belum dilukis: ' + n);
    const k = new Kanvas(n);
    LUKIS[n](k);
    // Titik bening diberi warna rata-rata supaya tepinya tidak hitam dari jauh
    let r = 0, g = 0, b = 0, c = 0;
    for (let j = 0; j < 1024; j += 4) if (k.p[j + 3]) { r += k.p[j]; g += k.p[j + 1]; b += k.p[j + 2]; c++; }
    for (let j = 0; j < 1024; j += 4) if (!k.p[j + 3]) { k.p[j] = r / c; k.p[j + 1] = g / c; k.p[j + 2] = b / c; }
    isi.set(k.p, i * 1024);
  });
  return { isi, lapis: NAMA_TEKSTUR.length };
}
