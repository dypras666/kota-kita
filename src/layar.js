// Layar permainan (TV atau laptop): menggabungkan tangan, dunia, dan menu.
import * as THREE from 'three';
import QRCode from 'qrcode';
import { ID, DEF, TAB, daftarTab, putarId, DASAR as G, S, H } from './blok.js';
import { Dunia, Langit, potongKotak } from './dunia.js';
import { Tumpukan, Penghuni, KATALOG_MAKHLUK, RUPA, gambarOrang, gambarMakhluk } from './makhluk.js';
import { BANGUNAN, Rancangan, buatBangunan, labelBangunan } from './bangunan.js';
import { MULAI } from './pembuat.js';
import { padatkan, bongkar } from './simpan.js';
import { SaluranLayar, kodeBaru } from './saluran.js';
import { Pelacak, pesanGalat, TULANG } from './pelacak.js';
import { angkatTangan, BELOK } from './tangan.js';
import { Pengendali, tetangga } from './stik.js';
import * as suara from './suara.js';

const $ = (id) => document.getElementById(id);
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const simpan = { baca(k, a) { try { return JSON.parse(localStorage.getItem('kota-' + k)) ?? a; } catch { return a; } }, tulis(k, v) { try { localStorage.setItem('kota-' + k, JSON.stringify(v)); } catch { /* penyimpanan dimatikan */ } } };
const TANYA = new URLSearchParams(location.search);
const DI_TV = location.pathname === '/tv' || /Android.*(TV|AFT|BRAVIA|MiTV|Chromecast)|\bTV\b|SmartTV|Tizen|Web0S/i.test(navigator.userAgent);

// ---------- gambar ----------
const cv = $('panggung');
let R;
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch {
  document.body.innerHTML = '<p class="papan" style="margin:10vh auto;max-width:30rem">Browser ini tidak mendukung WebGL 2, jadi game tidak bisa jalan. Coba browser lain di TV (misalnya TV Bro), atau buka di laptop lalu sambungkan ke TV dengan HDMI.</p>';
  throw new Error('WebGL 2 tidak ada');
}
R.outputColorSpace = THREE.LinearSRGBColorSpace;
THREE.ColorManagement.enabled = false;
R.autoClear = false;
const adegan = new THREE.Scene(), kam = new THREE.PerspectiveCamera(70, 1, 0.08, 700);
kam.rotation.order = 'YXZ';

// Tingkat mutu: [tinggi gambar, jarak pandang]. TV mulai rendah dan tidak pernah naik ke HD, supaya lancar.
const MUTU = [[270, 40], [360, 52], [450, 64], [540, 80], [720, 100], [900, 116], [1080, 128]];
const BATAS = { hemat: DI_TV ? 1 : 2, pas: DI_TV ? 3 : 5, bagus: DI_TV ? 4 : 6 };
let mutuPilih = simpan.baca('mutu', 'pas'), mutu = Math.min(BATAS[mutuPilih], DI_TV ? 2 : 4);
function ukur() {
  const w = innerWidth, h = innerHeight, skala = Math.min(MUTU[mutu][0] / h, devicePixelRatio || 1);
  R.setPixelRatio(1);
  R.setSize(Math.round(w * skala), Math.round(h * skala), false);
  kam.aspect = w / h;
  kam.updateProjectionMatrix();
  dunia.jarak = MUTU[mutu][1];
}

const penghuni = { v: null };
const dunia = new Dunia(adegan, {
  dunia: () => penghuni.v && saatDunia(),
  beres: () => saatBeres(),
  galat: (e) => { $('muat-teks').textContent = 'Dunia gagal dibuat: ' + e; },
});
penghuni.v = new Penghuni(dunia);
const warga = penghuni.v;
const langit = new Langit(adegan, dunia.umum);
const kotakkotak = new Tumpukan(adegan, 2600, dunia.umum);
const awan = Array.from({ length: 26 }, (_, i) => [(i * 97) % 460 - 100, 112 + (i % 3) * 5, (i * 61) % 460 - 100, 14 + (i * 7) % 18, 3, 10 + (i * 5) % 14]);
ukur();
addEventListener('resize', ukur);

const garis = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#12302F' }));
const garisPilih = new THREE.LineSegments(garis.geometry, new THREE.LineBasicMaterial({ color: '#F5A623' }));
garis.visible = garisPilih.visible = false;
adegan.add(garis, garisPilih);

// ---------- keadaan ----------
let layar = 'sambung', jenis = null, waktu = 0.36, jalanWaktu = simpan.baca('waktu', 'jalan'), siang = 1;
let peka = simpan.baca('peka', 1), kidal = simpan.baca('kidal', false), tepiPutar = simpan.baca('tepi2', false), rupa = simpan.baca('rupa', 0) % RUPA.length, orangKetiga = false;
const pemain = { x: 128, y: 40, z: 128, vx: 0, vy: 0, vz: 0, r: 0.3, t: 1.78, yaw: 0, pitch: 0, tanah: false, terbang: false, langkah: 0, ayun: 0, undak: 0 };
const SABUK_AWAL = [0, ID.bata, ID.papan, ID.kaca, ID.aspal, ID.genteng, ID.lampu, ID.pintu, ID.air];
let sabuk = [...SABUK_AWAL], slot = 1, alat = null, mobil = null;
let kn = null, kr = null, tTangan = -1e9, sumber = null, terhubung = false, pelacak = null;

function ke(l) {
  layar = l;
  for (const e of document.querySelectorAll('.layar')) e.classList.toggle('aktif', e.id === 'l-' + l);
  $('hud').hidden = l !== 'main';
  if (l === 'menu') segarkanMenu();
  if (l === 'jeda') segarkanJeda();
  tekan = 'habis';
}
const stikku = new Pengendali();
let padAktif = null, padTidur = 0, modeHapus = false;
const pegang = () => (modeHapus ? 0 : sabuk[slot]); // RT menghapus tanpa mengganti balok yang dipegang
let tKabar = 0;
function kabar(t) { $('kabar').textContent = t; $('kabar').classList.add('ada'); tKabar = performance.now() + 2200; }

// ---------- sambungan kamera ----------
const kode = simpan.baca('ruang', null) || kodeBaru();
simpan.tulis('ruang', kode);
$('s-kode').textContent = kode;
function terima(m) { kn = kidal ? cerminkan(m.k) : m.n; kr = kidal ? cerminkan(m.n) : m.k; tTangan = performance.now(); if (layar === 'sambung' && (kn || kr)) ke('menu'); }
const cerminkan = (t) => t; // daerah jangkauan tiap tangan sudah dihitung sendiri-sendiri, jadi cukup ditukar
new SaluranLayar(kode, (p) => {
  if (p.t === 'g') { stikku.terima(p, performance.now()); return; }
  if (p.t === 'kamera') { terhubung = p.jumlah > 0; if (terhubung) sumber = 'hp'; $('s-status').textContent = terhubung ? 'HP tersambung.' : ''; } else if (p.t === 't' && sumber !== 'sini') terima(p);
});
(async () => {
  let info = {};
  try { info = await (await fetch('/api/info')).json(); } catch { /* ditangani di bawah */ }
  if (!info.ip) { $('s-status').textContent = 'Laptop belum tersambung Wi-Fi. Sambungkan dulu, lalu muat ulang halaman ini.'; return; }
  const a = `https://${info.ip}:${info.portAman}/kamera`;
  $('s-alamat').textContent = a;
  $('qr').innerHTML = await QRCode.toString(`${a}?ruang=${kode}`, { type: 'svg', margin: 2, color: { dark: '#12302F', light: '#FFF3D6' } });
})();
$('b-sini').hidden = DI_TV || !navigator.mediaDevices?.getUserMedia;
$('b-sini').onclick = async () => {
  $('b-sini').disabled = true;
  pelacak = new Pelacak({ tangan: (h) => terima(h), maju: (v) => { $('s-status').textContent = v < 1 ? `Mengunduh pengenal tangan ${Math.round(v * 100)}%` : 'Menyiapkan pengenal tangan, bisa sampai setengah menit.'; } });
  try { await pelacak.mulai(); sumber = 'sini'; terhubung = true; $('s-status').textContent = 'Kamera siap. Angkat kedua tanganmu.'; } catch (e) { pelacak.berhenti(); $('s-status').textContent = pesanGalat(e); $('b-sini').disabled = false; }
};
const minta = () => navigator.wakeLock?.request('screen').catch(() => {});
minta();
document.addEventListener('visibilitychange', () => (document.visibilityState === 'visible' ? minta() : simpanDunia()));

// ---------- dunia: muat dan simpan ----------
let metaMuat = null, menyimpan = false, tSimpan = 0, siapMain = null;
async function bukaDunia(j, baru = false) {
  jenis = j;
  ke('muat');
  $('muat-teks').textContent = 'Menyusun balok';
  metaMuat = null;
  siapMain = 'main';
  if (!baru) {
    try {
      const r = await fetch('/api/dunia/' + j);
      if (r.status === 200) { const { B, meta } = bongkar(new Uint8Array(await r.arrayBuffer())); metaMuat = meta; dunia.muat(B); return; }
      if (r.status !== 204) throw new Error('server menjawab ' + r.status);
    } catch (e) {
      // Jangan bangun dunia baru di atas simpanan yang gagal dibaca: nanti tertimpa
      kabarMenu = `Dunia tersimpan tidak bisa dibuka (${e.message}). Coba lagi.`;
      jenis = null;
      ke('menu');
      return;
    }
  }
  dunia.buat(j);
}
function saatDunia() {
  const m = metaMuat, p = m?.p || MULAI[jenis || 'kota'];
  mobil = warga.dinaiki = null;
  Object.assign(pemain, { x: p[0], y: p[1], z: p[2], yaw: p[3], pitch: p[4] ?? 0, vx: 0, vy: 0, vz: 0, terbang: !!m?.terbang, undak: 0 });
  if (m) { warga.muat(m.w || []); waktu = m.waktu ?? 0.36; sabuk = (m.sabuk || SABUK_AWAL).map((i) => (DEF[i] ? i : 0)); if (sabuk.length < SABUK_AWAL.length) sabuk.push(ID.air); } else { warga.huni(jenis || 'kota'); waktu = 0.36; sabuk = [...SABUK_AWAL]; }
  if (dunia.tabrak(pemain.x, pemain.y, pemain.z, pemain.r, pemain.t) != null) while (pemain.y < H - 3 && dunia.tabrak(pemain.x, pemain.y, pemain.z, pemain.r, pemain.t) != null) pemain.y++;
  dunia.kotor = false;
  gantiAlat(null);
  isiSabuk();
}
function saatBeres() {
  if (layar !== 'muat') return;
  if (siapMain === 'main') { ke('main'); segarkanHud(); if (!simpan.baca('pandu2', false)) mulaiPandu(); } else ke('menu');
}
async function simpanDunia() {
  if (!jenis || !dunia.B || menyimpan || layar === 'muat') return;
  menyimpan = true;
  const p = mobil || pemain, j = jenis;
  try {
    const isi = padatkan(dunia.B, { p: [p.x, p.y, p.z, pemain.yaw, pemain.pitch], w: warga.simpan(), waktu, sabuk, terbang: pemain.terbang });
    dunia.kotor = false;
    const r = await fetch('/api/dunia/' + j, { method: 'PUT', body: isi });
    if (!r.ok) throw new Error(r.status);
    simpan.tulis('ada-' + j, true);
    return true;
  } catch (e) { dunia.kotor = true; kabar('Belum tersimpan: server tidak menjawab'); return false; } finally { menyimpan = false; }
}

// ---------- menu ----------
let kabarMenu = '';
async function segarkanMenu() {
  $('nama-rupa').textContent = RUPA[rupa].nama;
  for (const b of document.querySelectorAll('[data-dunia]')) {
    const r = await fetch('/api/dunia/' + b.dataset.dunia, { cache: 'no-store' }).catch(() => null);
    r?.body?.cancel();
    b.querySelector('i').textContent = r?.status === 200 ? 'Lanjutkan yang tersimpan' : '';
  }
  if (kabarMenu) { document.querySelector('[data-dunia] i').textContent = kabarMenu; kabarMenu = ''; }
}
for (const b of document.querySelectorAll('[data-dunia]')) b.onclick = () => bukaDunia(b.dataset.dunia);
const gantiRupa = (d) => { rupa = (rupa + d + RUPA.length) % RUPA.length; simpan.tulis('rupa', rupa); $('nama-rupa').textContent = RUPA[rupa].nama; };
$('b-rupa-kiri').onclick = () => gantiRupa(-1);
$('b-rupa-kanan').onclick = () => gantiRupa(1);

const WAKTU = { jalan: 'Waktu: berjalan', siang: 'Waktu: siang terus', malam: 'Waktu: malam terus' }, PEKA = [[0.7, 'pelan'], [1, 'sedang'], [1.5, 'cepat']], NAMAMUTU = { hemat: 'paling lancar', pas: 'seimbang', bagus: 'lebih tajam' };
const putarDaftar = (d, k) => d[(d.indexOf(k) + 1) % d.length];
let yakin = 0;
function segarkanJeda() {
  $('b-waktu').textContent = WAKTU[jalanWaktu];
  $('b-peka').textContent = 'Gerak pandangan: ' + (PEKA.find((p) => p[0] === peka) || PEKA[1])[1];
  $('b-tepi').textContent = 'Menoleh di tepi layar: ' + (tepiPutar ? 'ya' : 'tidak');
  $('b-kidal').textContent = 'Tangan penunjuk: ' + (kidal ? 'kiri' : 'kanan');
  $('b-kendali').textContent = 'Kendali: ' + (padAktif ? 'gamepad' : 'tangan');
  $('b-mutu').textContent = 'Gambar: ' + NAMAMUTU[mutuPilih];
  $('b-ulang').textContent = yakin ? 'Yakin? Semua buatanmu hilang' : 'Bangun ulang dunia ini';
}
$('b-lanjut').onclick = () => { yakin = 0; ke('main'); };
$('b-waktu').onclick = () => { jalanWaktu = putarDaftar(Object.keys(WAKTU), jalanWaktu); simpan.tulis('waktu', jalanWaktu); segarkanJeda(); };
$('b-peka').onclick = () => { peka = putarDaftar(PEKA.map((p) => p[0]), peka); simpan.tulis('peka', peka); segarkanJeda(); };
$('b-tepi').onclick = () => { tepiPutar = !tepiPutar; simpan.tulis('tepi2', tepiPutar); segarkanJeda(); };
$('b-kidal').onclick = () => { kidal = !kidal; simpan.tulis('kidal', kidal); segarkanJeda(); };
$('b-mutu').onclick = () => { mutuPilih = putarDaftar(Object.keys(BATAS), mutuPilih); simpan.tulis('mutu', mutuPilih); mutu = BATAS[mutuPilih]; ukur(); segarkanJeda(); };
$('b-kendali').onclick = () => { if (padAktif) { aturPad(null); padTidur = performance.now() + 1500; } else $('b-kendali').textContent = 'Tekan tombol di gamepad'; };
$('b-pandu').onclick = () => { ke('main'); mulaiPandu(); };
$('b-ulang').onclick = () => { if (!yakin) { yakin = 1; segarkanJeda(); return; } yakin = 0; bukaDunia(jenis, true); };
$('b-keluar').onclick = async () => { yakin = 0; if (await simpanDunia()) ke('menu'); else ke('main'); };
$('b-jeda').onclick = () => { ke('jeda'); simpanDunia(); };

// ---------- gambar kecil untuk tas ----------
const ikonJadi = new Map(), antreIkon = [], adeganIkon = new THREE.Scene(), kamIkon = new THREE.OrthographicCamera(-1, 1, 1, -1, -400, 400), IK = 112;
const tumpukIkon = new Tumpukan(adeganIkon, 60, { ...dunia.umum, langit: { value: new THREE.Vector3(1, 1, 1) }, kabut: { value: 1e5 } });
const sasaranIkon = new THREE.WebGLRenderTarget(IK, IK), bacaIkon = new Uint8Array(IK * IK * 4);
function ikon(k) {
  const c = Object.assign(document.createElement('canvas'), { width: IK, height: IK });
  if (ikonJadi.has(k)) c.getContext('2d').putImageData(ikonJadi.get(k), 0, 0); else antreIkon.push([k, c]);
  return c;
}
const rancanganBlok = (id) => { const d = DEF[id]; if (d.pintu) return new Rancangan(1, 2, 1).s(0, 0, 0, id).s(0, 1, 0, id + 4); if (d.sambung) return new Rancangan(3, 1, 1).k(0, 0, 0, 2, 0, 0, id); return new Rancangan(1, 1, 1).s(0, 0, 0, d.putar != null ? putarId(d.putar, 2) : id); };
function lukisIkon() {
  const e = antreIkon.shift();
  if (!e) return;
  const [k, c] = e;
  if (!ikonJadi.has(k)) {
    let w = 2, h = 2, grup = null;
    tumpukIkon.mulai();
    if (k[0] === 'm') { const m = KATALOG_MAKHLUK[+k.slice(1)], besar = m.jenis === 'mobil' ? (m.rupa === 'bus' ? 4.6 : 3.1) : m.jenis === 'orang' ? 1.7 : m.rupa === 'sapi' ? 1.7 : 1.1; w = h = besar; gambarMakhluk(tumpukIkon, { ...m, x: 0, y: -besar * 0.42, z: 0, yaw: Math.PI + 0.35, cat: '#C23B2E' }, 1); }
    else {
      const r = k[0] === 'b' ? rancanganBlok(+k.slice(1)) : buatBangunan(k.slice(1));
      grup = dunia.jalaLepas(r, dunia.bahanIkon);
      grup.position.set(-r.w / 2, -r.h / 2, -r.d / 2);
      w = Math.max((r.w + r.d) * 0.74, r.h * 0.84 + (r.w + r.d) * 0.4) * 0.53;
      if (k[0] === 'b') w = Math.max(w, 0.86);
      adeganIkon.add(grup);
    }
    tumpukIkon.selesai();
    Object.assign(kamIkon, { left: -w, right: w, top: w, bottom: -w });
    kamIkon.position.set(1, 0.85, 1.25);
    kamIkon.lookAt(0, 0, 0);
    kamIkon.updateProjectionMatrix();
    R.setRenderTarget(sasaranIkon);
    R.setClearColor(0x000000, 0);
    R.clear();
    R.render(adeganIkon, kamIkon);
    R.readRenderTargetPixels(sasaranIkon, 0, 0, IK, IK, bacaIkon);
    R.setRenderTarget(null);
    const g = new ImageData(IK, IK);
    for (let y = 0; y < IK; y++) g.data.set(bacaIkon.subarray((IK - 1 - y) * IK * 4, (IK - y) * IK * 4), y * IK * 4);
    ikonJadi.set(k, g);
    if (grup) { adeganIkon.remove(grup); grup.children.forEach((m) => m.geometry.dispose()); }
  }
  c.getContext('2d').putImageData(ikonJadi.get(k), 0, 0);
}

// ---------- sabuk dan tas ----------
function isiSabuk() {
  const s = $('sabuk');
  s.textContent = '';
  sabuk.forEach((id, i) => {
    const b = document.createElement('button');
    if (id) { b.append(ikon('b' + id)); b.setAttribute('aria-label', DEF[id].label); } else b.innerHTML = '<b>Hapus</b>';
    b.onclick = () => { slot = i; gantiAlat(null); kabar(id ? DEF[id].label : 'Hapus: cubit untuk membuang balok'); };
    s.append(b);
  });
  const t = document.createElement('button');
  t.innerHTML = '<b>Tas</b>';
  t.onclick = bukaTas;
  s.append(t);
  tandaiSabuk();
}
function tandaiSabuk() { [...$('sabuk').children].forEach((b, i) => b.classList.toggle('pilih', i === slot && !alat)); genggam(); }

const TASTAB = [...TAB.map((t) => [t, () => daftarTab(t).map((d) => ({ k: 'b' + d.id, l: d.label, f: () => { if (!slot) slot = 1; const ada = sabuk.indexOf(d.id); if (ada > 0) slot = ada; else sabuk[slot] = d.id; gantiAlat(null); isiSabuk(); ke('main'); kabar(d.label); } }))]),
  ...BANGUNAN.map(([t, d]) => [t, () => d.map(([k, l]) => ({ k: 'r' + k, l, f: () => { gantiAlat({ j: 'bangunan', kunci: k, dasar: buatBangunan(k), r: hadap() }); ke('main'); } }))]),
  ['Warga & mobil', () => KATALOG_MAKHLUK.map((m, i) => ({ k: 'm' + i, l: m.label, f: () => { gantiAlat({ j: 'makhluk', m }); ke('main'); } }))],
  ['Alat', () => [['salin', 'Salin bangunan'], ['isi', 'Isi kotak besar'], ['kosong', 'Hapus kotak besar']].map(([a, l]) => ({ teks: { salin: 'Tunjuk dua sudut, lalu tempel di mana saja', isi: 'Penuhi satu kotak dengan balok yang dipilih', kosong: 'Kosongkan satu kotak sekaligus' }[a], l, f: () => { if (a === 'isi' && !sabuk[slot]) slot = 1; gantiAlat({ j: 'kotak', aksi: a, a: null }); ke('main'); } }))]];
let tab = 1, hal = 0;
function bukaTas() { ke('tas'); isiTas(); }
function isiTas() {
  antreIkon.length = 0;
  for (let i = 0; i < sabuk.length; i++) if (sabuk[i] && !ikonJadi.has('b' + sabuk[i])) antreIkon.push(['b' + sabuk[i], $('sabuk').children[i].querySelector('canvas')]);
  const nav = $('tas-tab'), kisi = $('tas-kisi'), daftar = TASTAB[tab][1](), n = Math.ceil(daftar.length / 15);
  nav.textContent = '';
  TASTAB.forEach(([t], i) => { const b = document.createElement('button'); b.textContent = t; b.classList.toggle('nyala', i === tab); b.onclick = () => { tab = i; hal = 0; isiTas(); }; nav.append(b); });
  hal = jepit(hal, 0, n - 1);
  kisi.textContent = '';
  for (const e of daftar.slice(hal * 15, hal * 15 + 15)) {
    const b = document.createElement('button'), s = document.createElement('span');
    if (e.k) b.append(ikon(e.k)); else { const p = document.createElement('p'); p.textContent = e.teks; p.style.cssText = 'align-self:center;font-weight:500'; b.append(p); }
    s.textContent = e.l;
    b.append(s);
    b.onclick = e.f;
    kisi.append(b);
  }
  $('tas-hal').textContent = n > 1 ? `${hal + 1} dari ${n}` : '';
  for (const [i, d] of [['b-hal-kiri', -1], ['b-hal-kanan', 1]]) { $(i).hidden = n < 2; $(i).disabled = hal + d < 0 || hal + d >= n; $(i).onclick = () => { hal += d; isiTas(); }; }
}
$('b-tas-tutup').onclick = () => ke('main');

// ---------- alat ----------
let hantu = null, genggaman = null, idGenggam = -1;
const hadap = () => Math.round(-pemain.yaw / (Math.PI / 2)) & 3;
function buangJala(g) { if (g) { g.parent?.remove(g); g.children.forEach((m) => m.geometry.dispose()); } }
function gantiAlat(a) {
  alat = a;
  buangJala(hantu);
  hantu = null;
  garisPilih.visible = false;
  if (a?.j === 'bangunan') putarHantu(0);
  segarkanHud();
}
function putarHantu(d) {
  alat.r = (alat.r + d) & 3;
  alat.rancangan = alat.dasar.putar(alat.r);
  buangJala(hantu);
  hantu = dunia.jalaLepas(alat.rancangan, dunia.bahanHantu);
  hantu.visible = false;
  hantu.children.forEach((m) => { m.renderOrder = 5; });
  adegan.add(hantu);
}
function segarkanHud() {
  $('alat-bar').hidden = !alat && !mobil;
  $('b-putar').hidden = alat?.j !== 'bangunan';
  $('b-selesai').textContent = mobil ? 'Turun' : 'Selesai';
  $('alat-teks').textContent = mobil && padAktif ? 'Kiri: gas dan belok. B atau Kembali: turun' : mobil ? 'Angkat tangan kiri: gas. Geser ke samping: belok' : alat?.j === 'bangunan' ? `${alat.kunci ? labelBangunan(alat.kunci) : 'Salinan'}: cubit untuk memasang` : alat?.j === 'makhluk' ? `${alat.m.label}: cubit untuk menaruh`
    : alat ? (alat.a ? 'Cubit sudut seberangnya' : { salin: 'Cubit satu sudut bangunan yang mau disalin', isi: 'Cubit sudut pertama yang mau diisi', kosong: 'Cubit sudut pertama yang mau dihapus' }[alat.aksi]) : '';
  $('b-terbang').classList.toggle('nyala', pemain.terbang);
  $('b-terbang').hidden = !!mobil;
  $('b-lihat').classList.toggle('nyala', orangKetiga);
  $('sabuk').hidden = !!mobil;
  tandaiSabuk();
  if (padAktif) $('alat-teks').textContent = $('alat-teks').textContent.replace(/cubit/g, 'tekan ' + namaTombol('pasang')).replace(/^Cubit/, 'Tekan ' + namaTombol('pasang') + ' di');
}
$('b-putar').onclick = () => putarHantu(1);
$('b-selesai').onclick = () => { if (mobil) turunMobil(); else gantiAlat(null); };
$('b-terbang').onclick = () => { pemain.terbang = !pemain.terbang; pemain.vy = 0; if (pemain.terbang) pemain.y += 0.2; segarkanHud(); kabar(pemain.terbang ? 'Terbang: jalan ke arah yang kamu lihat' : 'Kembali berjalan'); };
$('b-lihat').onclick = () => { orangKetiga = !orangKetiga; segarkanHud(); };
$('b-batal').onclick = () => { if (dunia.batal()) { suara.main('batal'); kabar('Dibatalkan'); } else kabar('Belum ada yang bisa dibatalkan'); };

function genggam() {
  const id = alat ? 0 : sabuk[slot];
  if (id === idGenggam) return;
  idGenggam = id;
  buangJala(genggaman);
  genggaman = id ? dunia.jalaLepas(rancanganBlok(id), dunia.bahanIkon) : null;
  if (genggaman) adegan.add(genggaman);
}

function turunMobil() {
  const m = mobil;
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) { const x = m.x - Math.sin(m.yaw + a) * 2.4, z = m.z - Math.cos(m.yaw + a) * 2.4; if (dunia.tabrak(x, m.y + 0.1, z, pemain.r, pemain.t) == null) { pemain.x = x; pemain.z = z; break; } }
  pemain.y = m.y + 0.1; pemain.vy = 0;
  mobil = warga.dinaiki = null;
  segarkanHud();
}
function naikMobil(m) {
  if (m.jalur) warga.lepasLalin(m);
  Object.assign(m, { vx: 0, vy: 0, vz: 0, laju: 0, tanah: true, naik: true });
  mobil = warga.dinaiki = m;
  pemain.yaw = m.yaw; pemain.pitch = -0.18; pemain.terbang = false;
  gantiAlat(null);
  suara.main('naik');
}

const HADAPBALIK = new Set(['kursi', 'sofa', 'kasur', 'tv', 'komputer', 'rakdagang'].map((n) => ID[n]));
const penyulut = new THREE.Raycaster();
let sasar = null, kunciBidang = null, tAksi = 0;

/** Balok yang ditunjuk, atau makhluk kalau lebih dekat. */
function cariSasaran(kx, ky) {
  penyulut.setFromCamera({ x: kx * 2 - 1, y: 1 - ky * 2 }, kam);
  const { origin: o, direction: d } = penyulut.ray, jauh = alat?.j === 'bangunan' ? 70 : alat ? 48 : 26;
  const b = dunia.sinar(o, d, jauh, !alat && !pegang()), m = alat ? null : warga.sinar(o, d, Math.min(b?.t ?? 14, 14), potongKotak);
  return m ? { makhluk: m.m } : b;
}
function pasangBlok(s) {
  let id = sabuk[slot];
  if (id === ID.air) { if (!dunia.ubah(dunia.tuangAir(s))) return false; suara.main('air'); pandu('pasang'); return true; }
  const D = DEF[id], x = s.x + s.n[0], y = s.y + s.n[1], z = s.z + s.n[2], r = hadap();
  const lama = dunia.ambil(x, y, z), ganti = !lama || lama === ID.air || DEF[lama].bentuk === 'silang';
  if (!ganti || y >= H || y < 1) return false;
  if (D.putar != null) id = D.putar + ((HADAPBALIK.has(D.putar) ? r + 2 : r) & 3);
  const daftar = [[x, y, z, id]];
  if (D.pintu) { if (dunia.ambil(x, y + 1, z)) return false; daftar.push([x, y + 1, z, id + 4]); }
  if (D.padat && !mobil && x + 1 > pemain.x - 0.3 && x < pemain.x + 0.3 && z + 1 > pemain.z - 0.3 && z < pemain.z + 0.3 && y + 1 > pemain.y + 0.05 && y < pemain.y + 1.8) {
    // Menaruh di bawah kaki sendiri: naikkan pemain kalau atasnya kosong
    if (dunia.tabrak(pemain.x, y + 1, pemain.z, pemain.r, pemain.t) != null) return false;
    pemain.undak -= y + 1 - pemain.y; pemain.y = y + 1;
  }
  dunia.ubah(daftar);
  suara.main('pasang');
  pandu('pasang');
  return true;
}
function hapusBlok(s) {
  if (s.y < 1) return false;
  const D = DEF[s.id], daftar = [[s.x, s.y, s.z, 0]];
  if (D.pintu) daftar.push([s.x, s.y + (D.pintu.atas ? -1 : 1), s.z, 0]);
  const atas = DEF[dunia.ambil(s.x, s.y + 1, s.z)];
  if (atas?.bentuk === 'silang') daftar.push([s.x, s.y + 1, s.z, 0]);
  if (s.id !== ID.air && s.y < G && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => dunia.ambil(s.x + a, s.y, s.z + b) === ID.air)) daftar[0][3] = ID.air; // galian di tepi air langsung tergenang
  dunia.ubah(daftar);
  serpih(s.x + 0.5, s.y + 0.5, s.z + 0.5);
  suara.main('hancur');
  pandu('hancur');
  return true;
}
function bukaPintu(x, y, z) {
  const id = dunia.ambil(x, y, z), p = DEF[id]?.pintu;
  if (!p) return;
  const by = y - p.atas, d = p.buka ? -8 : 8;
  dunia.ubah([[x, by, z, dunia.ambil(x, by, z) + d], [x, by + 1, z, dunia.ambil(x, by + 1, z) + d]].filter(([a, b, c]) => DEF[dunia.ambil(a, b, c)]?.pintu), false);
  suara.main('pintu');
}
const letakBangunan = (s) => { const r = alat.rancangan; return [Math.floor(s.x + 0.5 - r.w / 2), s.n[1] > 0 ? s.y : Math.max(1, s.y), Math.floor(s.z + 0.5 - r.d / 2)]; };
function pasangRancangan(r, [ox, oy, oz]) {
  const d = [];
  for (let y = 0; y < r.h; y++) for (let z = 0; z < r.d; z++) for (let x = 0; x < r.w; x++) { const n = r.baca(x, y, z); if (n) d.push([ox + x, oy + y, oz + z, n === 255 ? 0 : n]); }
  const n = dunia.ubah(d);
  if (oy + r.h > H) kabar('Bagian paling atas terpotong batas langit');
  while (pemain.y < H + 4 && !mobil && dunia.tabrak(pemain.x, pemain.y, pemain.z, pemain.r, pemain.t) != null) pemain.y++; // jangan sampai pemain terkubur
  return n;
}
function kotakDua(a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])]; }
function sudutKotak(s) { const t = alat.aksi === 'isi' ? [s.x + s.n[0], s.y + s.n[1], s.z + s.n[2]] : [s.x, s.y, s.z]; if (alat.a) { t[0] = jepit(t[0], alat.a[0] - 47, alat.a[0] + 47); t[2] = jepit(t[2], alat.a[2] - 47, alat.a[2] + 47); } return t.map((v, i) => jepit(v, i === 1 ? 1 : 0, i === 1 ? H - 1 : S - 1)); }
/** Untuk salin dan hapus: kotak otomatis ditinggikan sampai menutup seluruh bangunan di atasnya. */
function tinggikan(k) {
  if (alat.aksi === 'isi') return k;
  for (let y = k[4] + 1, kosong = 0; y < H && kosong < 3; y++) { let ada = false; for (let z = k[2]; z <= k[5] && !ada; z++) for (let x = k[0]; x <= k[3]; x++) if (dunia.ambil(x, y, z)) { ada = true; break; } if (ada) { k[4] = y; kosong = 0; } else kosong++; }
  return k;
}
function aksiKotak(s) {
  const p = sudutKotak(s);
  if (!alat.a) { alat.a = p; segarkanHud(); suara.main('klik'); return; }
  const k = tinggikan(kotakDua(alat.a, p)), [x0, y0, z0, x1, y1, z1] = k;
  if (alat.aksi === 'salin') {
    const r = new Rancangan(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1);
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) r.s(x - x0, y - y0, z - z0, dunia.ambil(x, y, z) || (y > y0 ? 255 : 0));
    gantiAlat({ j: 'bangunan', dasar: r, r: 0 });
    kabar('Tersalin. Tunjuk tempat barunya');
  } else {
    const d = [], n = alat.aksi === 'isi' ? sabuk[slot] : 0;
    for (let y = y0 + (n ? 0 : dunia.ambil(x0, y0, z0) && y1 > y0 && y0 <= G ? 1 : 0); y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) d.push([x, y, z, n]);
    dunia.ubah(d);
    suara.main(n ? 'bangun' : 'hancur');
    alat.a = null;
    segarkanHud();
  }
}

/** Dipanggil saat cubitan mulai (awal) dan selama ditahan. */
function aksi(s, awal) {
  if (!s) { if (awal) kabar('Terlalu jauh. Mendekat dulu'); return; }
  if (awal) {
    kunciBidang = null;
    if (s.makhluk) {
      if (!pegang()) { if (s.makhluk.jalur) warga.lepasLalin(s.makhluk); warga.buang(s.makhluk); serpih(s.makhluk.x, s.makhluk.y + 0.8, s.makhluk.z); suara.main('hancur'); } else if (s.makhluk.jenis === 'mobil') naikMobil(s.makhluk); else { s.makhluk.vy = 6; s.makhluk.tanah = false; suara.main('lompat'); kabar(s.makhluk.jenis === 'orang' ? `${RUPA[s.makhluk.rupa].nama} melompat menyapa` : 'Dia kaget'); }
      tekan = 'habis';
      return;
    }
    if (alat?.j === 'bangunan') { pasangRancangan(alat.rancangan, letakBangunan(s)); suara.main('bangun'); pandu('bangunan'); tekan = 'habis'; return; }
    if (alat?.j === 'kotak') { aksiKotak(s); tekan = 'habis'; return; }
    if (alat?.j === 'makhluk') { warga.tambah(alat.m.jenis, alat.m.rupa, s.x + s.n[0] + 0.5, s.y + (s.n[1] > 0 ? 1 : 0) + 0.02, s.z + s.n[2] + 0.5, pemain.yaw + Math.PI); dunia.kotor = true; suara.main('pasang'); tekan = 'habis'; return; }
    if (DEF[s.id].pintu && pegang()) { bukaPintu(s.x, s.y, s.z); tekan = 'habis'; return; }
  }
  if (alat || s.makhluk) return;
  // Selama ditahan, tetap di bidang yang sama: menggambar lantai atau tembok, tidak menumpuk ke arah muka
  const sumbu = s.n[0] ? 0 : s.n[1] ? 1 : 2, letak = [s.x, s.y, s.z][sumbu];
  if (kunciBidang && (kunciBidang[0] !== sumbu || kunciBidang[1] !== letak || kunciBidang[2] !== s.n[sumbu])) return;
  const jadi = pegang() ? pasangBlok(s) : hapusBlok(s);
  if (jadi) { kunciBidang ??= [sumbu, letak, s.n[sumbu]]; tAksi = performance.now(); }
}

// ---------- serpihan ----------
const serpihan = [];
function serpih(x, y, z) { for (let i = 0; i < 9; i++) serpihan.push({ x, y, z, a: (Math.random() - 0.5) * 5, b: 2 + Math.random() * 3, c: (Math.random() - 0.5) * 5, t: 0.5, w: ['#8E9496', '#B4B6B1', '#C79A5E'][i % 3] }); if (serpihan.length > 60) serpihan.splice(0, 20); }

// ---------- panduan ----------
const PANDU = [['jalan', 'Angkat tangan kiri setinggi muka untuk jalan. Turunkan untuk berhenti.', () => (padAktif === 'hp' ? 'Geser jempol kiri untuk jalan.' : padAktif === 'kunci' ? 'WASD untuk jalan. Di remote: tombol atas.' : 'Stik kiri untuk jalan.')], ['toleh', 'Sambil tangan kiri terangkat, geser ke kiri atau kanan untuk belok.', () => (padAktif === 'hp' ? 'Geser jempol kanan untuk menoleh.' : padAktif === 'kunci' ? 'Panah kiri dan kanan untuk menoleh.' : 'Stik kanan untuk menoleh.')], ['pasang', 'Buka tangan kanan, tunjuk tanah, lalu cubit jempol dan telunjuk untuk memasang balok.', () => `Arahkan tanda tambah ke tanah, lalu tekan ${namaTombol('pasang')} untuk memasang balok.`], ['hancur', 'Tunjuk Hapus di bawah dan cubit. Lalu cubit balok yang mau dibuang.', () => `Arahkan ke balok, lalu tekan ${namaTombol('hapus')} untuk membuangnya.`], ['bangunan', 'Buka Tas, pilih Rumah, lalu cubit tanah untuk menaruh rumah jadi.', () => `Tekan ${namaTombol('tas')}, pilih Rumah, lalu ${namaTombol('pasang')} untuk menaruhnya.`]];
let langkahPandu = -1, ukurPandu = 0;
function mulaiPandu() { langkahPandu = 0; ukurPandu = 0; tampilPandu(); }
function tampilPandu() { const p = PANDU[langkahPandu]; $('pandu').hidden = !p; if (p) $('pandu-teks').textContent = `${langkahPandu + 1} dari ${PANDU.length}. ${padAktif ? p[2]() : p[1]}`; }
function pandu(apa, n = 1) {
  if (PANDU[langkahPandu]?.[0] !== apa || (ukurPandu += n) < 1) return;
  ukurPandu = 0; langkahPandu++;
  suara.main('hebat');
  if (langkahPandu >= PANDU.length) { langkahPandu = -1; simpan.tulis('pandu2', true); kabar('Sudah bisa semua. Selamat membangun!'); }
  tampilPandu();
}
$('b-lewati').onclick = () => { langkahPandu = -1; simpan.tulis('pandu2', true); tampilPandu(); };

// ---------- kursor ----------
const kur = { x: 0.5, y: 0.5, alfa: 0, el: $('kursor'), tuju: null }, gk = kur.el.getContext('2d');
let tekan = null; // null, 'main', 'habis' (tunggu dilepas dulu)
function cariTombol(x, y) {
  const px = x * innerWidth, py = y * innerHeight, langsung = document.elementFromPoint(px, py)?.closest('button:not(:disabled)');
  if (langsung) return langsung;
  let hasil = null, min = Math.min(innerWidth, innerHeight) * (layar === 'main' ? 0.02 : 0.05);
  for (const b of document.querySelectorAll('.layar.aktif button:not(:disabled), #hud:not([hidden]) button:not(:disabled)')) {
    const r = b.getBoundingClientRect();
    if (!r.width) continue;
    const d = Math.hypot(jepit(px, r.left, r.right) - px, jepit(py, r.top, r.bottom) - py);
    if (d < min) { min = d; hasil = b; }
  }
  return hasil;
}
let bentukLalu = '';
function gambarKursor(h, dt) {
  kur.alfa += ((h ? 1 : 0) - kur.alfa) * Math.min(1, dt * 12);
  kur.el.style.opacity = kur.alfa.toFixed(2);
  if (!h) return;
  kur.el.style.transform = `translate3d(${(kur.x * innerWidth).toFixed(1)}px,${(kur.y * innerHeight).toFixed(1)}px,0)`;
  const sidik = h.b + h.p[12] + h.p[4] + h.p[20];
  if (sidik === bentukLalu) return;
  bentukLalu = sidik;
  gk.clearRect(0, 0, 220, 220);
  gk.lineJoin = gk.lineCap = 'round';
  const u = 40, ox = 110, oy = 110;
  for (const [w, t] of [['#12302F', 19], [h.b === 'cubit' ? '#F5A623' : h.b === 'kepal' ? '#6FC3B8' : '#FFF3D6', 11]]) { gk.strokeStyle = w; gk.lineWidth = t; for (const j of TULANG) { gk.beginPath(); j.forEach((i, a) => gk[a ? 'lineTo' : 'moveTo'](ox + jepit(h.p[i][0], -2.6, 2.6) * u, oy + jepit(h.p[i][1], -2.6, 2.6) * u)); gk.stroke(); } }
  gk.fillStyle = '#B5452F';
  gk.fillRect(ox - 6, oy - 6, 12, 12);
}

// ---------- gamepad, HP sebagai stik, remote, keyboard ----------
let fokus = null, tArah = 0, arahLalu = '', tombolAksi = null;
function aturPad(s) {
  padAktif = s;
  document.body.dataset.kendali = s ? 'pad' : 'tangan';
  kur.tuju?.classList.remove('dituju');
  kur.tuju = fokus = null;
  kur.el.style.opacity = 0; kur.alfa = 0;
  tekan = 'habis'; stik = seret = null; vStik = [0, 0]; naikTurun = 0;
  $('petunjuk').textContent = s === 'gamepad' ? 'LT pasang   RT hapus\nLB RB ganti balok\nY tas   A lompat   B kembali\nArah: terbang, kamera, batal, putar' : s === 'kunci' ? 'Enter pasang   X hapus\nQ R ganti balok   E tas\nWASD jalan   Panah menoleh' : '';
  tampilPandu();
  if (layar === 'jeda') segarkanJeda();
}
const NAMA = { pasang: ['LT (L2)', 'Enter atau OK', 'Pasang'], hapus: ['RT (R2)', 'X', 'Hapus'], tas: ['Y', 'E', 'Tas'] };
const namaTombol = (k) => NAMA[k][padAktif === 'hp' ? 2 : padAktif === 'kunci' ? 1 : 0];
function pilihFokus(b, bunyi) { if (b === fokus && b?.classList.contains('dituju')) return; fokus?.classList.remove('dituju'); fokus = b; b?.classList.add('dituju'); if (b && bunyi) suara.main('arah'); }

function bacaPad(dt) {
  const kini = performance.now(), h = stikku.baca(kini, navigator.getGamepads?.() || []);
  if (h.aktif && kini > padTidur && padAktif !== h.aktif) {
    const baru = !padAktif;
    aturPad(h.aktif);
    suara.bangunkan();
    if (layar === 'sambung') { ke('menu'); return true; }
    if (baru && layar !== 'main') return true;
  }
  if (!padAktif) return false;
  const B = h.baru, main = layar === 'main';
  sasar = null; modeHapus = false;
  if (!main) { vStik = [0, 0]; naikTurun = 0; menuPad(h, B, kini); return true; }
  pilihFokus(null);
  kur.x = kur.y = 0.5;

  const mode = stikku.hp ? 3 : 1;
  putarPandang(h.rx * 2.7 * peka * dt + h.dx * mode * peka, h.ry * 1.7 * peka * dt + h.dy * mode * 0.8 * peka);
  if (B.has(9)) { $('b-jeda').click(); return true; }
  if (B.has(13)) $('b-lihat').click();
  if (mobil) {
    vStik = [h.lx * 1.2, jepit(h.ly - h.b.has(7) + h.b.has(6), -1, 1)];
    if (B.has(1) || B.has(3)) turunMobil();
    return true;
  }
  vStik = [h.lx * 1.25, h.ly * 1.25];
  naikTurun = h.b.has(0) ? 1 : h.b.has(1) && pemain.terbang ? -1 : 0;
  if (B.has(1) && alat) gantiAlat(null);
  if (B.has(12)) $('b-terbang').click();
  if (B.has(14)) $('b-batal').click();
  if (B.has(15) && alat?.j === 'bangunan') putarHantu(1);
  for (const [t, d] of [[4, -1], [5, 1]]) if (B.has(t)) { slot = (slot - 1 + d + sabuk.length - 1) % (sabuk.length - 1) + 1; gantiAlat(null); kabar(DEF[sabuk[slot]]?.label || 'Kosong'); suara.main('arah'); }
  if (B.has(3)) { bukaTas(); return true; }

  modeHapus = h.b.has(7) && !alat;
  sasar = cariSasaran(0.5, 0.5);
  const t = modeHapus ? 7 : 6, tekanBaru = B.has(6) || (B.has(7) && !alat);
  if (tekanBaru) { modeHapus = B.has(7) && !alat; tombolAksi = modeHapus ? 7 : 6; tekan = 'main'; tAksi = kini; aksi(modeHapus ? (sasar = cariSasaran(0.5, 0.5)) : sasar, true); } else if (h.b.has(t) && t === tombolAksi && tekan === 'main') { if (kini - tAksi > 230 && sasar) aksi(sasar, false); } else if (!h.b.has(6) && !h.b.has(7)) tekan = null;
  return true;
}
function menuPad(h, B, kini) {
  const akar = $('l-' + layar), daftar = [...akar.querySelectorAll('button:not(:disabled)')].filter((b) => b.offsetWidth);
  if (!daftar.length) return;
  if (!daftar.includes(fokus)) pilihFokus((layar === 'tas' && akar.querySelector('#tas-kisi button')) || daftar[0]);
  const a = h.arah.join(), jalan = (h.arah[0] || h.arah[1]) && (a !== arahLalu || kini > tArah);
  if (jalan) {
    tArah = kini + (a !== arahLalu ? 380 : 130);
    const lain = daftar.filter((b) => b !== fokus), i = tetangga(fokus.getBoundingClientRect(), lain.map((b) => b.getBoundingClientRect()), ...h.arah);
    if (i >= 0) pilihFokus(lain[i], true);
  }
  arahLalu = a;
  if (layar === 'tas' && (B.has(4) || B.has(5))) { tab = (tab + (B.has(5) ? 1 : -1) + TASTAB.length) % TASTAB.length; hal = 0; isiTas(); suara.main('arah'); return; }
  if (B.has(1) || B.has(9) || (layar === 'tas' && B.has(3))) { if (layar === 'tas') ke('main'); else if (layar === 'jeda') $('b-lanjut').click(); return; }
  if (B.has(0) || B.has(6)) { suara.main('klik'); fokus.click(); }
}
addEventListener('gamepaddisconnected', () => { if (padAktif === 'gamepad') { aturPad(null); kabar('Gamepad terputus'); } });

// ---------- putaran utama ----------
let angkat = false, stik = null, seret = null, vStik = [0, 0], muncul = 0, tadiKanan = false;
const V = new THREE.Vector3(), IND = new THREE.Matrix4(), MT = new THREE.Matrix4();

function bacaTangan(dt) {
  if (bacaPad(dt)) return;
  modeHapus = false;
  const hidup = performance.now() - tTangan < 450;
  const a = hidup ? kn : null, b = hidup ? kr : null, main = layar === 'main';
  // Di menu, tangan mana pun boleh menunjuk
  const h = a || (main ? null : b);
  if (h) {
    const k = kur.alfa < 0.05 || (h.b === 'cubit' && tekan == null) ? 1 : Math.min(1, dt * 24);
    kur.x += (h.x - kur.x) * k; kur.y += (h.y - kur.y) * k;
  }
  muncul = h ? muncul + dt : 0;
  const cubit = h?.b === 'cubit';
  const tombol = h && h.b !== 'kepal' && tekan !== 'main' ? cariTombol(kur.x, kur.y) : null;
  if (tombol !== kur.tuju) { kur.tuju?.classList.remove('dituju'); tombol?.classList.add('dituju'); kur.tuju = tombol; if (tombol) suara.main('arah'); }
  sasar = null;
  if (main && a && !tombol && a.b !== 'kepal' && !mobil) sasar = cariSasaran(kur.x, kur.y);
  if (cubit && tekan == null) {
    if (tombol) { tekan = 'habis'; suara.bangunkan(); suara.main('klik'); tombol.click(); } else if (main && !mobil) { tekan = 'main'; tAksi = performance.now(); aksi(sasar, true); }
  } else if (cubit && tekan === 'main') { if (performance.now() - tAksi > 230 && sasar) aksi(sasar, false); } else if (!cubit) tekan = null;
  gambarKursor(h, dt);
  if (!main) { stik = seret = null; angkat = false; vStik = [0, 0]; return; }

  // Tangan kanan mengepal: seret pandangan
  if (a?.b === 'kepal') {
    if (seret) {
      const dx = (a.tx - seret.x) * 2.7 * peka, dy = (a.ty - seret.y) * 1.7 * peka;
      seret.sx += dx; seret.sy += dy;
      seret.x = a.tx; seret.y = a.ty;
    } else seret = { x: a.tx, y: a.ty, sx: 0, sy: 0 };
    const k = Math.min(1, dt * 16), mx = seret.sx * k, my = seret.sy * k;
    seret.sx -= mx; seret.sy -= my;
    putarPandang(mx, my);
  } else seret = null;
  // Penunjuk di tepi layar: menoleh pelan-pelan
  if (tepiPutar && a && a.b !== 'kepal' && a.b !== 'cubit' && !tombol && muncul > 0.5) {
    const u = (v, m) => { const s = Math.abs(v * 2 - 1); return s > m ? Math.sign(v - 0.5) * ((s - m) / (1 - m)) ** 1.6 : 0; };
    putarPandang(u(kur.x, 0.66) * 2 * peka * dt, u(kur.y, 0.6) * 1.1 * peka * dt);
  }
  // Tangan kiri diangkat: jalan. Digeser ke samping: belok. Diturunkan: berhenti. Mengepal: tongkat halus, bisa mundur.
  if (b && (b.b === 'kepal' || b.b === 'cubit')) {
    stik ??= { x: b.tx, y: b.ty };
    let x = (b.tx - stik.x) / 0.2, y = (b.ty - stik.y) / 0.24;
    const p = Math.hypot(x, y);
    if (p > 1.5) { stik.x += (b.tx - stik.x) * (1 - 1.5 / p); stik.y += (b.ty - stik.y) * (1 - 1.5 / p); x *= 1.5 / p; y *= 1.5 / p; }
    const e = Math.min(p, 1.5), s = e < 0.16 ? 0 : (e - 0.16) / 1.34 / (e || 1);
    vStik = [x * s * 1.5, y * s * 1.5];
    angkat = false;
  } else {
    stik = null;
    const a = angkatTangan(b, angkat);
    angkat = a.jalan;
    if (mobil) vStik = [a.belok * 1.2, -a.maju]; else { vStik = [0, -a.maju]; putarPandang(a.belok * 1.5 * peka * dt, 0); if (a.jalan && !seret && !pemain.terbang) pemain.pitch += (-0.12 - pemain.pitch) * Math.min(1, dt * 1.5); } // sambil jalan, pandangan kembali lurus sendiri
  }
  const st = $('stik'), kiri = b ? jepit(b.tx, 0, 1) : 0.5, tinggi = b ? jepit(b.ty, 0, 1) : 0.8;
  st.className = stik || angkat ? 'pegang' : b ? '' : 'hilang';
  st.querySelector('i').style.transform = `translate(${((kiri - 0.5) * 7).toFixed(2)}rem,${((tinggi - 0.5) * 7).toFixed(2)}rem)`;
  const tulis = !b ? 'Tangan kiri belum kelihatan' : stik ? 'Tongkat jalan' : angkat ? (Math.abs(kiri - 0.5) > BELOK ? 'Belok' : 'Jalan') : 'Angkat untuk jalan';
  if ($('stik-teks').textContent !== tulis) $('stik-teks').textContent = tulis;
  naikTurun = b?.b === 'dua' ? 1 : b?.b === 'satu' ? -1 : 0;
}
let naikTurun = 0;
function putarPandang(dx, dy) {
  if (!dx && !dy) return;
  if (mobil) { putarMobil += dx; return; }
  pemain.yaw -= dx; pemain.pitch = jepit(pemain.pitch - dy, -1.45, 1.45);
  pandu('toleh', Math.abs(dx) * 1.1);
}
let putarMobil = 0;

function gerakPemain(dt) {
  if (mobil) {
    const m = mobil, gas = -vStik[1], setir = vStik[0];
    m.laju = (m.laju || 0) + (gas * (gas > 0 ? 15 : 7) - (m.laju || 0)) * Math.min(1, dt * (gas ? 1.3 : 2.4));
    m.yaw -= jepit(setir, -1.2, 1.2) * dt * 1.7 * jepit(m.laju / 5, -1, 1);
    m.vx = -Math.sin(m.yaw) * m.laju; m.vz = -Math.cos(m.yaw) * m.laju; m.vy = Math.max(-25, m.vy - 24 * dt);
    dunia.gerak(m, dt);
    if (m.mentok) m.laju *= 0.3;
    m.undak = (m.undak || 0) * Math.exp(-dt * 9);
    m.langkah = (m.langkah || 0) + m.laju * dt * 3;
    putarMobil *= Math.exp(-dt * 0.5);
    pemain.yaw += Math.atan2(Math.sin(m.yaw - pemain.yaw), Math.cos(m.yaw - pemain.yaw)) * Math.min(1, dt * 4);
    Object.assign(pemain, { x: m.x, y: m.y, z: m.z });
    if (m.y < -5) turunMobil();
    return;
  }
  const p = pemain, [sx, sy] = vStik, sin = Math.sin(p.yaw), cos = Math.cos(p.yaw), diAir = dunia.ambil(Math.floor(p.x), Math.floor(p.y + 0.6), Math.floor(p.z)) === ID.air;
  const cepat = (p.terbang ? 11 : diAir ? 2.8 : 4.6), ax = (cos * sx + sin * sy) * cepat, az = (-sin * sx + cos * sy) * cepat, k = Math.min(1, dt * 12);
  p.vx += (ax - p.vx) * k; p.vz += (az - p.vz) * k;
  let panjat = false;
  for (const dy of [0.1, 0.9]) if (DEF[dunia.ambil(Math.floor(p.x), Math.floor(p.y + dy), Math.floor(p.z))]?.panjat) panjat = true;
  if (p.terbang) p.vy += ((naikTurun * 8 - sy * Math.sin(p.pitch) * cepat) - p.vy) * k;
  else if (panjat) { p.vy = naikTurun ? naikTurun * 3 : -sy * 3; p.vx *= 0.5; p.vz *= 0.5; } else if (diAir) p.vy += ((naikTurun ? naikTurun * 4 : 1.4) - p.vy) * Math.min(1, dt * 4);
  else { p.vy = Math.max(-38, p.vy - 24 * dt); if (naikTurun > 0 && p.tanah) { p.vy = 8.4; p.tanah = false; suara.main('lompat'); } }
  const x = p.x, z = p.z, udara = !p.tanah;
  dunia.gerak(p, dt);
  if (p.terbang && p.tanah && p.vy <= 0 && naikTurun < 0) { p.terbang = false; segarkanHud(); }
  const pintu = p.mentok?.find((q) => DEF[q[3]]?.pintu && !DEF[q[3]].pintu.buka);
  if (pintu) bukaPintu(pintu[0], pintu[1], pintu[2]);
  if (udara && p.tanah) suara.main('langkah');
  const jarak = Math.hypot(p.x - x, p.z - z), jalan = p.tanah && jarak / dt > 0.4;
  pandu('jalan', jarak / 5);
  p.ayun += ((jalan ? 1 : 0) - p.ayun) * Math.min(1, dt * 9);
  const l = p.langkah;
  p.langkah += jarak * 2.4;
  if (jalan && Math.floor(l / Math.PI) !== Math.floor(p.langkah / Math.PI)) suara.main('langkah');
  p.undak *= Math.exp(-dt * 13);
  if (p.y < -20) Object.assign(p, { y: H, vy: 0 });
}

function aturKamera(t) {
  if (layar === 'main' || layar === 'tas' || layar === 'jeda') {
    const p = pemain, goyang = Math.sin(p.langkah * 2) * 0.035 * p.ayun;
    kam.rotation.set(p.pitch, p.yaw - (mobil ? putarMobil : 0), 0);
    V.set(p.x, p.y + 1.62 + p.undak + goyang, p.z);
    if (mobil) V.y = mobil.y + 2.3 + (mobil.undak || 0);
    warga.dalam = false;
    if (mobil || orangKetiga) {
      const d = new THREE.Vector3(0, 0, 1).applyEuler(kam.rotation), j = mobil ? 7.5 : 4.6, s = dunia.sinar(V, d, j + 0.3);
      V.addScaledVector(d, Math.max(0.3, (s?.t ?? j + 0.3) - 0.3));
      if (mobil) V.y += 0.9;
    }
    kam.position.copy(V);
  } else {
    // Menu: terbang memutar di atas kota
    const a = t * 0.04;
    kam.position.set(128 + Math.sin(a) * 74, 54, 128 + Math.cos(a) * 74);
    kam.rotation.set(-0.36, a, 0);
  }
  kam.updateMatrixWorld();
}

/** Lengan sendiri: dari bawah layar menuju tempat yang ditunjuk. */
function lengan(sisi, h, terang) {
  const r = RUPA[rupa], x = h ? (sisi > 0 ? kur.x : jepit(h.tx, 0, 0.5)) : 0.5 + sisi * 0.3, y = h ? (sisi > 0 ? kur.y : jepit(h.ty, 0.2, 1)) : 1.25;
  const luas = Math.min(kam.aspect, 2), px = sisi * 0.34 * luas + (x - 0.5 - sisi * 0.25) * 0.2, py = -0.52 + (0.6 - y) * 0.16;
  const tuju = V.set((x * 2 - 1) * 1.1 * luas, (1 - y * 2) * 0.95 + 0.1, -1.9), asal = new THREE.Vector3(px, py, -0.42);
  MT.lookAt(asal, tuju, kam.up).setPosition(asal);
  const m = IND.copy(kam.matrixWorld).multiply(MT);
  const maju = h?.b === 'cubit' ? -0.07 : 0;
  kotakkotak.kotak(m, 0, 0, 0.12 + maju, 0.15, 0.15, 0.36, r.baju, terang);
  kotakkotak.kotak(m, 0, 0, -0.17 + maju, 0.135, 0.135, 0.24, r.kulit, terang);
  if (sisi > 0 && genggaman) { genggaman.matrixAutoUpdate = false; const d = DEF[idGenggam], n = d.sambung ? 3 : 1, u = d.pintu ? 0.1 : 0.14; genggaman.matrix.copy(m).multiply(MT.makeRotationY(0.6).setPosition(-0.02, 0.07, -0.36 + maju)).multiply(MT.makeScale(u, u, u)).multiply(MT.makeTranslation(-n / 2, 0, -0.5)); genggaman.matrixWorldNeedsUpdate = true; }
}

function sorotan() {
  garis.visible = false;
  if (hantu) hantu.visible = false;
  if (alat?.j === 'kotak' && alat.a) {
    const p = sasar && !sasar.makhluk ? sudutKotak(sasar) : alat.a, k = kotakDua(alat.a, p);
    if (sasar) tinggikan(k);
    garisPilih.visible = true;
    garisPilih.position.set((k[0] + k[3] + 1) / 2, (k[1] + k[4] + 1) / 2, (k[2] + k[5] + 1) / 2);
    garisPilih.scale.set(k[3] - k[0] + 1.04, k[4] - k[1] + 1.04, k[5] - k[2] + 1.04);
  } else garisPilih.visible = false;
  if (!sasar) return;
  if (sasar.makhluk) { const m = sasar.makhluk, l = m.jenis === 'mobil' ? 2.4 : m.r * 2 + 0.3; garis.visible = true; garis.position.set(m.x, m.y + m.t / 2, m.z); garis.scale.set(l, m.t + 0.1, l); return; }
  if (alat?.j === 'bangunan') { hantu.visible = true; hantu.position.set(...letakBangunan(sasar)); hantu.position.y += 0.02; return; }
  if (!alat && pegang() === ID.air && sasar.n[1] > 0) { garis.visible = true; garis.position.set(sasar.x + 0.5, sasar.y + 1.02, sasar.z + 0.5); garis.scale.set(3, 0.06, 3); return; }
  const taruh = alat ? alat.j === 'makhluk' || alat.aksi === 'isi' : pegang() && !DEF[sasar.id].pintu, n = taruh ? sasar.n : [0, 0, 0];
  garis.visible = true;
  garis.position.set(sasar.x + n[0] + 0.5, sasar.y + n[1] + 0.5, sasar.z + n[2] + 0.5);
  garis.scale.setScalar(taruh ? 0.98 : 1.02);
}

// Kalau berat, turunkan mutu. Naik lagi hanya kalau longgar cukup lama.
let rata = 16, tMutu = 4, longgar = 0, pernahTurun = 9;
function aturMutu(ms, dt) {
  if (document.hidden || layar === 'muat' || ms > 400) { tMutu = 2; return; }
  rata += (ms - rata) * 0.05;
  if ((tMutu -= dt) > 0) return;
  const naik = Math.min(BATAS[mutuPilih], pernahTurun - 1);
  if (rata > 27 && mutu > 0) { pernahTurun = mutu; mutu--; ukur(); tMutu = 2.5; longgar = 0; } else if (rata < 18 && mutu < naik) { if ((longgar += dt) > 5) { mutu++; ukur(); tMutu = 3; longgar = 0; } } else longgar = 0;
}

let lalu = performance.now(), detik = 0;
function bingkai(kini) {
  requestAnimationFrame(bingkai);
  const ms = kini - lalu, dt = jepit(ms / 1000, 0.001, 0.06);
  lalu = kini;
  detik += dt;
  if (!dunia.B) { bacaTangan(dt); return; }
  if (layar !== 'jeda') waktu = jalanWaktu === 'jalan' ? (waktu + dt / 720) % 1 : jalanWaktu === 'siang' ? 0.45 : 0.95;
  siang = jepit(Math.sin((waktu - 0.25) * Math.PI * 2) * 2.2 + 0.45, 0, 1);
  bacaTangan(dt);
  if (layar === 'main') gerakPemain(dt);
  if (layar !== 'jeda' && layar !== 'muat') warga.perbarui(dt, layar === 'menu' ? { x: -99, y: 0, z: -99 } : pemain);
  aturKamera(detik);
  dunia.perbarui(kam.position, siang);
  langit.perbarui(kam.position, waktu, siang);

  const T = kotakkotak, main = layar === 'main' || layar === 'tas' || layar === 'jeda';
  T.mulai();
  warga.gambar(T, kam.position, dunia.jarak, 1 - siang);
  IND.identity();
  for (const a of awan) T.kotak(IND, ((a[0] + detik * 1.2 + 100) % 460) - 100, a[1], a[2], a[3], a[4], a[5], '#FFFFFF', 1);
  for (let i = serpihan.length - 1; i >= 0; i--) { const s = serpihan[i]; s.t -= dt; if (s.t <= 0) { serpihan.splice(i, 1); continue; } s.b -= 16 * dt; s.x += s.a * dt; s.y += s.b * dt; s.z += s.c * dt; T.kotak(IND, s.x, s.y, s.z, 0.13, 0.13, 0.13, s.w, 1); }
  if (genggaman) genggaman.visible = main && !orangKetiga && !mobil && layar === 'main';
  if (main && layar === 'main') {
    const hidup = performance.now() - tTangan < 450, sudut = (h) => (hidup && h ? 0.5 + (1 - h.ty) * 2 : null);
    if (mobil) { if (mobil.rupa === 'pikap') gambarOrang(T, RUPA[rupa], { x: mobil.x, y: mobil.y + 0.2, z: mobil.z, yaw: mobil.yaw, duduk: true, skala: 0.8 }); } else if (orangKetiga) gambarOrang(T, RUPA[rupa], { x: pemain.x, y: pemain.y + pemain.undak, z: pemain.z, yaw: pemain.yaw, langkah: pemain.langkah, ayun: pemain.ayun, kiri: sudut(kr), kanan: sudut(kn), angguk: pemain.pitch * 0.6 });
    else { lengan(1, padAktif ? { b: tekan ? 'cubit' : 'buka' } : hidup ? kn : null, 1); lengan(-1, hidup && !padAktif ? kr : null, 1); }
  }
  if (layar === 'menu') { // karakter berdiri di depan kamera menu
    MT.makeRotationY(Math.PI - 0.35 + Math.sin(detik * 0.8) * 0.25).setPosition(1.15 * Math.min(kam.aspect, 1.8), -1.05, -4);
    IND.copy(kam.matrixWorld).multiply(MT);
    gambarOrang(T, RUPA[rupa], { x: 0, y: 0, z: 0, yaw: 0, langkah: 0, kanan: 2.6 + Math.sin(detik * 5) * 0.25, kiri: Math.sin(detik * 1.5) * 0.1 }, 1, IND.clone());
  }
  T.selesai();
  if (layar === 'main') sorotan(); else { garis.visible = garisPilih.visible = false; if (hantu) hantu.visible = false; }

  if (antreIkon.length && (layar === 'tas' || layar === 'main')) lukisIkon();
  R.setClearColor(0x000000, 1);
  R.clear();
  R.render(adegan, kam);

  if (tKabar && kini > tKabar) { tKabar = 0; $('kabar').classList.remove('ada'); }
  const diam = performance.now() - tTangan, putus = $('putus'), pesan = padAktif ? '' : layar !== 'sambung' && sumber && !terhubung ? 'Kamera terputus. Buka lagi halaman kamera di HP atau iPad.' : layar !== 'sambung' && layar !== 'muat' && (diam > 2500 || (!kn && !kr)) ? 'Tangan tidak kelihatan. Angkat setinggi dada di depan kamera.' : '';
  if (putus.textContent !== pesan) { putus.textContent = pesan; putus.hidden = !pesan; }
  if ((tSimpan += dt) > 25) { tSimpan = 0; if (layar === 'main' && dunia.kotor) simpanDunia(); }
  aturMutu(ms, dt);
}

if (TANYA.has('uji')) window.__kota = { stikku, pad: () => ({ padAktif, aman: isSecureContext, ada: !!navigator.getGamepads, daftar: [...(navigator.getGamepads?.() || [])].filter(Boolean).map((p) => p.id) }),  terima, dunia, pemain, warga, kam, R, info: () => ({ layar, mutu, rata, alat: alat?.j, slot, sabuk, mobil: !!mobil, langkahPandu, sasar }), waktu: (v) => { waktu = v; }, setMutu: (v) => { mutu = v; ukur(); } };
ke('sambung');
siapMain = null;
dunia.buat('kota');
requestAnimationFrame(bingkai);
