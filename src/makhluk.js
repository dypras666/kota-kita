// Semua yang bergerak: warga, hewan, mobil. Semuanya tersusun dari kotak dan digambar dalam satu panggilan.
import * as THREE from 'three';
import { DASAR as G, DEF, ID, S, idx, H } from './blok.js';
import { TATA, tengahJalan } from './pembuat.js';

const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), W = new Map();
const warna = (h) => { let c = W.get(h); if (!c) { c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); W.set(h, c); } return c; };

export class Tumpukan {
  constructor(scene, maks, umum) {
    const g = new THREE.BoxGeometry(1, 1, 1), naung = [];
    for (let i = 0; i < 24; i++) naung.push([0.74, 0.74, 1, 0.55, 0.88, 0.88][i >> 2]);
    g.setAttribute('naung', new THREE.BufferAttribute(new Float32Array(naung), 1));
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    this.warna = new THREE.InstancedBufferAttribute(new Float32Array(maks * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('warna', this.warna);
    this.m = new THREE.InstancedMesh(g, new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: umum,
      vertexShader: `precision highp float; in vec3 position; in float naung; in vec4 warna; in mat4 instanceMatrix; uniform mat4 projectionMatrix, modelViewMatrix; uniform vec3 langit; uniform float kabut; out vec3 v; out float k;
        void main() { vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; v = warna.rgb * (warna.a > 1.5 ? vec3(1.0) : max(langit * warna.a, vec3(0.3, 0.27, 0.25)) * naung); k = clamp((length(p.xyz) / kabut - 0.55) / 0.45, 0.0, 1.0); }`,
      fragmentShader: 'precision mediump float; in vec3 v; in float k; uniform vec3 warnaKabut; out vec4 o; void main() { o = vec4(mix(v, warnaKabut, k), 1.0); }',
    }), maks);
    this.m.frustumCulled = false;
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.maks = maks;
    this.n = 0;
    scene.add(this.m);
  }
  mulai() { this.n = 0; }
  /** Kotak ukuran s berpusat di c, relatif terhadap matriks induk. terang 2 = menyala sendiri. */
  kotak(induk, cx, cy, cz, sx, sy, sz, w, terang = 1) {
    if (this.n >= this.maks) return;
    M.makeScale(sx, sy, sz).setPosition(cx, cy, cz).premultiply(induk).toArray(this.m.instanceMatrix.array, this.n * 16);
    const c = warna(w), a = this.warna.array, i = this.n++ * 4;
    a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = terang;
  }
  selesai() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; this.warna.needsUpdate = true; }
}

export const RUPA = [
  { nama: 'Budi', kulit: '#B57A52', baju: '#C8452D', celana: '#2F3E55', rambut: '#1E1712' },
  { nama: 'Siti', kulit: '#D09A70', baju: '#279C96', celana: '#5B4A80', rambut: '#EE94AC', topi: 'kerudung' },
  { nama: 'Pak Haji', kulit: '#A86E48', baju: '#F1EDE4', celana: '#6E7D62', rambut: '#1E1712', topi: 'peci' },
  { nama: 'Mandor', kulit: '#C18A60', baju: '#F28A1E', celana: '#3C4A5C', rambut: '#2A1C14', topi: 'proyek' },
  { nama: 'Mbok Tani', kulit: '#9C643E', baju: '#4E7A3A', celana: '#6B4A30', rambut: '#D9B871', topi: 'caping' },
  { nama: 'Rara', kulit: '#E2B48C', baju: '#F2BE3A', celana: '#C23B6E', rambut: '#3A2418', topi: 'panjang' },
  { nama: 'Anak STM', kulit: '#BD8459', baju: '#F1EDE4', celana: '#7C848C', rambut: '#15110F' },
  { nama: 'Robot', kulit: '#9DB0B8', baju: '#5E7682', celana: '#42525B', rambut: '#F5A623', mata: '#7CF5FF', topi: 'antena' },
];

/** o: { x, y, z, yaw, langkah, ayun, kiri, kanan } — kiri/kanan = sudut lengan, null = ikut langkah */
export function gambarOrang(T, r, o, terang = 1, induk = null) {
  const P = M2.makeRotationY(o.yaw).setPosition(o.x, o.y, o.z);
  if (o.skala) P.scale(new THREE.Vector3(o.skala, o.skala, o.skala));
  if (induk) P.premultiply(induk);
  const a = Math.sin(o.langkah || 0) * (o.ayun ?? 1) * 0.75, duduk = o.duduk;
  const sendi = (x, y, z, rot, f) => { M3.makeRotationX(rot).setPosition(x, y, z).premultiply(P); f(M3); };
  for (const s of [-1, 1]) sendi(s * 0.13, 0.72, 0, duduk ? 1.4 : a * s, (m) => { T.kotak(m, 0, -0.28, 0, 0.24, 0.56, 0.25, r.celana, terang); T.kotak(m, 0, -0.64, 0.01, 0.25, 0.16, 0.28, '#2A2523', terang); });
  T.kotak(P, 0, 1.05, 0, 0.52, 0.66, 0.27, r.baju, terang);
  for (const [s, v] of [[-1, o.kiri], [1, o.kanan]]) sendi(s * 0.37, 1.34, 0, duduk ? 1.2 : v ?? -a * s, (m) => { T.kotak(m, 0, -0.12, 0, 0.21, 0.3, 0.24, r.baju, terang); T.kotak(m, 0, -0.42, 0, 0.2, 0.32, 0.23, r.kulit, terang); });
  sendi(0, 1.4, 0, o.angguk || 0, (m) => {
    T.kotak(m, 0, 0.24, 0, 0.48, 0.48, 0.48, r.kulit, terang);
    const t = r.topi;
    if (t === 'kerudung') { T.kotak(m, 0, 0.27, 0.05, 0.54, 0.54, 0.46, r.rambut, terang); T.kotak(m, 0, -0.04, 0, 0.56, 0.12, 0.42, r.rambut, terang); }
    else {
      if (t !== 'antena') { T.kotak(m, 0, 0.45, 0.01, 0.51, 0.1, 0.51, t === 'caping' || t === 'proyek' ? '#2A1C14' : r.rambut, terang); T.kotak(m, 0, 0.3, 0.2, 0.51, 0.3, 0.12, t === 'caping' || t === 'proyek' ? '#2A1C14' : r.rambut, terang); }
      if (t === 'peci') T.kotak(m, 0, 0.55, 0, 0.46, 0.16, 0.5, '#17191C', terang);
      if (t === 'proyek') { T.kotak(m, 0, 0.54, 0, 0.56, 0.16, 0.56, '#F5C52B', terang); T.kotak(m, 0, 0.48, -0.32, 0.4, 0.04, 0.14, '#F5C52B', terang); }
      if (t === 'caping') { T.kotak(m, 0, 0.53, 0, 0.95, 0.07, 0.95, '#D9B871', terang); T.kotak(m, 0, 0.6, 0, 0.6, 0.08, 0.6, '#CBA85E', terang); T.kotak(m, 0, 0.67, 0, 0.26, 0.08, 0.26, '#B9954B', terang); }
      if (t === 'panjang') { T.kotak(m, 0, 0.06, 0.24, 0.46, 0.5, 0.1, r.rambut, terang); T.kotak(m, 0.2, 0.52, -0.05, 0.14, 0.1, 0.1, '#C23B6E', terang); }
      if (t === 'antena') { T.kotak(m, 0, 0.58, 0, 0.05, 0.2, 0.05, '#42525B', terang); T.kotak(m, 0, 0.7, 0, 0.12, 0.1, 0.12, r.rambut, 2); }
    }
    for (const s of [-1, 1]) { T.kotak(m, s * 0.11, 0.26, -0.243, 0.11, 0.09, 0.01, '#FBF8F0', terang); T.kotak(m, s * 0.09, 0.26, -0.249, 0.055, 0.09, 0.01, r.mata || '#1E1712', r.mata ? 2 : terang); }
    T.kotak(m, 0, 0.1, -0.243, 0.16, 0.035, 0.01, '#6E3326', terang);
  });
}

/** [badan], [kaki: x, z, tinggi, tebal, warna] — kepala menghadap -z */
const HEWAN = {
  sapi: { nama: 'Sapi', laju: 0.8, r: 0.45, t: 1.4, kaki: [0.26, 0.5, 0.6, 0.2, '#EDE6DA'], k: [[0, 0.95, 0.05, 0.75, 0.7, 1.35, '#EDE6DA'], [0.2, 1.05, 0.2, 0.42, 0.55, 0.5, '#3B2A20'], [-0.22, 1.1, -0.3, 0.36, 0.45, 0.35, '#3B2A20'], [0, 1.25, -0.85, 0.48, 0.5, 0.45, '#3B2A20'], [0, 1.12, -1.09, 0.34, 0.24, 0.06, '#E8B7A2'], [-0.3, 1.52, -0.85, 0.1, 0.16, 0.1, '#D8CBB0'], [0.3, 1.52, -0.85, 0.1, 0.16, 0.1, '#D8CBB0'], [-0.16, 1.34, -1.08, 0.09, 0.09, 0.02, '#111111'], [0.16, 1.34, -1.08, 0.09, 0.09, 0.02, '#111111']] },
  kambing: { nama: 'Kambing', laju: 1.1, r: 0.35, t: 1.1, kaki: [0.17, 0.3, 0.45, 0.13, '#B89E80'], k: [[0, 0.7, 0, 0.5, 0.5, 0.85, '#F1EDE4'], [0, 0.98, -0.55, 0.3, 0.36, 0.36, '#C9B092'], [0, 0.76, -0.68, 0.1, 0.18, 0.06, '#F1EDE4'], [-0.09, 1.22, -0.48, 0.07, 0.18, 0.07, '#5E5145'], [0.09, 1.22, -0.48, 0.07, 0.18, 0.07, '#5E5145'], [-0.16, 1.02, -0.6, 0.02, 0.07, 0.07, '#111111'], [0.16, 1.02, -0.6, 0.02, 0.07, 0.07, '#111111']] },
  ayam: { nama: 'Ayam', laju: 1.3, r: 0.2, t: 0.7, kaki: [0.07, 0.02, 0.2, 0.05, '#E8A02E'], k: [[0, 0.34, 0.02, 0.28, 0.28, 0.4, '#F6F2E8'], [0, 0.58, -0.2, 0.17, 0.28, 0.16, '#F6F2E8'], [0, 0.76, -0.2, 0.06, 0.09, 0.14, '#C23B2E'], [0, 0.58, -0.31, 0.09, 0.06, 0.09, '#E8A02E'], [0, 0.46, 0.26, 0.1, 0.24, 0.1, '#D8CFBC'], [-0.09, 0.63, -0.23, 0.01, 0.05, 0.05, '#111111'], [0.09, 0.63, -0.23, 0.01, 0.05, 0.05, '#111111']] },
  soang: { nama: 'Soang', laju: 1.6, r: 0.28, t: 1.1, kaki: [0.09, 0.04, 0.26, 0.07, '#F28A1E'], k: [[0, 0.45, 0.05, 0.42, 0.36, 0.65, '#FAF8F2'], [0, 0.85, -0.28, 0.13, 0.6, 0.13, '#FAF8F2'], [0, 1.18, -0.33, 0.2, 0.18, 0.24, '#FAF8F2'], [0, 1.15, -0.52, 0.12, 0.07, 0.18, '#F28A1E'], [0, 0.56, 0.42, 0.2, 0.14, 0.14, '#E4E0D4'], [-0.105, 1.22, -0.38, 0.01, 0.05, 0.05, '#111111'], [0.105, 1.22, -0.38, 0.01, 0.05, 0.05, '#111111']] },
  kucing: { nama: 'Kucing', laju: 1.8, r: 0.2, t: 0.6, kaki: [0.09, 0.17, 0.2, 0.07, '#DB8A3C'], k: [[0, 0.31, 0, 0.24, 0.22, 0.48, '#DB8A3C'], [0, 0.31, 0.02, 0.245, 0.225, 0.08, '#B4672A'], [0, 0.46, -0.3, 0.25, 0.22, 0.2, '#DB8A3C'], [-0.08, 0.6, -0.3, 0.07, 0.09, 0.05, '#B4672A'], [0.08, 0.6, -0.3, 0.07, 0.09, 0.05, '#B4672A'], [0, 0.5, 0.28, 0.06, 0.34, 0.06, '#B4672A'], [-0.07, 0.48, -0.405, 0.04, 0.05, 0.01, '#234A2A'], [0.07, 0.48, -0.405, 0.04, 0.05, 0.01, '#234A2A']] },
};
const MOBIL = {
  sedan: { nama: 'Sedan', p: 3.6, k: [[0, 0.62, 0, 1.6, 0.5, 3.6, '*'], [0, 1.08, 0.15, 1.4, 0.5, 1.9, '*'], [0, 1.08, 0.15, 1.44, 0.34, 1.6, '#25333B'], [0, 1.08, 0.15, 1.2, 0.34, 1.94, '#25333B']] },
  angkot: { nama: 'Angkot', p: 3.7, k: [[0, 0.75, 0, 1.6, 0.75, 3.7, '*'], [0, 1.45, 0.15, 1.56, 0.75, 3.3, '*'], [0, 1.5, 0.15, 1.6, 0.42, 2.9, '#25333B'], [0, 1.5, 0.15, 1.36, 0.42, 3.34, '#25333B'], [0, 0.95, 0, 1.62, 0.12, 3.72, '#F1EDE4']] },
  pikap: { nama: 'Pikap', p: 4.2, k: [[0, 0.62, 0, 1.65, 0.42, 4.2, '*'], [0, 1.2, -0.95, 1.6, 0.8, 1.4, '*'], [0, 1.3, -0.95, 1.64, 0.4, 1.1, '#25333B'], [0, 1.3, -0.95, 1.36, 0.4, 1.44, '#25333B'], [-0.77, 1, 0.95, 0.1, 0.36, 2.2, '*'], [0.77, 1, 0.95, 0.1, 0.36, 2.2, '*'], [0, 1, 2.03, 1.6, 0.36, 0.1, '*'], [-0.2, 1.05, 0.8, 0.8, 0.5, 0.8, '#DDB44E'], [0.25, 1, 1.5, 0.7, 0.4, 0.7, '#C79A5E']] },
  bus: { nama: 'Bus', p: 6.4, k: [[0, 1.35, 0, 1.9, 1.9, 6.4, '*'], [0, 1.75, 0.1, 1.94, 0.6, 5.6, '#25333B'], [0, 1.7, 0, 1.7, 0.8, 6.44, '#25333B'], [0, 0.85, 0, 1.94, 0.18, 6.42, '#F1EDE4']] },
};
export const KATALOG_MAKHLUK = [...Object.entries(MOBIL).map(([k, d]) => ({ jenis: 'mobil', rupa: k, label: d.nama })), ...RUPA.map((r, i) => ({ jenis: 'orang', rupa: i, label: r.nama })), ...Object.entries(HEWAN).map(([k, d]) => ({ jenis: 'hewan', rupa: k, label: d.nama }))];
const CATMOBIL = ['#C23B2E', '#3587C9', '#F1EDE4', '#F2BE3A', '#279C96', '#4E5558', '#EE94AC'];

export function gambarMakhluk(T, m, terang, malam = 0, induk = null) {
  if (m.jenis === 'orang') return gambarOrang(T, RUPA[m.rupa], m, terang, induk);
  const P = M2.makeRotationY(m.yaw).setPosition(m.x, m.y - (m.undak || 0) * 0, m.z);
  if (m.skala) P.scale(new THREE.Vector3(m.skala, m.skala, m.skala));
  if (induk) P.premultiply(induk);
  if (m.jenis === 'hewan') {
    const D = HEWAN[m.rupa], [x, z, t, l, w] = D.kaki, a = Math.sin(m.langkah || 0) * (m.ayun ?? 0) * 0.6;
    for (const sx of [-1, 1]) for (const sz of z > 0.1 ? [-1, 1] : [0]) { M3.makeRotationX(a * sx * (sz || 1)).setPosition(sx * x, t, sz * z).premultiply(P); T.kotak(M3, 0, -t / 2, 0, l, t, l, w, terang); }
    for (const k of D.k) T.kotak(P, ...k, terang);
    return;
  }
  const D = MOBIL[m.rupa], p = D.p / 2, l = D.k[0][3] / 2;
  for (const k of D.k) T.kotak(P, k[0], k[1], k[2], k[3], k[4], k[5], k[6] === '*' ? m.cat : k[6], terang);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) { M3.makeRotationX(-(m.langkah || 0)).setPosition(sx * (l - 0.08), 0.36, sz * (p - 0.75)).premultiply(P); T.kotak(M3, 0, 0, 0, 0.24, 0.62, 0.62, '#1D1F22', terang); T.kotak(M3, sx * 0.1, 0, 0, 0.08, 0.3, 0.3, '#AEB6BA', terang); }
    T.kotak(P, sx * (l - 0.25), 0.7, -p - 0.01, 0.3, 0.18, 0.06, '#FFF3C4', malam > 0.4 ? 2 : terang);
    T.kotak(P, sx * (l - 0.25), 0.7, p + 0.01, 0.3, 0.16, 0.06, '#E2432F', malam > 0.4 ? 2 : terang);
  }
}

const sudutKe = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Penghuni {
  constructor(dunia) { this.D = dunia; this.isi = []; this.simpang = new Map(); }

  tambah(jenis, rupa, x, y, z, yaw = Math.random() * 6.28, lain = {}) {
    const m = { jenis, rupa, x, y, z, yaw, vx: 0, vy: 0, vz: 0, langkah: 0, ayun: 0, tanah: true, ...lain };
    if (jenis === 'mobil') { m.cat ??= CATMOBIL[(Math.random() * CATMOBIL.length) | 0]; m.r = 0.8; m.t = 1.6; } else if (jenis === 'orang') { m.r = 0.28; m.t = 1.75; m.laju = 1.1 + Math.random() * 0.7; } else { m.r = HEWAN[rupa].r; m.t = HEWAN[rupa].t; m.laju = HEWAN[rupa].laju; }
    if (this.isi.length >= 130) { const i = this.isi.findIndex((q) => q !== this.dinaiki && !q.jalur); if (i >= 0) this.isi.splice(i, 1); }
    this.isi.push(m);
    return m;
  }
  buang(m) { this.isi = this.isi.filter((q) => q !== m); }

  /** Penghuni awal kota atau alam. */
  huni(jenis) {
    this.isi = []; this.simpang.clear();
    const { ambil } = { ambil: (x, y, z) => this.D.ambil(x, y, z) }, coba = (n, syarat, buat) => { for (let k = 0, a = 0; k < n && a < n * 60; a++) { const x = 14 + ((Math.random() * (S - 28)) | 0), z = 14 + ((Math.random() * (S - 28)) | 0); let y = H - 2; while (y > 1 && !DEF[ambil(x, y, z)]?.padat) y--; if (syarat(ambil(x, y, z), y) && !ambil(x, y + 2, z)) { buat(x + 0.5, y + 1, z + 0.5); k++; } } };
    if (jenis === 'kota') {
      coba(38, (id, y) => id === ID.trotoar && y === G, (x, y, z) => this.tambah('orang', (Math.random() * (RUPA.length - 1)) | 0, x, y, z));
      coba(10, (id, y) => id === ID.rumput && y === G, (x, y, z) => this.tambah('hewan', ['kucing', 'ayam', 'soang'][(Math.random() * 3) | 0], x, y, z));
      const m = Object.keys(MOBIL);
      for (let k = 0; k < 16; k++) this.tambah('mobil', m[[0, 0, 1, 1, 2, 3][k % 6]], 0, G + 1, 0, 0, { jalur: { i: (k * 2 + (k >> 2)) % (TATA.n - 1), j: (k * 5 + 1) % TATA.n, dx: 1, dz: 0, s: 8 + (k * 5) % 18 } });
    } else {
      coba(jenis === 'alam' ? 34 : 12, (id) => id === ID.rumput, (x, y, z) => this.tambah('hewan', ['sapi', 'kambing', 'ayam', 'soang', 'sapi'][(Math.random() * 5) | 0], x, y, z));
      coba(5, (id) => id === ID.rumput, (x, y, z) => this.tambah('orang', [4, 3, 0, 1, 5][(Math.random() * 5) | 0], x, y, z));
    }
  }

  simpan() { return this.isi.map((m) => ({ j: m.jenis, r: m.rupa, p: [m.x, m.y, m.z, m.yaw].map((v) => Math.round(v * 100) / 100), c: m.cat, l: m.jalur && { i: m.jalur.i, j: m.jalur.j, dx: m.jalur.dx, dz: m.jalur.dz, s: Math.min(m.jalur.s, 29) } })); }
  muat(d) { this.isi = []; this.simpang.clear(); for (const m of d) this.tambah(m.j, m.r, ...m.p, { cat: m.c, jalur: m.l }); }

  perbarui(dt, pemain) {
    for (const m of this.isi) {
      if (m === this.dinaiki) continue;
      if (m.jalur) { this.#lalin(m, dt, pemain); continue; }
      if (Math.abs(m.x - pemain.x) + Math.abs(m.z - pemain.z) > 150) continue;
      if (m.jenis === 'mobil') { m.vx = m.vz = 0; m.vy = Math.max(-20, m.vy - 24 * dt); m.naik = false; this.D.gerak(m, dt); continue; }
      this.#jalan(m, dt, pemain);
    }
  }

  #jalan(m, dt, pemain) {
    m.pikir = (m.pikir ?? Math.random() * 3) - dt;
    if (m.pikir < 0) { m.diam = Math.random() < 0.3; m.tuju = m.yaw + (Math.random() - 0.5) * (m.diam ? 1 : 2); m.pikir = 1.5 + Math.random() * 4; }
    const dekat = Math.hypot(pemain.x - m.x, pemain.z - m.z) < 2.2 && m.jenis === 'orang';
    let v = m.diam || dekat ? 0 : m.laju;
    if (dekat) m.tuju = Math.atan2(m.x - pemain.x, m.z - pemain.z);
    m.yaw += sudutKe(m.yaw, m.tuju ?? m.yaw) * Math.min(1, dt * 5);
    const ax = -Math.sin(m.yaw), az = -Math.cos(m.yaw);
    if (v) {
      // Lihat ke depan: jangan masuk air, jatuh, atau turun ke aspal
      const x = Math.floor(m.x + ax * 0.8), z = Math.floor(m.z + az * 0.8), y = Math.floor(m.y + 0.01);
      let pijak = 0, turun = 0;
      for (; turun < 3 && !pijak; turun++) { const id = this.D.ambil(x, y - 1 - turun, z); if (id) pijak = id; }
      const depan = DEF[this.D.ambil(x, y, z)], jalanRaya = pijak >= ID.aspal && pijak < ID.zebra && m.jenis === 'orang' && !(this.D.ambil(Math.floor(m.x), y - 1, Math.floor(m.z)) === ID.aspal);
      if (!pijak || pijak === ID.air || jalanRaya || x < 2 || z < 2 || x > S - 3 || z > S - 3 || (depan?.padat && (depan.tinggi || DEF[this.D.ambil(x, y + 1, z)]?.padat)) || depan?.pintu) { v = 0; m.tuju = m.yaw + (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random()); m.yaw += sudutKe(m.yaw, m.tuju) * Math.min(1, dt * 8); m.pikir = 1 + Math.random() * 2; }
    }
    m.vx = ax * v; m.vz = az * v; m.vy = Math.max(-20, m.vy - 24 * dt);
    this.D.gerak(m, dt);
    if (m.mentok) m.tuju = m.yaw + 1.6;
    m.ayun += ((v ? 1 : 0) - m.ayun) * Math.min(1, dt * 8);
    m.langkah += v * dt * (m.jenis === 'hewan' ? 7 : 4.6);
  }

  #titik(i, j, dx, dz, s) { return [tengahJalan(i) + dx * s + dz * 1.9, tengahJalan(j) + dz * s - dx * 1.9]; } // lajur kiri
  #lalin(m, dt, pemain) {
    const L = m.jalur, D = MOBIL[m.rupa], PJ = TATA.langkah, kunci = (L.i + L.dx) + ',' + (L.j + L.dz);
    let v = 6.5;
    const depan = [-Math.sin(m.yaw), -Math.cos(m.yaw)];
    const halang = (o, jauh) => { const x = o.x - m.x, z = o.z - m.z, a = x * depan[0] + z * depan[1], b = Math.abs(x * depan[1] - z * depan[0]); return a > 0 && a < jauh && b < 1.5 && Math.abs(o.y - m.y) < 2; };
    if (halang(pemain, D.p / 2 + 3.5)) v = 0;
    if (L.b == null) {
      for (const o of this.isi) if (o !== m && (o.jenis === 'mobil' || o.jenis === 'orang') && halang(o, D.p / 2 + (o.jenis === 'mobil' ? 4.6 : 1.8))) { v = 0; break; }
      const f = [Math.floor(m.x + depan[0] * (D.p / 2 + 0.8)), Math.floor(m.z + depan[1] * (D.p / 2 + 0.8))];
      if (DEF[this.D.ambil(f[0], G + 1, f[1])]?.padat) v = 0;
      if (L.s >= PJ - 8) { // satu mobil per perempatan
        if (this.simpang.get(kunci) && this.simpang.get(kunci) !== m) v = 0;
        else {
          this.simpang.set(kunci, m);
          const i = L.i + L.dx, j = L.j + L.dz, pilih = [[L.dx, L.dz], [L.dz, -L.dx], [-L.dz, L.dx]].filter(([a, b]) => i + a >= 0 && j + b >= 0 && i + a < TATA.n && j + b < TATA.n);
          const [a, b] = pilih[(Math.random() * pilih.length) | 0];
          L.ke = [i, j, a, b]; L.b = 0;
        }
      }
    }
    m.v = (m.v ?? 0) + (v - (m.v ?? 0)) * Math.min(1, dt * (v ? 1.6 : 6));
    let x, z;
    if (L.b != null) {
      const [i, j, a, b] = L.ke, p0 = this.#titik(L.i, L.j, L.dx, L.dz, PJ - 8), p2 = this.#titik(i, j, a, b, 8), lurus = a === L.dx;
      const p1 = lurus ? [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2] : L.dx ? [p2[0], p0[1]] : [p0[0], p2[1]];
      const pj = lurus ? 16 : Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      L.b = Math.min(1, L.b + m.v * dt / pj * 1.1);
      const t = L.b, u = 1 - t;
      x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]; z = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      const gx = u * (p1[0] - p0[0]) + t * (p2[0] - p1[0]), gz = u * (p1[1] - p0[1]) + t * (p2[1] - p1[1]);
      m.yaw = Math.atan2(-gx, -gz);
      if (t >= 1) { Object.assign(L, { i, j, dx: a, dz: b, s: 8, b: null }); this.simpang.delete(kunci); }
    } else { L.s += m.v * dt; [x, z] = this.#titik(L.i, L.j, L.dx, L.dz, L.s); m.yaw = Math.atan2(-L.dx, -L.dz); }
    m.x = x; m.z = z; m.y = G + 1;
    m.langkah += m.v * dt * 3;
  }
  lepasLalin(m) { for (const [k, q] of this.simpang) if (q === m) this.simpang.delete(k); m.jalur = undefined; }

  /** Makhluk pertama yang kena sinar. */
  sinar(o, d, maks, potong) {
    let hasil = null;
    for (const m of this.isi) {
      if (m === this.dinaiki || Math.abs(m.x - o.x) > maks + 4 || Math.abs(m.z - o.z) > maks + 4) continue;
      const r = m.jenis === 'mobil' ? 1.2 : m.r + 0.12, h = potong(o, d, m.x - r, m.y, m.z - r, m.x + r, m.y + m.t, m.z + r);
      if (h && h.t < maks && (!hasil || h.t < hasil.t)) hasil = { m, t: h.t };
    }
    return hasil;
  }
  gambar(T, kam, jarak, malam) {
    for (const m of this.isi) {
      if (m === this.dinaiki && this.dalam) continue;
      if (Math.hypot(m.x - kam.x, m.z - kam.z) > Math.min(jarak, 90)) continue;
      let terang = 1;
      const x = Math.floor(m.x), z = Math.floor(m.z);
      if (this.D.B) for (let y = Math.floor(m.y) + 2; y < H; y += 1) if (DEF[this.D.B[idx(x, y, z)]]?.bentuk === 'kubus') { terang = 0.62; break; }
      gambarMakhluk(T, m, terang, malam);
    }
  }
}
