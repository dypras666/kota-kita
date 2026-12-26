import test from 'node:test';
import assert from 'node:assert/strict';
import { Pengendali, tetangga } from '../src/stik.js';
import { angkatTangan, DuaTangan, bentukTangan, lurusJari } from '../src/tangan.js';

/** Tangan buatan: sudut tekuk tiap jari (0 lurus, 1 terlipat), celah jempol-telunjuk dalam satuan telapak. */
export function tangan({ x, y, u = 0.12, tekuk = [0, 0, 0, 0], celah = null, sisi = 'Right' }) {
  const w = Array.from({ length: 21 }, () => [0, 0, 0]);
  [5, 9, 13, 17].forEach((m, i) => {
    let a = 0, p = [(i - 1) * 0.022, -0.09, 0];
    w[m] = p;
    [0.045, 0.028, 0.022].forEach((l, j) => { if (j) a += tekuk[i] * 1.75; p = [p[0], p[1] - Math.cos(a) * l, p[2] - Math.sin(a) * l]; w[m + 1 + j] = p; });
  });
  w[1] = [-0.03, -0.03, 0]; w[2] = [-0.045, -0.05, 0]; w[3] = [-0.055, -0.07, 0]; w[4] = [-0.065, -0.09, 0];
  if (celah != null) w[4] = [w[8][0] - celah * 0.09, w[8][1], w[8][2]];
  return { p: w.map((q) => ({ x: x + q[0] / 0.09 * u, y: y + q[1] / 0.09 * u })), w, sisi };
}
const main = (d, isi, t0 = 0, n = 6) => { let h; for (let i = 0; i < n; i++) h = d.isi(typeof isi === 'function' ? isi(i) : isi, 1, t0 + i / 30); return h; };

test('gamepad: sumbu macet diabaikan, ketukan kilat tidak hilang, HP jadi stik', () => {
  const p = new Pengendali({}), pad = (axes, tekan = []) => [{ index: 0, connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: tekan.includes(i), value: 0 })) }];
  assert.equal(p.baca(0, pad([-1, 0, 0, 0])).lx, 0);
  p.baca(1, pad([0, 0, 0, 0]));
  assert.ok(p.baca(2, pad([1, 0, 0, 0])).lx > 0.9);
  assert.ok(p.baca(3, pad([0, 0, 0, 0], [6])).baru.has(6)); assert.equal(p.baca(4, pad([0, 0, 0, 0], [6])).baru.has(6), false);
  const c = Array(17).fill(0), m = (o) => ({ id: 'a', s: [0, 0], g: [0, 0], b: [], c: [...c], ...o });
  p.terima(m({}), 5); p.baca(5); c[3]++;
  p.terima(m({ g: [0.2, 0] }), 6);
  const h = p.baca(6); assert.ok(h.baru.has(3)); assert.equal(h.dx, 0.2); assert.equal(h.aktif, 'hp'); assert.equal(p.baca(7).dx, 0);
});
test('pindah tombol memilih yang searah', () => {
  const k = (l, t) => ({ left: l, top: t, right: l + 80, bottom: t + 40 }), d = [k(100, 0), k(0, 50), k(100, 50)];
  assert.equal(tetangga(k(0, 0), d, 1, 0), 0); assert.equal(tetangga(k(0, 0), d, 0, 1), 1); assert.equal(tetangga(k(0, 0), d, -1, 0), -1);
});
test('bentuk tangan dibedakan', () => {
  const b = (o) => { const t = tangan({ x: 0.5, y: 0.5, ...o }), c = Math.hypot(t.p[4].x - t.p[8].x, t.p[4].y - t.p[8].y) / 0.12; return bentukTangan(c, lurusJari(t.w), 'buka'); };
  assert.equal(b({}), 'buka');
  assert.equal(b({ tekuk: [1, 1, 1, 1] }), 'kepal');
  assert.equal(b({ tekuk: [1, 1, 1, 1], celah: 0.1 }), 'kepal', 'jempol menempel telunjuk saat mengepal bukan cubitan');
  assert.equal(b({ tekuk: [0.45, 0, 0, 0], celah: 0.1 }), 'cubit');
  assert.equal(b({ tekuk: [0.45, 1, 1, 1], celah: 0.1 }), 'cubit', 'mencubit dengan jari lain terlipat');
  assert.equal(b({ tekuk: [0, 0, 1, 1] }), 'dua');
  assert.equal(b({ tekuk: [0, 1, 1, 1] }), 'satu');
});
test('kanan dan kiri tidak tertukar', () => {
  const d = new DuaTangan(), kanan = tangan({ x: 0.3, y: 0.6 }), kiri = tangan({ x: 0.7, y: 0.6, tekuk: [1, 1, 1, 1], sisi: 'Left' });
  const h = main(d, [kiri, kanan], 0, 10);
  assert.equal(h.k.b, 'kepal'); assert.equal(h.n.b, 'buka');
  // tangan kiri sendirian menyeberang ke sisi kanan: label yang sudah dipelajari tetap mengenalinya
  const s = main(d, [], 1, 20), l = main(d, [tangan({ x: 0.3, y: 0.6, sisi: 'Left' })], 3);
  assert.equal(s.n, null); assert.ok(l.k); assert.equal(l.n, null);
});
test('label terbalik pun dipelajari', () => {
  const d = new DuaTangan();
  main(d, [tangan({ x: 0.3, y: 0.6, sisi: 'Left' }), tangan({ x: 0.7, y: 0.6, sisi: 'Right' })], 0, 10);
  main(d, [], 1, 20);
  assert.ok(main(d, [tangan({ x: 0.55, y: 0.6, sisi: 'Left' })], 3).n);
});
test('gerak ke kanan pemain = penunjuk ke kanan', () => {
  const d = new DuaTangan(), a = main(d, [tangan({ x: 0.35, y: 0.6 })]).n.x, b = main(d, [tangan({ x: 0.28, y: 0.6 })], 0.2, 12).n.x;
  assert.ok(b > a + 0.08, `${a} ${b}`);
});
test('mencubit tidak menggeser sasaran', () => {
  const d = new DuaTangan(), a = main(d, [tangan({ x: 0.33, y: 0.6 })], 0, 15).n;
  const c = main(d, (i) => [tangan({ x: 0.33, y: 0.6, tekuk: [i * 0.1, 0, 0, 0], celah: Math.max(0.05, 0.6 - i * 0.12) })], 0.5, 6).n;
  assert.equal(c.b, 'cubit');
  assert.ok(Math.hypot(c.x - a.x, c.y - a.y) < 0.06, `${JSON.stringify([a.x, a.y, c.x, c.y])}`);
});
test('angkat tangan kiri = jalan, geser = belok, turun = berhenti', () => {
  assert.equal(angkatTangan(null, true).jalan, false);
  assert.equal(angkatTangan({ tx: 0.5, ty: 0.6 }, false).maju, 0);
  const a = angkatTangan({ tx: 0.55, ty: 0.3 }, false); assert.ok(a.maju > 1); assert.equal(a.belok, 0);
  assert.ok(angkatTangan({ tx: 0.1, ty: 0.3 }, true).belok < -0.5); assert.ok(angkatTangan({ tx: 0.9, ty: 0.3 }, true).belok > 0.5);
  assert.equal(angkatTangan({ tx: 0.5, ty: 0.48 }, false).jalan, false); assert.equal(angkatTangan({ tx: 0.5, ty: 0.48 }, true).jalan, true);
});
