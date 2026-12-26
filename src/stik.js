// Gamepad, keyboard, remote TV, dan HP sebagai stik: semuanya disatukan jadi satu bentuk masukan.
// Nomor tombol mengikuti gamepad standar: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Select, 9 Start, 12-15 arah.
const KUNCI = { ' ': 0, Shift: 1, Enter: 6, x: 7, Delete: 7, e: 3, q: 4, r: 5, f: 12, c: 13, z: 14, t: 15, Escape: 9, GoBack: 9, BrowserBack: 9 };
const SUMBU = { w: ['ly', -1], s: ['ly', 1], a: ['lx', -1], d: ['lx', 1], ArrowUp: ['ly', -1], ArrowDown: ['ly', 1], ArrowLeft: ['rx', -0.7], ArrowRight: ['rx', 0.7] };

/** Buang goyangan kecil di tengah, lalu haluskan awalnya. */
export const halus = (v) => { const a = Math.abs(v); return a < 0.16 ? 0 : Math.sign(v) * ((Math.min(a, 1) - 0.16) / 0.84) ** 1.5; };

/** Tombol terdekat ke arah (dx, dy) dari kotak a. kotak: { left, top, right, bottom } */
export function tetangga(a, daftar, dx, dy) {
  const cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
  let hasil = -1, min = Infinity;
  daftar.forEach((b, i) => {
    const maju = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
    if (maju < -6) return;
    // Yang sejajar didahulukan daripada yang serong
    const serong = dx ? Math.max(0, b.top - cy, cy - b.bottom) : Math.max(0, b.left - cx, cx - b.right), n = Math.max(0, maju) + serong * 2.5 + (dx ? Math.abs((b.top + b.bottom) / 2 - cy) : Math.abs((b.left + b.right) / 2 - cx)) * 0.1;
    if (n < min) { min = n; hasil = i; }
  });
  return hasil;
}

export class Pengendali {
  constructor(sasaran = globalThis) {
    this.kunci = new Set(); this.lalu = new Set(); this.ketuk = new Set(); this.sumber = null; this.awal = new Map(); this.hp = null; this.hitung = null; this.geser = [0, 0];
    sasaran.addEventListener?.('keydown', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (e.metaKey || e.ctrlKey || !(k in KUNCI || k in SUMBU)) return;
      e.preventDefault();
      if (!e.repeat && k in KUNCI) this.ketuk.add(KUNCI[k]);
      this.kunci.add(k);
    });
    sasaran.addEventListener?.('keyup', (e) => this.kunci.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
    sasaran.addEventListener?.('blur', () => this.kunci.clear());
  }

  /** Dari HP: s sumbu kiri, g jumlah geseran pandangan, b tombol ditekan, c hitungan ketukan per tombol. */
  terima(m, kini) {
    if (this.hitung) { m.c.forEach((n, i) => { if (n > (this.hitung[i] || 0)) { this.ketuk.add(i); this.ketukHp = true; } }); if (this.hp?.id === m.id) { this.geser[0] += m.g[0] - this.hp.g[0]; this.geser[1] += m.g[1] - this.hp.g[1]; } }
    this.hitung = m.c;
    this.hp = { ...m, t: kini };
  }

  baca(kini, pads = []) {
    const h = { lx: 0, ly: 0, rx: 0, ry: 0, dx: 0, dy: 0, b: new Set(), baru: new Set(), arah: [0, 0], aktif: null };
    for (const p of pads) {
      if (!p?.connected) continue;
      // Remote TV sering mengaku gamepad dengan sumbu macet. Sumbu baru dipercaya setelah pernah dekat nol.
      const A = this.awal.get(p.index) || [];
      this.awal.set(p.index, A);
      const s = [0, 1, 2, 3].map((i) => { const v = p.axes[i] || 0; if (Math.abs(v) < 0.3) A[i] = true; return A[i] ? halus(v) : 0; });
      h.lx += s[0]; h.ly += s[1]; h.rx += s[2]; h.ry += s[3];
      p.buttons.forEach((t, i) => { if (t.pressed || t.value > 0.4) { if (A['b' + i]) h.b.add(i); } else A['b' + i] = true; });
      if (s.some(Boolean) || h.b.size) h.aktif = 'gamepad';
    }
    for (const k of this.kunci) { h.aktif ??= 'kunci'; if (k in KUNCI) h.b.add(KUNCI[k]); else h[SUMBU[k][0]] += SUMBU[k][1]; }
    if (this.hp && kini - this.hp.t < 700) {
      h.lx += halus(this.hp.s[0]); h.ly += halus(this.hp.s[1]);
      for (const i of this.hp.b) h.b.add(i);
      if (this.hp.b.length || h.lx || h.ly || this.geser[0] || this.geser[1]) h.aktif = 'hp';
    } else if (this.hp) { this.hp = null; this.hitung = null; }
    [h.dx, h.dy] = this.geser; this.geser = [0, 0];
    for (const i of h.b) if (!this.lalu.has(i)) h.baru.add(i);
    for (const i of this.ketuk) { h.baru.add(i); h.aktif ??= this.ketukHp ? 'hp' : 'kunci'; } // ketukan kilat di antara dua gambar
    this.ketuk.clear(); this.ketukHp = false;
    this.lalu = new Set(h.b);
    const x = this.kunci.has('ArrowLeft') ? -1 : this.kunci.has('ArrowRight') ? 1 : h.b.has(14) ? -1 : h.b.has(15) ? 1 : Math.abs(h.lx) > 0.4 ? Math.sign(h.lx) : 0;
    const y = h.b.has(12) ? -1 : h.b.has(13) ? 1 : Math.abs(h.ly) > 0.4 ? Math.sign(h.ly) : 0;
    h.arah = Math.abs(h.lx) > Math.abs(h.ly) || !y ? [x, 0] : [0, y];
    for (const k of ['lx', 'ly', 'rx', 'ry']) h[k] = Math.max(-1, Math.min(1, h[k]));
    return h;
  }
}
