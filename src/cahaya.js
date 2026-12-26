// Cahaya matahari dan lampu, merambat dari balok ke balok. Satu byte per balok: 4 bit langit, 4 bit lampu.
import { S, H, RAPAT, CAHAYA } from './blok.js';

const puncak = new Int16Array(S * S);
const LANGKAH = [1, -1, 256, -256, 65536, -65536];

function rambat(B, L, q, geser) {
  const topeng = 15 << geser, lain = 0xff ^ topeng;
  for (let a = 0; a < q.length; a++) {
    const i = q[a], v = ((L[i] >> geser) & 15) - 1;
    if (v <= 0) continue;
    const x = i & 255, z = (i >> 8) & 255, y = i >> 16;
    for (let k = 0; k < 6; k++) {
      if (k === 0 ? x === 255 : k === 1 ? x === 0 : k === 2 ? z === 255 : k === 3 ? z === 0 : k === 4 ? y === H - 1 : y === 0) continue;
      const j = i + LANGKAH[k];
      if (RAPAT[B[j]] || ((L[j] >> geser) & 15) >= v) continue;
      L[j] = (L[j] & lain) | (v << geser);
      if (v > 1) q.push(j);
    }
  }
}

/** Hitung ulang cahaya di kotak x0..x1, z0..z1 (setinggi dunia). */
export function hitungCahaya(B, L, x0 = 0, z0 = 0, x1 = S - 1, z1 = S - 1) {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const k = (z << 8) | x;
    let y = H - 1;
    for (; y >= 0 && !RAPAT[B[(y << 16) | k]]; y--) L[(y << 16) | k] = 240;
    puncak[k] = y;
    for (; y >= 0; y--) L[(y << 16) | k] = 0;
  }
  const langit = [], lampu = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const k = (z << 8) | x, a = puncak[k];
    const b = Math.max(x > x0 ? puncak[k - 1] : 0, x < x1 ? puncak[k + 1] : 0, z > z0 ? puncak[k - 256] : 0, z < z1 ? puncak[k + 256] : 0);
    for (let y = a + 1; y <= b; y++) langit.push((y << 16) | k);
    for (let y = 0; y < H; y++) { const i = (y << 16) | k, c = CAHAYA[B[i]]; if (c) { L[i] |= c; lampu.push(i); } }
  }
  // Cahaya dari luar kotak ikut masuk
  const luar = (x, z) => { if (x < 0 || z < 0 || x >= S || z >= S) return; for (let y = 0; y < H; y++) { const i = (y << 16) | (z << 8) | x, v = L[i]; if (v >> 4 > 1) langit.push(i); if ((v & 15) > 1) lampu.push(i); } };
  if (x0 > 0 || z0 > 0 || x1 < S - 1 || z1 < S - 1) {
    for (let x = x0; x <= x1; x++) { luar(x, z0 - 1); luar(x, z1 + 1); }
    for (let z = z0; z <= z1; z++) { luar(x0 - 1, z); luar(x1 + 1, z); }
  }
  rambat(B, L, langit, 4);
  rambat(B, L, lampu, 0);
}
