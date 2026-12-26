// Semua suara dibuat langsung, tanpa berkas audio.
let ac = null, keluar = null;
export function bangunkan() {
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); keluar ??= Object.assign(ac.createGain(), {}); keluar.gain.value = 0.5; keluar.connect(ac.destination); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { /* tanpa suara */ }
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, bangunkan);

function nada(f0, f1, lama, { tipe = 'square', keras = 0.2, t = 0 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t;
  o.type = tipe; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f1, a + lama);
  g.gain.setValueAtTime(keras, a); g.gain.exponentialRampToValueAtTime(0.001, a + lama);
  o.connect(g).connect(keluar); o.start(a); o.stop(a + lama);
}
let derau = null;
function desis(lama, f, keras, t = 0) {
  if (!derau) { derau = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), p = ac.createBiquadFilter(), g = ac.createGain(), a = ac.currentTime + t;
  s.buffer = derau; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = 0.8;
  g.gain.setValueAtTime(keras, a); g.gain.exponentialRampToValueAtTime(0.001, a + lama);
  s.connect(p).connect(g).connect(keluar); s.start(a, Math.random() * 0.5); s.stop(a + lama);
}
const BUNYI = {
  arah: () => nada(900, 900, 0.03, { keras: 0.03 }),
  klik: () => { nada(520, 780, 0.07, { keras: 0.1 }); },
  pasang: () => { desis(0.09, 700, 0.5); nada(190, 120, 0.08, { tipe: 'triangle', keras: 0.4 }); },
  hancur: () => { desis(0.16, 1500, 0.45); desis(0.1, 500, 0.4, 0.04); },
  bangun: () => { for (let i = 0; i < 6; i++) { desis(0.09, 500 + i * 120, 0.35, i * 0.055); nada(130 + i * 40, 110 + i * 40, 0.08, { tipe: 'triangle', keras: 0.3, t: i * 0.055 }); } },
  air: () => { desis(0.25, 900, 0.3); nada(300, 620, 0.12, { tipe: 'sine', keras: 0.2, t: 0.05 }); },
  batal: () => nada(500, 240, 0.14, { keras: 0.1 }),
  langkah: () => desis(0.05, 420, 0.14),
  lompat: () => nada(240, 420, 0.1, { tipe: 'triangle', keras: 0.18 }),
  pintu: () => { nada(150, 90, 0.12, { tipe: 'sawtooth', keras: 0.12 }); desis(0.08, 300, 0.3, 0.06); },
  naik: () => { nada(90, 160, 0.4, { tipe: 'sawtooth', keras: 0.16 }); },
  hebat: () => [523, 659, 784].forEach((f, i) => nada(f, f, 0.16, { keras: 0.1, t: i * 0.09 })),
};
export function main(n) { if (ac?.state === 'running') BUNYI[n]?.(); }
