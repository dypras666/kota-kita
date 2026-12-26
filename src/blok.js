// Daftar semua balok: nama, bentuk, tekstur. Dipakai bersama oleh halaman, pekerja dunia, dan tes.
export const S = 256, H = 96, DASAR = 14; // lebar dunia, tinggi dunia, tinggi permukaan tanah
export const idx = (x, y, z) => (y << 16) | (z << 8) | x;
export const KOSONGKAN = 255; // di rancangan bangunan: paksa jadi udara. 0 berarti biarkan apa adanya

export const NAMA_TEKSTUR = [];
const tek = (n) => { let i = NAMA_TEKSTUR.indexOf(n); if (i < 0) i = NAMA_TEKSTUR.push(n) - 1; return i; };

/** DEF[id] = { nama, label, tab, t: [atas, bawah, sisi], bentuk, tembus, cahaya, dasar, putar } */
export const DEF = [null];
export const ID = {};
export const TAB = ['Alam', 'Bangunan', 'Warna', 'Jalan', 'Perabot', 'Lampu'];

function blok(nama, label, tab, t, o = {}) {
  const [a, b = a, s = a] = Array.isArray(t) ? t : [t];
  const id = DEF.length;
  DEF.push({ id, nama, label, tab, t: [tek(a), tek(b), tek(s)], bentuk: 'kubus', tembus: false, padat: true, cahaya: 0, ...o });
  ID[nama] = id;
  return id;
}
/** Balok yang punya arah: 4 id berurutan, arah 0 utara (-z), 1 timur, 2 selatan, 3 barat. */
function arah(nama, label, tab, t, o) {
  const dasar = DEF.length;
  for (let r = 0; r < 4; r++) {
    const p = { ...o, putar: dasar, r };
    if (o.kotak) p.kotak = o.kotak.map((k) => putarKotak(k, r));
    blok(r ? nama + r : nama, label, r ? null : tab, typeof t === 'function' ? t(r) : t, p);
  }
}
const putarKotak = (k, r) => { let [x0, y0, z0, x1, y1, z1, tx] = k; for (; r; r--) [x0, z0, x1, z1] = [16 - z1, x0, 16 - z0, x1]; return tx ? [x0, y0, z0, x1, y1, z1, tx] : [x0, y0, z0, x1, y1, z1]; };
const K = { bentuk: 'kotak', tembus: true };

// ---- alam
blok('rumput', 'Rumput', 'Alam', ['rumput', 'tanah', 'rumputsisi']);
blok('tanah', 'Tanah', 'Alam', 'tanah');
blok('pasir', 'Pasir', 'Alam', 'pasir');
blok('batu', 'Batu', 'Alam', 'batu');
blok('kerikil', 'Kerikil', 'Alam', 'kerikil');
blok('salju', 'Salju', 'Alam', 'salju');
blok('es', 'Es', 'Alam', 'es');
blok('air', 'Air', 'Alam', 'air', { bentuk: 'air', tembus: true, padat: false });
blok('batang', 'Batang kayu', 'Alam', ['batangatas', 'batangatas', 'batang']);
blok('batangputih', 'Batang palem', 'Alam', ['batangatas', 'batangatas', 'batangputih']);
blok('daun', 'Daun', 'Alam', 'daun');
blok('daunpinus', 'Daun cemara', 'Alam', 'daunpinus');
blok('daunbunga', 'Daun bugenvil', 'Alam', 'daunbunga');
blok('bungamerah', 'Bunga merah', 'Alam', 'bungamerah', { bentuk: 'silang', tembus: true, padat: false });
blok('bungakuning', 'Bunga kuning', 'Alam', 'bungakuning', { bentuk: 'silang', tembus: true, padat: false });
blok('ilalang', 'Ilalang', 'Alam', 'ilalang', { bentuk: 'silang', tembus: true, padat: false });
blok('padi', 'Padi', 'Alam', 'padi', { bentuk: 'silang', tembus: true, padat: false });
blok('kaktus', 'Kaktus', 'Alam', 'kaktus', { ...K, kotak: [[2, 0, 2, 14, 16, 14]] });
blok('labu', 'Labu', 'Alam', ['labuatas', 'labuatas', 'labu']);
blok('jerami', 'Jerami', 'Alam', 'jerami');

// ---- bangunan
blok('papan', 'Papan kayu', 'Bangunan', 'papan');
blok('papantua', 'Papan jati', 'Bangunan', 'papantua');
blok('papanputih', 'Papan putih', 'Bangunan', 'papanputih');
blok('bata', 'Bata merah', 'Bangunan', 'bata');
blok('bataputih', 'Bata putih', 'Bangunan', 'bataputih');
blok('batabatu', 'Bata batu', 'Bangunan', 'batabatu');
blok('batubulat', 'Batu kali', 'Bangunan', 'batubulat');
blok('semen', 'Semen', 'Bangunan', 'semen');
blok('marmer', 'Marmer', 'Bangunan', 'marmer');
blok('keramik', 'Keramik', 'Bangunan', 'keramik');
blok('tegel', 'Tegel kunci', 'Bangunan', 'tegel');
blok('genteng', 'Genteng merah', 'Bangunan', 'genteng');
blok('gentengbiru', 'Genteng biru', 'Bangunan', 'gentengbiru');
blok('kaca', 'Kaca bening', 'Bangunan', 'kaca', { tembus: true, kaca: true });
blok('kacabiru', 'Kaca gedung biru', 'Bangunan', 'kacabiru');
blok('kacagelap', 'Kaca gedung gelap', 'Bangunan', 'kacagelap');
blok('kacahijau', 'Kaca gedung hijau', 'Bangunan', 'kacahijau');
blok('besi', 'Besi', 'Bangunan', 'besi');
blok('emas', 'Emas', 'Bangunan', 'emas');
blok('seng', 'Seng', 'Bangunan', 'seng');
for (const [n, l, t] of [['papan', 'papan', 'papan'], ['semen', 'semen', 'semen'], ['genteng', 'genteng', 'genteng'], ['batabatu', 'bata batu', 'batabatu'], ['marmer', 'marmer', 'marmer']]) {
  blok('pelat' + n, 'Pelat ' + l, 'Bangunan', t, { ...K, kotak: [[0, 0, 0, 16, 8, 16]] });
  arah('undak' + n, 'Tangga ' + l, 'Bangunan', t, { ...K, kotak: [[0, 0, 0, 16, 8, 16], [0, 8, 0, 16, 16, 8]] });
}
const SAMBUNG = (tengah, balok) => (m) => [tengah, ...balok.flatMap(([a, b, l]) => [
  m & 1 && [8 - l, a, 0, 8 + l, b, 8], m & 2 && [8, a, 8 - l, 16, b, 8 + l], m & 4 && [8 - l, a, 8, 8 + l, b, 16], m & 8 && [0, a, 8 - l, 8, b, 8 + l]].filter(Boolean))];
blok('pagar', 'Pagar kayu', 'Bangunan', 'papan', { ...K, sambung: SAMBUNG([6, 0, 6, 10, 16, 10], [[5, 8, 1], [11, 14, 1]]), tinggi: 1.5 });
blok('pagarbesi', 'Pagar besi', 'Bangunan', 'besi', { ...K, sambung: SAMBUNG([7, 0, 7, 9, 16, 9], [[2, 4, 1], [13, 15, 1]]), tinggi: 1.5 });
blok('kacatipis', 'Kaca tipis', 'Bangunan', 'kaca', { ...K, sambung: SAMBUNG([7, 0, 7, 9, 16, 9], [[0, 16, 1]]), kaca: true });
// Pintu: dasar + 4 = bagian atas, + 8 = terbuka
{
  const dasar = DEF.length;
  for (const buka of [0, 1]) for (const atas of [0, 1]) for (let r = 0; r < 4; r++) {
    blok(`pintu${buka || atas || r ? `_${buka}${atas}${r}` : ''}`, 'Pintu', buka || atas || r ? null : 'Bangunan', atas ? 'pintuatas' : 'pintubawah',
      { ...K, kotak: [putarKotak([0, 0, 0, 16, 16, 3], buka ? (r + 1) % 4 : r)], putar: DEF.length - r, r, pintu: { dasar, buka, atas }, kaca: true });
  }
}
arah('panjat', 'Tangga panjat', 'Bangunan', 'panjat', { ...K, kotak: [[0, 0, 0, 16, 16, 1]], padat: false, panjat: true, kaca: true });

// ---- warna
export const CAT = [['putih', '#F1EDE4'], ['krem', '#EAD7A8'], ['kuning', '#F2BE3A'], ['oranye', '#E8822E'], ['merah', '#C23B2E'], ['pink', '#EE94AC'], ['ungu', '#7F4FA0'], ['nila', '#3C4A9C'],
  ['biru', '#3587C9'], ['toska', '#279C96'], ['hijau', '#4E9A45'], ['limau', '#9CC93F'], ['coklat', '#7A5236'], ['abu', '#8E9496'], ['abutua', '#4E5558'], ['hitam', '#24262B']];
for (const [n] of CAT) blok('cat' + n, 'Tembok ' + (n === 'abutua' ? 'abu tua' : n), 'Warna', 'cat' + n);

// ---- jalan
blok('aspal', 'Aspal', 'Jalan', 'aspal');
arah('aspalgaris', 'Aspal bergaris', 'Jalan', (r) => [r % 2 ? 'garisx' : 'garisz', 'aspal', 'aspal'], {});
arah('zebra', 'Zebra cross', 'Jalan', (r) => [r % 2 ? 'zebrax' : 'zebraz', 'aspal', 'aspal'], {});
blok('trotoar', 'Trotoar', 'Jalan', 'trotoar');
blok('conblock', 'Conblock', 'Jalan', 'conblock');
blok('tiang', 'Tiang', 'Jalan', 'besi', { ...K, kotak: [[6, 0, 6, 10, 16, 10]] });
blok('kerucut', 'Kerucut jalan', 'Jalan', 'catoranye', { ...K, kotak: [[2, 0, 2, 14, 2, 14], [4, 2, 4, 12, 6, 12], [5, 6, 5, 11, 9, 11, tek('catputih') + 1], [6, 9, 6, 10, 13, 10]] });
arah('rambu', 'Rambu', 'Jalan', 'rambu', { ...K, kotak: [[7, 0, 9, 9, 8, 11, tek('besi') + 1], [2, 5, 11, 14, 16, 12]], kaca: true });

// ---- perabot
const kayu = tek('papantua') + 1, besi = tek('besi') + 1, putih = tek('catputih') + 1;
blok('meja', 'Meja', 'Perabot', 'papantua', { ...K, kotak: [[0, 13, 0, 16, 16, 16], [1, 0, 1, 3, 13, 3], [13, 0, 1, 15, 13, 3], [1, 0, 13, 3, 13, 15], [13, 0, 13, 15, 13, 15]] });
arah('kursi', 'Kursi', 'Perabot', 'papan', { ...K, kotak: [[3, 7, 3, 13, 9, 13], [3, 9, 11, 13, 16, 13], [3, 0, 3, 5, 7, 5], [11, 0, 3, 13, 7, 5], [3, 0, 11, 5, 7, 13], [11, 0, 11, 13, 7, 13]] });
arah('sofa', 'Sofa', 'Perabot', 'kainmerah', { ...K, kotak: [[0, 0, 0, 16, 8, 16], [0, 8, 11, 16, 15, 16], [0, 8, 0, 2, 11, 11], [14, 8, 0, 16, 11, 11]] });
arah('kasur', 'Kasur', 'Perabot', 'kainbiru', { ...K, kotak: [[0, 0, 0, 16, 4, 16, kayu], [0, 4, 0, 16, 9, 16], [2, 9, 10, 14, 11, 15, putih]] });
blok('lemari', 'Lemari', 'Perabot', ['papantua', 'papantua', 'lemari']);
blok('rakbuku', 'Rak buku', 'Perabot', ['papan', 'papan', 'rakbuku']);
blok('peti', 'Peti', 'Perabot', 'peti', { ...K, kotak: [[1, 0, 1, 15, 14, 15]] });
arah('tv', 'TV', 'Perabot', 'cathitam', { ...K, kotak: [[0, 2, 12, 16, 14, 13], [1, 3, 11, 15, 13, 12, tek('layar') + 1], [6, 0, 11, 10, 2, 15]] });
arah('komputer', 'Komputer', 'Perabot', 'catabutua', { ...K, kotak: [[2, 4, 9, 14, 13, 10], [3, 5, 8, 13, 12, 9, tek('layar') + 1], [6, 0, 8, 10, 4, 11], [3, 0, 2, 13, 1, 6]] });
blok('kompor', 'Kompor', 'Perabot', ['kompor', 'besi', 'besi']);
blok('kulkas', 'Kulkas', 'Perabot', ['besi', 'besi', 'kulkas']);
blok('potbunga', 'Pot bunga', 'Perabot', 'bata', { ...K, kotak: [[5, 0, 5, 11, 6, 11], [3, 6, 3, 13, 13, 13, tek('daun') + 1]] });
for (const [n, l] of [['merah', 'merah'], ['hijau', 'hijau'], ['biru', 'biru']]) blok('karpet' + n, 'Karpet ' + l, 'Perabot', 'kain' + n, { ...K, kotak: [[0, 0, 0, 16, 1, 16]] });
arah('rakdagang', 'Rak dagangan', 'Perabot', 'dagangan', { ...K, kotak: [[0, 0, 9, 16, 16, 16, besi], [0, 1, 6, 16, 15, 9]] });

// ---- lampu
blok('lampu', 'Lampu', 'Lampu', 'lampu', { cahaya: 15 });
blok('lampuputih', 'Lampu plafon', 'Lampu', 'lampuputih', { ...K, kotak: [[2, 13, 2, 14, 16, 14]], cahaya: 14, padat: false });
blok('lampion', 'Lampion', 'Lampu', 'lampion', { ...K, kotak: [[4, 2, 4, 12, 12, 12], [7, 12, 7, 9, 16, 9, besi]], cahaya: 13, padat: false });
blok('obor', 'Obor', 'Lampu', 'papan', { ...K, kotak: [[7, 0, 7, 9, 9, 9], [6, 9, 6, 10, 13, 10, tek('lampu') + 1]], cahaya: 13, padat: false });
for (const [n, l] of [['merah', 'merah'], ['biru', 'biru'], ['hijau', 'hijau'], ['pink', 'pink']]) blok('neon' + n, 'Neon ' + l, 'Lampu', 'neon' + n, { cahaya: 9 });

DEF.forEach((d) => { if (d?.bentuk === 'kotak' && !d.sambung) d.kotak = d.kotak.map((k) => (k.length === 6 ? [...k, 0] : k)); });
if (DEF.length > 250) throw new Error('Terlalu banyak balok');

// Tabel cepat untuk pekerja dunia
export const RAPAT = new Uint8Array(256), CAHAYA = new Uint8Array(256);
DEF.forEach((d, i) => { if (d) { RAPAT[i] = d.bentuk === 'kubus' && !d.tembus ? 1 : 0; CAHAYA[i] = d.cahaya; } });

const PENUH = [[0, 0, 0, 16, 16, 16, 0]];
/** Kotak penyusun sebuah balok (satuan 1/16). tetangga(dx, dz) dibutuhkan pagar dan kaca tipis. */
export function kotakBlok(id, tetangga) {
  const d = DEF[id];
  if (!d) return [];
  if (d.sambung) {
    const nyambung = (n) => n && (RAPAT[n] || DEF[n].sambung);
    const m = (nyambung(tetangga(0, -1)) ? 1 : 0) | (nyambung(tetangga(1, 0)) ? 2 : 0) | (nyambung(tetangga(0, 1)) ? 4 : 0) | (nyambung(tetangga(-1, 0)) ? 8 : 0);
    return d.sambung(m).map((k) => [...k, 0]);
  }
  return d.kotak || (d.bentuk === 'silang' ? [[3, 0, 3, 13, 13, 13, 0]] : PENUH);
}
export const putarId = (id, r) => { const p = DEF[id]?.putar; return p == null ? id : p + ((id - p + r) & 3); };
export const daftarTab = (tab) => DEF.filter((d) => d && d.tab === tab);
