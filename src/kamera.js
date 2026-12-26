// Halaman HP atau iPad: jadi kamera untuk layar TV. Yang dikirim hanya letak tangan, bukan video.
import { Pelacak, pesanGalat, gambarCermin } from './pelacak.js';
import { SaluranKamera } from './saluran.js';
import { mulaiStik } from './stik-hp.js';

const $ = (id) => document.getElementById(id), kotak = $('k-kode'), cv = $('cermin');
kotak.value = (new URLSearchParams(location.search).get('ruang') || '').toUpperCase();
let D = [], tangan = {};

async function tetapNyala() {
  const minta = () => navigator.wakeLock?.request('screen').catch(() => {});
  await minta();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && minta());
}

function ambilKode() {
  const kode = kotak.value.trim().toUpperCase(), galat = $('galat'), benar = /^[A-Z0-9]{4,6}$/.test(kode);
  galat.hidden = benar;
  if (!benar) { galat.textContent = 'Isi kode 4 huruf atau angka yang tertulis di TV.'; kotak.focus(); }
  return benar ? kode : null;
}

$('k-stik').onclick = () => {
  const kode = ambilKode();
  if (!kode) return;
  $('k-mulai').hidden = true;
  $('stik-hp').hidden = false;
  cv.hidden = true;
  tetapNyala();
  document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  mulaiStik(kode, (ok) => { $('st-status').textContent = ok ? 'TV ' + kode : 'Mencari TV ' + kode; });
};

$('k-nyala').onclick = async () => {
  const kode = ambilKode(), galat = $('galat');
  if (!kode) return;
  $('k-nyala').disabled = true;
  $('maju').hidden = false;
  const pelacak = new Pelacak({
    tangan(h, mentah) { D = mentah; tangan = h; sal?.kirim({ t: 't', ...h }); },
    maju(v) { $('maju-bar').value = v; $('maju-teks').textContent = v < 1 ? `Mengunduh pengenal tangan ${Math.round(v * 100)}%` : 'Menyiapkan pengenal tangan. Pertama kali bisa sampai setengah menit.'; },
  });
  let sal = null;
  try { await pelacak.mulai(); } catch (e) {
    pelacak.berhenti();
    galat.textContent = pesanGalat(e);
    galat.hidden = false;
    $('k-nyala').disabled = false;
    $('maju').hidden = true;
    return;
  }
  $('k-mulai').hidden = true;
  $('k-hidup').hidden = false;
  tetapNyala();
  sal = new SaluranKamera(kode, {
    status: (ok) => { $('k-status').textContent = ok ? `Tersambung ke TV ${kode}` : `Mencari TV ${kode}. Pastikan game masih terbuka.`; },
    pesan() {},
  });
  const ukur = () => { cv.width = innerWidth; cv.height = innerHeight; };
  ukur();
  addEventListener('resize', ukur);
  (function lukis() {
    gambarCermin(cv, pelacak.video, D);
    const n = !!tangan.n + !!tangan.k;
    $('k-tips').textContent = n === 2 ? 'Dua tangan terbaca. Lihat ke TV.' : n ? 'Baru satu tangan. Angkat dua-duanya setinggi dada.' : 'Angkat kedua tangan setinggi dada, telapak menghadap kamera.';
    requestAnimationFrame(lukis);
  })();
};
