// HP sebagai stik sentuh. Tidak butuh kamera.
import { SaluranKamera } from './saluran.js';

export function mulaiStik(kode, status) {
  const st = { t: 'g', id: Math.random().toString(36).slice(2, 8), s: [0, 0], g: [0, 0], b: [], c: Array(17).fill(0) };
  const sal = new SaluranKamera(kode, { status, pesan() {} });
  let terakhir = 0;
  const kirim = () => { terakhir = performance.now(); sal.kirim(st); };
  setInterval(() => { if (st.s[0] || st.s[1] || st.b.length || performance.now() - terakhir > 250) kirim(); }, 33);

  const kiri = document.getElementById('st-kiri'), tuas = document.getElementById('st-tuas'), kanan = document.getElementById('st-kanan');
  let a = null, b = null;
  const besar = () => Math.min(innerWidth, innerHeight) * 0.17;
  kiri.onpointerdown = (e) => { kiri.setPointerCapture(e.pointerId); a = { id: e.pointerId, x: e.clientX, y: e.clientY }; tuas.style.left = e.clientX + 'px'; tuas.style.top = e.clientY + 'px'; tuas.classList.add('ada'); };
  kiri.onpointermove = (e) => { if (a?.id !== e.pointerId) return; let x = (e.clientX - a.x) / besar(), y = (e.clientY - a.y) / besar(); const p = Math.max(1, Math.hypot(x, y)); x /= p; y /= p; st.s = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; tuas.firstElementChild.style.transform = `translate(${x * besar()}px,${y * besar()}px)`; };
  kiri.onpointerup = kiri.onpointercancel = (e) => { if (a?.id !== e.pointerId) return; a = null; st.s = [0, 0]; tuas.firstElementChild.style.transform = ''; tuas.classList.remove('ada'); kirim(); };
  kanan.onpointerdown = (e) => { kanan.setPointerCapture(e.pointerId); b = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
  kanan.onpointermove = (e) => { if (b?.id !== e.pointerId) return; const u = Math.min(innerWidth, innerHeight); st.g = [st.g[0] + (e.clientX - b.x) / u, st.g[1] + (e.clientY - b.y) / u]; b.x = e.clientX; b.y = e.clientY; if (performance.now() - terakhir > 25) kirim(); };
  kanan.onpointerup = kanan.onpointercancel = () => { b = null; kirim(); };
  for (const t of document.querySelectorAll('[data-b]')) {
    const n = +t.dataset.b, lepas = () => { t.classList.remove('nyala'); st.b = st.b.filter((i) => i !== n); kirim(); };
    t.onpointerdown = (e) => { e.preventDefault(); t.setPointerCapture(e.pointerId); t.classList.add('nyala'); if (!st.b.includes(n)) st.b.push(n); st.c[n]++; navigator.vibrate?.(12); kirim(); };
    t.onpointerup = t.onpointercancel = lepas;
  }
}
