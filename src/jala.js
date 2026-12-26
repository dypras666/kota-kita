// Mengubah balok jadi segitiga. Sisi yang berjejer dan sama terangnya digabung, supaya TV pun kuat.
import { S, H, DEF, RAPAT, kotakBlok } from './blok.js';

const NAUNG = [[0.64, 0.64], [0.5, 1], [0.82, 0.82]]; // terang tiap sisi: [negatif, positif] per sumbu
const REDUP = [0.52, 0.7, 0.86, 1];

class Ember {
  constructor() { this.pos = []; this.uv = []; this.cah = []; this.ind = []; this.n = 0; }
  /** Empat sudut berurutan: (0,0) (1,0) (1,1) (0,1) di bidang u,v. */
  sisi(sudut, uv, cah, lapis, balik, silang) {
    const n = this.n;
    for (let i = 0; i < 4; i++) { this.pos.push(sudut[i * 3], sudut[i * 3 + 1], sudut[i * 3 + 2], lapis); this.uv.push(uv[i * 2], uv[i * 2 + 1]); this.cah.push(cah[i * 3], cah[i * 3 + 1], cah[i * 3 + 2], 255); }
    const [a, b, c, d] = silang ? [n + 1, n + 2, n + 3, n] : [n, n + 1, n + 2, n + 3];
    balik ? this.ind.push(a, c, b, a, d, c) : this.ind.push(a, b, c, a, c, d);
    this.n += 4;
  }
  jadi() { return this.n ? { pos: new Int16Array(this.pos), uv: new Uint16Array(this.uv), cah: new Uint8Array(this.cah), ind: this.n > 65535 ? new Uint32Array(this.ind) : new Uint16Array(this.ind) } : null; }
}

/** b dan l punya satu lapis bantalan di setiap sisi: ukuran (sx+2)(sy+2)(sz+2), urutan y, z, x. */
export function buatJala(b, l, sx, sy, sz) {
  const PX = sx + 2, PZ = PX * (sz + 2), at = (x, y, z) => (y + 1) * PZ + (z + 1) * PX + x + 1;
  const padat = new Ember(), kaca = new Ember(), air = new Ember();
  const uk = [sx, sy, sz], lg = [1, PZ, PX];
  let atas = sy - 1;
  cari: for (; atas >= 0; atas--) for (let z = 0; z < sz; z++) for (let x = 0; x < sx; x++) if (b[at(x, atas, z)]) break cari;
  uk[1] = atas + 1;

  const sudut = new Array(12), uv = new Array(8), cah = new Array(12), S4 = new Int32Array(12);
  for (let d = 0; d < 3; d++) {
    const u = d === 0 ? 2 : 0, v = d === 1 ? 2 : 1, nu = uk[u], nv = uk[v], gu = lg[u], gv = lg[v];
    const topeng = new Int32Array(nu * nv);
    for (let arah = 0; arah < 2; arah++) {
      const s = arah ? 1 : -1, gd = lg[d] * s, terang = NAUNG[d][arah], balik = (d === 2) !== (s > 0);
      for (let k = 0; k < uk[d]; k++) {
        const p = [0, 0, 0];
        p[d] = k;
        const tulis = (a, c, w, h, id, lapis) => {
          const w16 = w * 16, h16 = h * 16, ad = DEF[id].bentuk === 'air';
          const o = [0, 0, 0];
          o[d] = (k + (s > 0 ? 1 : 0)) * 16 - (ad && d === 1 && s > 0 ? 2 : 0);
          for (let i = 0; i < 4; i++) {
            const iu = i === 1 || i === 2 ? 1 : 0, iv = i > 1 ? 1 : 0;
            o[u] = a * 16 + iu * w16; o[v] = c * 16 + iv * h16;
            sudut[i * 3] = o[0]; sudut[i * 3 + 1] = o[1]; sudut[i * 3 + 2] = o[2];
            uv[i * 2] = iu * w16; uv[i * 2 + 1] = iv * h16;
            cah[i * 3] = S4[i] * 4.25; cah[i * 3 + 1] = S4[i + 4] * 4.25; cah[i * 3 + 2] = REDUP[S4[i + 8]] * terang * 255;
          }
          const silang = S4[8] + S4[10] < S4[9] + S4[11];
          (ad ? air : DEF[id].kaca ? kaca : padat).sisi(sudut, uv, cah, lapis, balik, silang);
        };
        let ada = false;
        for (let c = 0; c < nv; c++) for (let a = 0; a < nu; a++) {
          const m = c * nu + a;
          topeng[m] = 0;
          p[u] = a; p[v] = c;
          const i = at(p[0], p[1], p[2]), id = b[i];
          if (!id) continue;
          const D = DEF[id];
          if (D.bentuk !== 'kubus' && D.bentuk !== 'air') continue;
          const j = i + gd, n = b[j];
          if (RAPAT[n] || (n === id && !RAPAT[id])) continue;
          const lapis = D.t[d === 1 ? (s > 0 ? 0 : 1) : 2];
          let sama = true;
          for (let q = 0; q < 4; q++) {
            const e1 = j + (q === 1 || q === 2 ? gu : -gu), e2 = j + (q > 1 ? gv : -gv), e3 = e1 + e2 - j;
            const o1 = RAPAT[b[e1]], o2 = RAPAT[b[e2]], o3 = o1 && o2 ? 1 : RAPAT[b[e3]];
            let ls = l[j] >> 4, lb = l[j] & 15, c4 = 1;
            if (!o1) { ls += l[e1] >> 4; lb += l[e1] & 15; c4++; }
            if (!o2) { ls += l[e2] >> 4; lb += l[e2] & 15; c4++; }
            if (!o3) { ls += l[e3] >> 4; lb += l[e3] & 15; c4++; }
            S4[q] = Math.round(ls * 4 / c4); S4[q + 4] = Math.round(lb * 4 / c4); S4[q + 8] = o1 && o2 ? 0 : 3 - o1 - o2 - o3;
            if (q && (S4[q] !== S4[0] || S4[q + 4] !== S4[4] || S4[q + 8] !== S4[8])) sama = false;
          }
          if (sama) { topeng[m] = id | (S4[0] << 8) | (S4[4] << 14) | (S4[8] << 20) | (1 << 22); ada = true; } else tulis(a, c, 1, 1, id, lapis);
        }
        if (!ada) continue;
        for (let c = 0; c < nv; c++) for (let a = 0; a < nu;) {
          const m = topeng[c * nu + a];
          if (!m) { a++; continue; }
          let w = 1, h = 1;
          while (a + w < nu && topeng[c * nu + a + w] === m) w++;
          perluas: for (; c + h < nv; h++) for (let i = 0; i < w; i++) if (topeng[(c + h) * nu + a + i] !== m) break perluas;
          for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) topeng[(c + y) * nu + a + i] = 0;
          S4.fill((m >> 8) & 63, 0, 4); S4.fill((m >> 14) & 63, 4, 8); S4.fill((m >> 20) & 3, 8, 12);
          const id = m & 255;
          tulis(a, c, w, h, id, DEF[id].t[d === 1 ? (s > 0 ? 0 : 1) : 2]);
          a += w;
        }
      }
    }
  }

  // Bentuk selain kubus: perabot, tangga, pagar, bunga
  for (let y = 0; y <= atas; y++) for (let z = 0; z < sz; z++) for (let x = 0; x < sx; x++) {
    const i = at(x, y, z), id = b[i];
    if (!id) continue;
    const D = DEF[id];
    if (D.bentuk === 'kubus' || D.bentuk === 'air') continue;
    const L = l[i], ls = (L >> 4) * 17, lb = (L & 15) * 17, X = x * 16, Y = y * 16, Z = z * 16;
    if (D.bentuk === 'silang') {
      const c = [ls, lb, 235, ls, lb, 235, ls, lb, 255, ls, lb, 255], t = [0, 0, 16, 0, 16, 16, 0, 16];
      kaca.sisi([X + 2, Y, Z + 2, X + 14, Y, Z + 14, X + 14, Y + 16, Z + 14, X + 2, Y + 16, Z + 2], t, c, D.t[2]);
      kaca.sisi([X + 14, Y, Z + 2, X + 2, Y, Z + 14, X + 2, Y + 16, Z + 14, X + 14, Y + 16, Z + 2], t, c, D.t[2]);
      continue;
    }
    const kotak = kotakBlok(id, (dx, dz) => b[i + dx + dz * PX]), e = D.kaca ? kaca : padat;
    for (const k of kotak) for (let d = 0; d < 3; d++) for (let arah = 0; arah < 2; arah++) {
      const tepi = arah ? k[d + 3] === 16 : k[d] === 0;
      if (tepi && RAPAT[b[i + (arah ? lg[d] : -lg[d])]]) continue;
      const u = d === 0 ? 2 : 0, v = d === 1 ? 2 : 1, o = [0, 0, 0], g = NAUNG[d][arah] * 255;
      o[d] = arah ? k[d + 3] : k[d];
      for (let q = 0; q < 4; q++) {
        o[u] = q === 1 || q === 2 ? k[u + 3] : k[u]; o[v] = q > 1 ? k[v + 3] : k[v];
        sudut[q * 3] = X + o[0]; sudut[q * 3 + 1] = Y + o[1]; sudut[q * 3 + 2] = Z + o[2];
        uv[q * 2] = o[u]; uv[q * 2 + 1] = o[v];
        cah[q * 3] = ls; cah[q * 3 + 1] = lb; cah[q * 3 + 2] = g;
      }
      e.sisi(sudut, uv, cah, k[6] ? k[6] - 1 : D.t[d === 1 ? (arah ? 0 : 1) : 2], (d === 2) !== (arah === 1));
    }
  }
  return { padat: padat.jadi(), kaca: kaca.jadi(), air: air.jadi(), atas: atas + 1 };
}

const PB = new Uint8Array(18 * 18 * (H + 2)), PL = new Uint8Array(PB.length);
export function jalaPotong(B, L, cx, cz) {
  const X0 = cx * 16 - 1, Z0 = cz * 16 - 1;
  PB.fill(ID_BATU, 0, 324); PL.fill(0, 0, 324);
  PB.fill(0, 324 * (H + 1)); PL.fill(240, 324 * (H + 1));
  for (let z = 0; z < 18; z++) for (let x = 0; x < 18; x++) {
    const wx = X0 + x, wz = Z0 + z, luar = wx < 0 || wz < 0 || wx >= S || wz >= S, k = (wz << 8) | wx;
    for (let y = 0; y < H; y++) { const i = (y + 1) * 324 + z * 18 + x; PB[i] = luar ? ID_BATU : B[(y << 16) | k]; PL[i] = luar ? 0 : L[(y << 16) | k]; }
  }
  return buatJala(PB, PL, 16, H, 16);
}
const ID_BATU = DEF.findIndex((d) => d?.nama === 'batu');

/** Jala untuk rancangan lepas (pratinjau dan gambar di tas), terang penuh. */
export function jalaRancangan(r) {
  const b = new Uint8Array((r.w + 2) * (r.h + 2) * (r.d + 2)), l = new Uint8Array(b.length).fill(240);
  for (let y = 0; y < r.h; y++) for (let z = 0; z < r.d; z++) for (let x = 0; x < r.w; x++) { const n = r.baca(x, y, z); if (n && n !== 255) b[(y + 1) * (r.w + 2) * (r.d + 2) + (z + 1) * (r.w + 2) + x + 1] = n; }
  return buatJala(b, l, r.w, r.h, r.d);
}
