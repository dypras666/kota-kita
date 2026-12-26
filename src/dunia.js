// Dunia di halaman utama: gambar tiap potong, langit, benturan, dan sinar penunjuk.
import * as THREE from 'three';
import { S, H, DASAR, DEF, ID, idx, kotakBlok, NAMA_TEKSTUR } from './blok.js';
import { lukisSemua } from './tekstur.js';
import { jalaRancangan } from './jala.js';

const VERT = `precision highp float;
in vec4 position; in vec2 uv; in vec4 cah;
uniform mat4 projectionMatrix, modelViewMatrix;
uniform vec3 langit; uniform float kabut;
out vec2 vUv; flat out float vLapis; out vec3 vCah; out float vKabut;
void main() {
  vec4 p = modelViewMatrix * vec4(position.xyz / 16.0, 1.0);
  gl_Position = projectionMatrix * p;
  vUv = uv / 16.0; vLapis = position.w;
  float s = cah.x * cah.x * 0.75 + cah.x * 0.25, b = cah.y * cah.y * 0.8 + cah.y * 0.2;
  vCah = (max(langit * s, vec3(1.08, 0.86, 0.6) * b) + 0.045) * cah.z;
  float d = length(p.xyz) / kabut;
  vKabut = clamp((d - 0.55) / 0.45, 0.0, 1.0);
}`;
const FRAG = `precision mediump float; precision mediump sampler2DArray;
in vec2 vUv; flat in float vLapis; in vec3 vCah; in float vKabut;
uniform sampler2DArray peta; uniform vec3 warnaKabut; uniform float alfa, nyala;
out vec4 hasil;
void main() {
  vec4 t = texture(peta, vec3(vUv, vLapis));
  #ifdef BOLONG
  if (t.a < 0.4) discard;
  #endif
  hasil = vec4(mix(t.rgb * vCah + nyala, warnaKabut, vKabut), alfa);
}`;

export class Dunia {
  constructor(scene, pada = {}) {
    this.pada = pada;
    this.B = null;
    this.batalan = [];
    this.jarak = 112;
    const { isi, lapis } = lukisSemua();
    const peta = new THREE.DataArrayTexture(isi, 16, 16, lapis);
    Object.assign(peta, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestMipmapLinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, needsUpdate: true });
    this.umum = { peta: { value: peta }, langit: { value: new THREE.Vector3(1, 1, 1) }, kabut: { value: this.jarak }, warnaKabut: { value: new THREE.Color('#A9D8EE') } };
    const bahan = (o = {}, u = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...this.umum, alfa: { value: 1 }, nyala: { value: 0 }, ...u }, ...o });
    this.bahan = { padat: bahan(), kaca: bahan({ side: THREE.DoubleSide, defines: { BOLONG: 1 } }), air: bahan({ transparent: true, depthWrite: false }, { alfa: { value: 0.8 } }) };
    this.bahanHantu = bahan({ transparent: true, defines: { BOLONG: 1 } }, { alfa: { value: 0.72 }, nyala: { value: 0.08 }, langit: { value: new THREE.Vector3(1, 1, 1) } });
    this.bahanIkon = bahan({ defines: { BOLONG: 1 }, side: THREE.DoubleSide }, { langit: { value: new THREE.Vector3(1, 1, 1) }, kabut: { value: 1e5 } });
    this.grup = new THREE.Group();
    this.grup.matrixAutoUpdate = false;
    scene.add(this.grup);
    this.potong = new Map();
    this.#laut();

    this.w = new Worker('/dist/pekerja-dunia.js', { type: 'module' });
    this.w.onmessage = ({ data: d }) => {
      if (d.t === 'dunia') { this.versi = d.versi; this.B = d.B; this.batalan = []; this.#kosongkan(); this.pada.dunia?.(); }
      else if (d.versi !== this.versi) return;
      else if (d.t === 'potong') this.#pasang(d);
      else if (d.t === 'beres') this.pada.beres?.();
    };
    this.w.onerror = (e) => this.pada.galat?.(e.message || 'pekerja dunia berhenti');
  }

  buat(jenis) { this.w.postMessage({ t: 'buat', jenis }); }
  muat(B) { this.w.postMessage({ t: 'muat', B }, [B.buffer]); }
  #kosongkan() { this.pusatLalu = null; for (const p of this.potong.values()) for (const m of p) { this.grup.remove(m); m.geometry.dispose(); } this.potong.clear(); }

  geometri(e, sx, sy, sz) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(e.pos, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(e.uv, 2));
    g.setAttribute('cah', new THREE.BufferAttribute(e.cah, 4, true));
    g.setIndex(new THREE.BufferAttribute(e.ind, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(sx / 2, sy / 2, sz / 2), Math.hypot(sx, sy, sz) / 2);
    return g;
  }
  #pasang(d) {
    for (const m of this.potong.get(d.k) || []) { this.grup.remove(m); m.geometry.dispose(); }
    const daftar = [], cx = d.k & 15, cz = d.k >> 4;
    for (const j of ['padat', 'kaca', 'air']) if (d[j]) {
      const m = new THREE.Mesh(this.geometri(d[j], 16, d.atas, 16), this.bahan[j]);
      m.position.set(cx * 16, 0, cz * 16);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      m.renderOrder = j === 'air' ? 2 : 0;
      m.userData = { x: cx * 16 + 8, z: cz * 16 + 8 };
      daftar.push(m);
      this.grup.add(m);
    }
    this.potong.set(d.k, daftar);
  }
  #laut() {
    // Laut di luar dunia, sampai cakrawala
    const pos = [], uv = [], cah = [], ind = [], y = DASAR * 16 - 2, J = 640, W = S, lapis = NAMA_TEKSTUR.indexOf('air');
    for (const [x0, z0, x1, z1] of [[-J, -J, W + J, 0], [-J, W, W + J, W + J], [-J, 0, 0, W], [W, 0, W + J, W]]) {
      const n = pos.length / 4;
      for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { pos.push(x * 16, y, z * 16, lapis); uv.push((x + J) * 16, (z + J) * 16); cah.push(225, 0, 215, 255); }
      ind.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
    const m = new THREE.Mesh(this.geometri({ pos: new Int16Array(pos), uv: new Uint16Array(uv), cah: new Uint8Array(cah), ind: new Uint16Array(ind) }, 1, 1, 1), this.bahan.padat);
    m.frustumCulled = false;
    this.laut = m;
    this.grup.add(m);
  }

  /** Jarak pandang dan cahaya. siang 0..1. */
  perbarui(kam, siang) {
    const k = this.pusatLalu, cx = kam.x >> 4, cz = kam.z >> 4;
    const j = this.jarak + 12, radius = Math.ceil(j / 16);
    if (!k || k[0] !== cx || k[1] !== cz || k[2] !== radius) {
      this.pusatLalu = [cx, cz, radius];
      const lepas = [];
      for (const [n, daftar] of this.potong) if (Math.hypot((n & 15) - cx, (n >> 4) - cz) > radius + 2.5) { for (const m of daftar) { this.grup.remove(m); m.geometry.dispose(); } this.potong.delete(n); lepas.push(n); }
      if (lepas.length) this.w.postMessage({ t: 'lepas', k: lepas });
      this.w.postMessage({ t: 'pusat', p: [cx, cz], r: radius });
    }
    for (const p of this.potong.values()) for (const m of p) m.visible = Math.abs(m.userData.x - kam.x) < j && Math.abs(m.userData.z - kam.z) < j;
    this.umum.kabut.value = this.jarak;
    const l = this.umum.langit.value, senja = Math.max(0, 1 - Math.abs(siang - 0.45) / 0.4);
    l.set(0.24 + 0.78 * siang + senja * 0.12, 0.3 + 0.72 * siang, 0.5 + 0.5 * siang - senja * 0.1);
    this.umum.warnaKabut.value.setRGB(0.05 + 0.6 * siang + senja * 0.3, 0.08 + 0.76 * siang, 0.18 + 0.75 * siang - senja * 0.12);
  }

  ambil(x, y, z) { return x < 0 || z < 0 || x >= S || z >= S || y >= H ? 0 : y < 0 ? ID.batu : this.B[idx(x, y, z)]; }
  kotakDi(x, y, z, id) { return kotakBlok(id, (dx, dz) => this.ambil(x + dx, y, z + dz)); }

  /** daftar: [[x, y, z, id], ...]. Satu panggilan = satu langkah yang bisa dibatalkan. */
  ubah(daftar, catat = true) {
    const i = [], n = [], lama = [];
    for (const [x, y, z, id] of daftar) {
      if (x < 0 || z < 0 || x >= S || z >= S || y < 1 || y >= H) continue;
      const k = idx(x, y, z), a = this.B[k];
      if (a === id) continue;
      i.push(k); n.push(id); lama.push(a);
      this.B[k] = id;
    }
    if (!i.length) return 0;
    if (catat) { this.batalan.push({ i, lama }); if (this.batalan.length > 60) this.batalan.shift(); }
    this.w.postMessage({ t: 'ubah', i, n });
    this.kotor = true;
    return i.length;
  }
  batal() {
    const b = this.batalan.pop();
    if (!b) return false;
    // Mundur, karena satu langkah bisa mengubah balok yang sama dua kali
    for (let a = b.i.length - 1; a >= 0; a--) this.B[b.i[a]] = b.lama[a];
    this.w.postMessage({ t: 'ubah', i: b.i, n: b.i.map((k) => this.B[k]) });
    this.kotor = true;
    return true;
  }

  /** Sinar dari o ke arah d. Hasil: { x, y, z, id, n: [nx, ny, nz], t } */
  sinar(o, d, maks, kenaAir = false) {
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
    const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z), tepi = (p, v, s) => (s > 0 ? (Math.floor(p) + 1 - p) / v : s < 0 ? (Math.floor(p) - p) / v : Infinity);
    let tx = tepi(o.x, d.x, sx), ty = tepi(o.y, d.y, sy), tz = tepi(o.z, d.z, sz);
    const dx = Math.abs(1 / d.x), dy = Math.abs(1 / d.y), dz = Math.abs(1 / d.z);
    for (let t = 0; t <= maks;) {
      const id = this.ambil(x, y, z);
      if (id && (kenaAir || id !== ID.air)) {
        let hasil = null;
        for (const k of this.kotakDi(x, y, z, id)) {
          const h = potongKotak(o, d, x + k[0] / 16, y + k[1] / 16, z + k[2] / 16, x + k[3] / 16, y + k[4] / 16, z + k[5] / 16);
          if (h && h.t <= maks && (!hasil || h.t < hasil.t)) hasil = h;
        }
        if (hasil) return { x, y, z, id, ...hasil };
      }
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += dx; } else if (ty < tz) { y += sy; t = ty; ty += dy; } else { z += sz; t = tz; tz += dz; }
    }
    return null;
  }

  /** Puncak tertinggi balok padat yang menyentuh badan (setengah lebar r, tinggi t). null = bebas. */
  tabrak(x, y, z, r, t, daftar) {
    let puncak = null;
    if (x - r < 0 || z - r < 0 || x + r > S || z + r > S) puncak = Infinity;
    for (let by = Math.floor(y - 0.5); by <= Math.floor(y + t); by++) for (let bz = Math.floor(z - r); bz <= Math.floor(z + r); bz++) for (let bx = Math.floor(x - r); bx <= Math.floor(x + r); bx++) {
      const id = this.ambil(bx, by, bz), D = DEF[id];
      if (!D || !D.padat) continue;
      for (const k of this.kotakDi(bx, by, bz, id)) {
        const atas = by + (D.tinggi || k[4] / 16);
        if (bx + k[3] / 16 > x - r && bx + k[0] / 16 < x + r && bz + k[5] / 16 > z - r && bz + k[2] / 16 < z + r && atas > y + 1e-4 && by + k[1] / 16 < y + t) { puncak = Math.max(puncak ?? -1, atas); daftar?.push([bx, by, bz, id]); }
      }
    }
    return puncak;
  }

  /** Gerakkan badan b {x, y, z, vx, vy, vz, tanah, r, t}. Naik satu balok otomatis. */
  gerak(b, dt) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.vz)) * dt / 0.4)), h = dt / n;
    b.mentok = null;
    for (let i = 0; i < n; i++) {
      for (const [s, v] of [['x', 'vx'], ['z', 'vz']]) {
        if (!b[v]) continue;
        const lama = b[s];
        b[s] += b[v] * h;
        const kena = [], p = this.tabrak(b.x, b.y, b.z, b.r, b.t, kena);
        if (p == null) continue;
        const naik = p - b.y;
        if (b.naik !== false && (b.tanah || b.terbang) && naik <= 1.02 && this.tabrak(b.x, p, b.z, b.r, b.t) == null && this.tabrak(b.x - (s === 'x' ? b[v] * h : 0), p, b.z - (s === 'z' ? b[v] * h : 0), b.r, b.t) == null) { b.y = p; b.undak = (b.undak || 0) - naik; continue; }
        b[s] = lama;
        b.mentok = kena;
      }
      const lama = b.y;
      b.y += b.vy * h;
      const p = this.tabrak(b.x, b.y, b.z, b.r, b.t);
      if (p != null) { if (b.vy <= 0) { b.tanah = true; b.y = p - lama < 0.6 && p <= lama + 1e-3 ? p : lama; } else b.y = lama; b.vy = 0; } else if (b.vy) b.tanah = false;
    }
  }

  /**
   * Menuang air di sisi balok s. Hasilnya daftar ubahan:
   * lubang yang tertutup terisi penuh, tanah terbuka jadi sungai selebar 3, sisi tembok jadi air terjun.
   */
  tuangAir(s) {
    const TANAH = [ID.rumput, ID.tanah, ID.pasir, ID.batu, ID.kerikil, ID.salju], lowong = (x, y, z) => { const n = this.ambil(x, y, z); return x >= 0 && z >= 0 && x < S && z < S && (!n || n === ID.air || DEF[n].bentuk === 'silang'); };
    const x = s.x + s.n[0], y = s.y + s.n[1], z = s.z + s.n[2];
    if (y < 1 || y >= H) return [];
    const cekung = (py) => { // lapisan tertutup di ketinggian py, null kalau bocor
      const isi = [[x, z]], lihat = new Set([x + ',' + z]);
      for (let a = 0; a < isi.length; a++) {
        const [cx, cz] = isi[a];
        if (isi.length > 700 || cx < 1 || cz < 1 || cx > S - 2 || cz > S - 2 || !this.ambil(cx, py - 1, cz)) return null;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (cx + dx) + ',' + (cz + dz); if (!lihat.has(k) && lowong(cx + dx, py, cz + dz)) { lihat.add(k); isi.push([cx + dx, cz + dz]); } }
      }
      return isi.map(([cx, cz]) => [cx, py, cz, ID.air]);
    };
    const d = [], galiSungai = (gy) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (TANAH.includes(this.ambil(x + a, gy, z + b)) && lowong(x + a, gy + 1, z + b)) { d.push([x + a, gy, z + b, ID.air]); if (this.ambil(x + a, gy + 1, z + b)) d.push([x + a, gy + 1, z + b, 0]); } };
    if (s.n[1] > 0) {
      const c = cekung(y);
      if (c) return c;
      galiSungai(s.y);
      return d.length ? d : [[x, y, z, ID.air]];
    }
    let by = y;
    for (; by >= 1 && lowong(x, by, z) && this.ambil(x, by, z) !== ID.air; by--) d.push([x, by, z, ID.air]);
    if (s.n[1] === 0) galiSungai(by);
    return d;
  }

  jalaLepas(r, bahan) {
    const j = jalaRancangan(r), g = new THREE.Group();
    for (const k of ['padat', 'kaca', 'air']) if (j[k]) g.add(new THREE.Mesh(this.geometri(j[k], r.w, r.h, r.d), bahan));
    return g;
  }
}

function potongKotak(o, d, x0, y0, z0, x1, y1, z1) {
  let a = -Infinity, b = Infinity, n = null;
  for (const [p, v, l, h, s] of [[o.x, d.x, x0, x1, 0], [o.y, d.y, y0, y1, 1], [o.z, d.z, z0, z1, 2]]) {
    if (Math.abs(v) < 1e-9) { if (p < l || p > h) return null; continue; }
    let t0 = (l - p) / v, t1 = (h - p) / v, m = -1;
    if (t0 > t1) { [t0, t1] = [t1, t0]; m = 1; }
    if (t0 > a) { a = t0; n = [0, 0, 0]; n[s] = m; }
    b = Math.min(b, t1);
  }
  return a > b || b < 0 || a < 0 ? null : { t: a, n };
}
export { potongKotak };

/** Langit: kubah bergradasi, matahari dan bulan kotak, awan balok. */
export class Langit {
  constructor(scene, umum) {
    this.u = { atas: { value: new THREE.Color() }, bawah: umum.warnaKabut };
    this.kubah = new THREE.Mesh(new THREE.SphereGeometry(400, 16, 10), new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'precision highp float; in vec3 position; uniform mat4 projectionMatrix, modelViewMatrix; out float h; void main() { h = position.y / 400.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'precision mediump float; in float h; uniform vec3 atas, bawah; out vec4 o; void main() { o = vec4(mix(bawah, atas, smoothstep(0.02, 0.6, h)), 1.0); }',
    }));
    this.kubah.renderOrder = -10;
    this.kubah.frustumCulled = false;
    scene.add(this.kubah);
    const cakram = (w, u) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(u, u), new THREE.MeshBasicMaterial({ color: w, depthWrite: false, fog: false })); m.renderOrder = -9; scene.add(m); return m; };
    this.surya = cakram('#FFF1B8', 42);
    this.bulan = cakram('#DDE6F5', 26);
  }
  perbarui(kam, waktu, siang) {
    this.kubah.position.copy(kam);
    this.u.atas.value.setRGB(0.02 + 0.2 * siang, 0.03 + 0.5 * siang, 0.1 + 0.76 * siang);
    const a = (waktu - 0.25) * Math.PI * 2;
    for (const [m, s] of [[this.surya, 1], [this.bulan, -1]]) { m.position.set(kam.x + Math.cos(a) * 340 * s, kam.y + Math.sin(a) * 340 * s, kam.z - 110); m.lookAt(kam); m.visible = m.position.y > kam.y - 60; }
  }
}
