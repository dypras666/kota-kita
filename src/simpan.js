// Format simpanan: "KOTA1", panjang meta (4 byte), meta JSON, lalu balok yang dipadatkan (nilai, panjang).
import { S, H } from './blok.js';
const TANDA = [75, 79, 84, 65, 49];

export function padatkan(B, meta) {
  const m = new TextEncoder().encode(JSON.stringify(meta));
  let o = new Uint8Array(1 << 20), n = 9 + m.length;
  if (o.length < n + 16) o = new Uint8Array(n * 2);
  o.set(TANDA); new DataView(o.buffer).setUint32(5, m.length); o.set(m, 9);
  for (let i = 0; i < B.length;) {
    const v = B[i];
    let j = i + 1;
    while (j < B.length && B[j] === v) j++;
    if (n + 8 > o.length) { const p = new Uint8Array(o.length * 2); p.set(o); o = p; }
    o[n++] = v;
    for (let p = j - i; ; p = Math.floor(p / 128)) { if (p < 128) { o[n++] = p; break; } o[n++] = (p % 128) | 128; }
    i = j;
  }
  return o.slice(0, n);
}
export function bongkar(o) {
  if (TANDA.some((c, i) => o[i] !== c)) throw new Error('Berkas simpanan tidak dikenal');
  const p = new DataView(o.buffer, o.byteOffset).getUint32(5), meta = JSON.parse(new TextDecoder().decode(o.subarray(9, 9 + p)));
  const B = new Uint8Array(S * S * H);
  let n = 9 + p, i = 0;
  while (n < o.length) {
    const v = o[n++];
    let j = 0, k = 1;
    for (;;) { const a = o[n++]; if (a === undefined) throw new Error('Berkas simpanan terpotong'); j += (a & 127) * k; if (a < 128) break; k *= 128; }
    B.fill(v, i, i += j);
  }
  if (i !== B.length) throw new Error('Berkas simpanan terpotong');
  return { B, meta };
}
