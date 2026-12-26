// Dua tangan jadi kendali: letak penunjuk dan bentuk tangan. Murni hitungan, bisa dites di Node.
// Bentuk: 'buka', 'cubit', 'kepal', 'dua' (telunjuk + jari tengah), 'satu' (telunjuk saja).

export const jepit = (v, a, b) => Math.min(b, Math.max(a, v));

/** One Euro filter: halus saat tangan diam, gesit saat tangan cepat. */
class Euro {
  constructor(minimal = 1.3, beta = 6) { this.m = minimal; this.b = beta; this.x = null; this.d = 0; }
  isi(v, dt) {
    if (this.x == null) { this.x = v; return v; }
    const a = (f) => 1 / (1 + 1 / (2 * Math.PI * f * dt));
    this.d += ((v - this.x) / dt - this.d) * a(1);
    this.x += (v - this.x) * a(this.m + this.b * Math.abs(this.d));
    return this.x;
  }
}

/** Seberapa lurus tiap jari: 1 lurus, negatif = tertekuk ke telapak. Dari titik 3D, jadi tidak tertipu arah tangan. */
export function lurusJari(w) {
  return [5, 9, 13, 17].map((m) => {
    const a = [0, 1, 2].map((i) => w[m + 1][i] - w[m][i]), b = [0, 1, 2].map((i) => w[m + 3][i] - w[m + 1][i]);
    return (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
  });
}

export function bentukTangan(celah, j, tadi) {
  const lipat = (v) => v < 0.25, lurus = (v) => v > 0.6, lipatLain = [j[1], j[2], j[3]].filter(lipat).length;
  if (tadi === 'cubit' && celah < 0.46) return 'cubit'; // yang sudah mencubit tetap mencubit walau jari lain ikut menutup
  if (j[0] < (tadi === 'kepal' ? 0.35 : 0.1) && lipatLain >= 2) return 'kepal';
  if (celah < 0.29) return 'cubit';
  if (lurus(j[0]) && lurus(j[1]) && lipat(j[2]) && lipat(j[3])) return 'dua';
  if (lurus(j[0]) && lipatLain === 3) return 'satu';
  return 'buka';
}

class SatuTangan {
  constructor(sisi) { this.sisi = sisi; this.d = { cx: sisi > 0 ? 0.67 : 0.33, cy: 0.5, w: 0.48, h: 0.52 }; this.ulang(); }
  ulang() { this.f = [new Euro(), new Euro(), new Euro(), new Euro()]; this.bentuk = 'buka'; this.calon = null; this.akhir = null; this.t = null; this.riwayat = []; this.kunci = null; this.geser = { x: 0, y: 0 }; }

  /** Daerah jangkauan ikut bahu: tangan kanan di depan bahu kanan sudah mencapai seluruh layar. */
  aturBadan(tengahX, bahuY, S, aspek) {
    if (this.bentuk === 'cubit') return;
    const w = jepit(1.75 * S / aspek, 0.14, 0.6), h = jepit(1.3 * S, 0.14, 0.62);
    const tuju = { cx: jepit(tengahX + this.sisi * 0.72 * S / aspek, w / 2 + 0.02, 0.98 - w / 2), cy: jepit(bahuY - 0.05 * S, h / 2 + 0.02, 0.97 - h / 2), w, h };
    for (const i in tuju) this.d[i] += (tuju[i] - this.d[i]) * (this.pernah ? 0.15 : 1);
    this.pernah = true;
  }

  isi(p, w, aspek, t) {
    const dt = this.t == null ? 1 / 30 : jepit(t - this.t, 1 / 120, 0.2);
    this.t = t;
    const jarak = (a, b) => Math.hypot((a.x - b.x) * aspek, a.y - b.y);
    const telapak = Math.max(jarak(p[0], p[9]), jarak(p[5], p[17]) * 1.25, 1e-3), celah = jarak(p[4], p[8]) / telapak;
    // Bentuk baru harus bertahan dua gambar, kecuali cubit yang memang cepat
    const b = bentukTangan(celah, lurusJari(w), this.bentuk), tadi = this.bentuk;
    if (b === tadi) this.calon = null;
    else if (b === 'cubit' || this.calon === b) { this.bentuk = b; this.calon = null; } else this.calon = b;

    const D = this.d, mx = (p[4].x + p[8].x) / 2, my = (p[4].y + p[8].y) / 2;
    const px = (p[0].x + p[5].x + p[17].x) / 3, py = (p[0].y + p[5].y + p[17].y) / 3;
    const kx = (x) => jepit(0.5 + (1 - x - D.cx) / D.w, -0.2, 1.2), ky = (y) => jepit(0.5 + (y - D.cy) / D.h, -0.2, 1.2);
    const ax = this.f[0].isi(kx(mx), dt), ay = this.f[1].isi(ky(my), dt), tx = this.f[2].isi(kx(px), dt), ty = this.f[3].isi(ky(py), dt);

    // Saat jari menutup titik tengahnya bergeser. Yang dipilih adalah tempat yang ditunjuk sebelum jari menutup.
    this.riwayat.push({ x: ax, y: ay, celah, t });
    while (this.riwayat[0].t < t - 0.45) this.riwayat.shift();
    const cubit = this.bentuk === 'cubit';
    if (cubit && tadi !== 'cubit') {
      const R = this.riwayat, G = this.geser, terbuka = Math.max(...R.map((r) => (t - r.t < 0.36 ? r.celah : 0))) * 0.7;
      let i = R.length - 1;
      while (i > 0 && R[i].celah < terbuka && t - R[i - 1].t < 0.36) i--;
      this.kunci = { x: R[i].x + G.x, y: R[i].y + G.y, ax, ay, t };
    }
    const K = this.kunci;
    if (cubit && K) {
      if (!K.bebas) { if (t - K.t < 0.12) { K.ax = ax; K.ay = ay; } K.bebas = Math.hypot(ax - K.ax, (ay - K.ay) * 0.6) > 0.035; this.geser = { x: K.x - ax, y: K.y - ay }; }
    } else { this.kunci = null; const s = Math.exp(-dt * 7); this.geser = { x: this.geser.x * s, y: this.geser.y * s }; }

    const b3 = (v) => Math.round(v * 1e3) / 1e3, b2 = (v) => Math.round(v * 100) / 100;
    this.akhir = {
      x: b3(jepit(ax + this.geser.x, 0, 1)), y: b3(jepit(ay + this.geser.y, 0, 1)), tx: b3(tx), ty: b3(ty), b: this.bentuk, r: b2(jepit(1 - (celah - 0.24) / 0.6, 0, 1)),
      p: p.map((q) => [b2(-(q.x - mx) * aspek / telapak), b2((q.y - my) / telapak)]),
    };
    this.pusat = { x: px, y: py };
    this.telapak = telapak;
    return this.akhir;
  }
}

/** Menentukan mana tangan kanan dan kiri, lalu membaca keduanya. */
export class DuaTangan {
  constructor() { this.kanan = new SatuTangan(1); this.kiri = new SatuTangan(-1); this.suara = 0; this.tengah = 0.5; }

  aturBadan(titik, aspek) {
    const a = titik?.[11], b = titik?.[12];
    if (!a || !b || (a.visibility ?? 1) < 0.5 || (b.visibility ?? 1) < 0.5) return;
    const S = Math.max(Math.hypot((a.x - b.x) * aspek, a.y - b.y), 0.04);
    this.tengah = 1 - (a.x + b.x) / 2;
    this.kanan.aturBadan(this.tengah, (a.y + b.y) / 2, S, aspek);
    this.kiri.aturBadan(this.tengah, (a.y + b.y) / 2, S, aspek);
  }

  /** D: [{ p: 21 titik gambar, w: 21 titik 3D, sisi: label MediaPipe }] */
  isi(D, aspek, t) {
    const pusat = (d) => ({ x: (d.p[0].x + d.p[5].x + d.p[17].x) / 3, y: (d.p[0].y + d.p[5].y + d.p[17].y) / 3 });
    const jauh = (a, b) => Math.hypot((a.x - b.x) * aspek, a.y - b.y);
    let kn = null, kr = null;
    if (D.length > 1 && jauh(pusat(D[0]), pusat(D[1])) < Math.hypot((D[0].p[0].x - D[0].p[9].x) * aspek, D[0].p[0].y - D[0].p[9].y) * 0.5) D = [D[0]]; // tangan yang sama terbaca dua kali
    if (D.length > 1) {
      [kr, kn] = pusat(D[0]).x > pusat(D[1]).x ? D : [D[1], D[0]];
      // Label "Left"/"Right" MediaPipe tergantung cermin atau tidaknya kamera, jadi artinya dipelajari sendiri
      if (kn.sisi !== kr.sisi) this.suara = jepit(this.suara + (kn.sisi === 'Right' ? 1 : -1), -20, 20);
    } else if (D.length) {
      const d = D[0], c = pusat(d), dekat = (T) => (T.t != null && t - T.t < 0.6 && T.pusat ? jauh(c, T.pusat) / T.telapak : 9), a = dekat(this.kanan), b = dekat(this.kiri);
      const kanan = Math.min(a, b) < 1.2 ? a <= b : Math.abs(this.suara) >= 5 ? (d.sisi === 'Right') === this.suara > 0 : 1 - c.x > this.tengah;
      if (kanan) kn = d; else kr = d;
    }
    const satu = (T, d) => { if (d) return T.isi(d.p, d.w, aspek, t); if (T.t != null && t - T.t > 0.3) T.ulang(); return T.akhir; };
    return { n: satu(this.kanan, kn), k: satu(this.kiri, kr) };
  }
}

/** Jalan paling gampang: tangan kiri diangkat setinggi muka = maju, digeser ke samping = belok (paling pinggir: berputar di tempat), diturunkan = berhenti. */
export const BELOK = 0.18;
export function angkatTangan(h, tadi) {
  // Batas berhenti lebih rendah daripada batas mulai, supaya tidak tersendat saat tangan agak goyang
  if (!h || h.ty > (tadi ? 0.54 : 0.42)) return { jalan: false, maju: 0, belok: 0 };
  const x = h.tx - 0.5, lebih = Math.min(1, Math.max(0, (Math.abs(x) - BELOK) / 0.3));
  return { jalan: true, maju: 1.1 * (1 - lebih), belok: Math.sign(x) * lebih };
}
