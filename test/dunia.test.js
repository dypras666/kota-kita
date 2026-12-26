import test from 'node:test';
import assert from 'node:assert/strict';
import { S, H, ID, DEF, idx, DASAR as G, putarId } from '../src/blok.js';
import { buatDunia, MULAI, TATA } from '../src/pembuat.js';
import { hitungCahaya } from '../src/cahaya.js';
import { semuaBangunan, buatBangunan } from '../src/bangunan.js';
import { padatkan, bongkar } from '../src/simpan.js';
import { lukisSemua } from '../src/tekstur.js';
import { Dunia } from '../src/dunia.js';
import { Penghuni } from '../src/makhluk.js';

const kota = buatDunia('kota');
const dunia = (B) => Object.assign(Object.create(Dunia.prototype), { B, batalan: [], w: { postMessage() {} } });
const badan = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, r: 0.3, t: 1.78, tanah: false });

test('semua tekstur dan bangunan bisa dibuat, putar 4x kembali semula', () => {
  lukisSemua();
  for (const k of semuaBangunan) { const r = buatBangunan(k); assert.deepEqual(r.putar(1).putar(3).isi, r.isi, k); assert.ok(r.isi.every((n) => n === 0 || n === 255 || DEF[n]), k); }
  assert.equal(putarId(ID.kursi + 3, 1), ID.kursi);
});
test('simpan lalu buka lagi sama persis', () => {
  const { B, meta } = bongkar(padatkan(kota, { nama: 'Kota' }));
  assert.equal(Buffer.compare(B, kota), 0); assert.equal(meta.nama, 'Kota');
  assert.throws(() => bongkar(padatkan(kota, {}).slice(0, 5000)));
});
test('cahaya daerah sama dengan hitung ulang penuh setelah diubah', () => {
  const B = kota.slice(), A = new Uint8Array(B.length), C = new Uint8Array(B.length);
  hitungCahaya(B, A);
  for (const [x, y, z, n] of [[128, G + 3, 150, ID.lampu], [129, G + 1, 150, ID.batu], [127, G, 150, 0]]) B[idx(x, y, z)] = n;
  hitungCahaya(B, A, 127 - 15, 135, 129 + 15, 165);
  hitungCahaya(B, C);
  assert.equal(Buffer.compare(A, C), 0);
});
test('titik mulai bebas di setiap dunia', () => {
  for (const j of ['kota', 'alam', 'datar']) { const d = dunia(j === 'kota' ? kota : buatDunia(j)), [x, y, z] = MULAI[j]; assert.equal(d.tabrak(x, y, z, 0.3, 1.78), null, j); assert.ok(DEF[d.ambil(Math.floor(x), y - 1, Math.floor(z))].padat, j); }
});
test('badan jatuh, berdiri, naik satu balok, tertahan dua balok', () => {
  const B = buatDunia('datar'), d = dunia(B), b = badan(128.5, G + 6, 128.5);
  for (let i = 0; i < 200; i++) { b.vy -= 24 / 60; d.gerak(b, 1 / 60); }
  assert.ok(b.tanah && Math.abs(b.y - (G + 1)) < 0.01, String(b.y));
  for (let z = 120; z < 136; z++) { B[idx(131, G + 1, z)] = ID.batu; for (const y of [1, 2, 3]) B[idx(134, G + y, z)] = ID.batu; }
  for (let i = 0; i < 180; i++) { b.vx = 4; b.vy -= 24 / 60; d.gerak(b, 1 / 60); }
  assert.ok(b.x > 132 && b.x < 134, String(b.x));
});
test('ubah lalu batal mengembalikan balok', () => {
  const B = kota.slice(), d = dunia(B);
  assert.equal(d.ubah([[128, G + 1, 150, ID.bata], [128, G + 1, 150, ID.kaca], [128, 0, 150, 0]]), 2);
  assert.ok(d.batal()); assert.equal(Buffer.compare(B, kota), 0);
});
test('sinar mengenai lantai dan memberi arah yang benar', () => {
  const s = dunia(kota).sinar({ x: 128.5, y: G + 3, z: 150.5 }, { x: 0, y: -1, z: 0 }, 9);
  assert.equal(s.y, G); assert.deepEqual(s.n, [0, 1, 0]);
});
test('air: sungai di tanah, isi lubang, air terjun', () => {
  const B = buatDunia('datar'), d = dunia(B), atas = (x, z) => ({ x, y: G, z, id: ID.rumput, n: [0, 1, 0] });
  d.ubah(d.tuangAir(atas(128, 128)));
  for (const a of [127, 128, 129]) assert.equal(d.ambil(a, G, 128), ID.air);
  assert.equal(d.ambil(128, G + 1, 128), 0);
  const gali = []; for (let x = 100; x < 106; x++) for (let z = 100; z < 104; z++) for (const y of [G, G - 1]) gali.push([x, y, z, 0]);
  d.ubah(gali);
  const isi = d.tuangAir({ x: 102, y: G - 2, z: 102, n: [0, 1, 0] });
  assert.equal(isi.length, 24); assert.ok(isi.every((q) => q[1] === G - 1));
  for (let y = 1; y < 7; y++) B[idx(150, G + y, 150)] = ID.batu;
  d.ubah(d.tuangAir({ x: 150, y: G + 6, z: 150, n: [1, 0, 0] }));
  for (let y = 0; y < 7; y++) assert.equal(d.ambil(151, G + y, 150), ID.air, 'y' + y);
  assert.equal(d.sinar({ x: 128.5, y: G + 3, z: 128.5 }, { x: 0, y: -1, z: 0 }, 9, true).id, ID.air);
});
test('lalu lintas 5 menit tidak macet dan tetap di jalan', () => {
  const p = new Penghuni(dunia(kota)), jauh = { x: -99, y: 0, z: -99 };
  p.huni('kota');
  const mobil = p.isi.filter((m) => m.jalur), tempuh = mobil.map(() => 0);
  let akhir = null;
  for (let i = 0; i < 300 * 20; i++) {
    const lalu = mobil.map((m) => [m.x, m.z]);
    p.perbarui(0.05, jauh);
    mobil.forEach((m, k) => { const j = Math.hypot(m.x - lalu[k][0], m.z - lalu[k][1]); if (i) { tempuh[k] += j; assert.ok(j < 1.2, 'mobil melompat ' + j); } });
    if (i === 240 * 20) akhir = [...tempuh];
  }
  const maju = tempuh.map((t, k) => t - akhir[k]);
  assert.equal(mobil.length, 16);
  assert.ok(maju.filter((t) => t > 30).length >= 14, 'menit terakhir: ' + maju.map(Math.round));
  for (const m of mobil) assert.ok(m.x > TATA.awal && m.z > TATA.awal && DEF[kota[idx(Math.floor(m.x), G, Math.floor(m.z))]].label.match(/Aspal|Zebra/), `${m.x} ${m.z}`);
});
