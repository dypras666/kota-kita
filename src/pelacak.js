// Membuka kamera, menjalankan pengenal badan dan tangan, lalu mengeluarkan dua tangan siap pakai.
import { DuaTangan } from './tangan.js';

const GALAT = {
  NotAllowedError: 'Izin kamera ditolak. Izinkan kamera untuk alamat ini di pengaturan browser, lalu coba lagi.',
  NotFoundError: 'Tidak ada kamera di perangkat ini. Pakai HP atau iPad.',
  NotReadableError: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.',
  tidakAman: 'Browser hanya memberi izin kamera lewat alamat https. Pindai ulang kode QR di layar game.',
};
export const pesanGalat = (e) => GALAT[e?.name] || GALAT[e?.message] || `Kamera tidak bisa dibuka (${e?.message || e}).`;

class Mesin {
  async siapkan(maju) {
    try { await this.#lewatWorker(maju); } catch (e) {
      console.warn('Worker tidak bisa dipakai, pindah ke halaman utama:', e.message);
      this.w?.terminate();
      this.w = null;
      const { IntiPelacak } = await import('./inti.js');
      this.inti = new IntiPelacak();
      await this.inti.siapkan(maju, location.origin);
    }
  }
  #lewatWorker(maju) {
    return new Promise((ok, gagal) => {
      const w = this.w = new Worker('/dist/pekerja.js', { type: 'module' });
      w.onerror = (e) => gagal(new Error(e.message || 'worker gagal'));
      w.onmessage = ({ data }) => {
        if (data.t === 'maju') maju(data.v);
        else if (data.t === 'siap') ok();
        else if (data.t === 'gagal') gagal(new Error(data.pesan));
        else { this.tunggu?.(data); this.tunggu = null; }
      };
      w.postMessage({ t: 'siap' });
    });
  }
  async proses(jenis, gambar) {
    if (this.inti) { const h = this.inti.proses(jenis, gambar); gambar.close(); return h; }
    const d = await new Promise((ok) => { this.tunggu = ok; this.w.postMessage({ t: 'proses', jenis, gambar }, [gambar]); });
    if (d.galat) throw new Error(d.galat);
    return d.hasil;
  }
}

export class Pelacak {
  /** pada: { tangan({n, k}, deteksi mentah), maju(0..1) } */
  constructor(pada) {
    this.pada = pada;
    this.dua = new DuaTangan();
    this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, autoplay: true });
    this.hitung = 0;
    this.potongan = null;
    this.kosong = 0;
  }

  async mulai() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('tidakAman');
    this.aliran = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    this.video.srcObject = this.aliran;
    await this.video.play();
    this.mesin = new Mesin();
    await this.mesin.siapkan((v) => this.pada.maju?.(v));
    this.jalan = true;
    this.#putar();
  }
  berhenti() {
    this.jalan = false;
    this.aliran?.getTracks().forEach((t) => t.stop());
    this.mesin?.w?.terminate();
  }

  async #putar() {
    const tunggu = () => new Promise((ok) => {
      if (this.video.requestVideoFrameCallback) {
        const jaga = setTimeout(ok, 250);
        this.video.requestVideoFrameCallback(() => { clearTimeout(jaga); ok(); });
      } else requestAnimationFrame(ok);
    });
    let galat = 0;
    while (this.jalan) {
      await tunggu();
      if (!this.jalan || this.video.readyState < 2 || !this.video.videoWidth) continue;
      try { await this.#satu(); galat = 0; } catch (e) {
        if (++galat === 1) console.warn('Pengenal gerak:', e.message);
        await new Promise((ok) => setTimeout(ok, 100));
      }
    }
  }

  async #satu() {
    const { videoWidth: W, videoHeight: H } = this.video, aspek = W / H, n = this.hitung++;
    // Badan cukup sesekali: hanya untuk tahu letak bahu, supaya jangkauan tangan pas dari jarak berapa pun
    if (n % 12 === 0 || (!this.adaBadan && n % 4 === 0)) {
      const sisi = 384 * Math.max(1, aspek);
      const titik = await this.mesin.proses('badan', await createImageBitmap(this.video, { resizeWidth: Math.round(sisi), resizeHeight: Math.round(sisi / aspek), resizeQuality: 'low' }));
      this.adaBadan = !!titik;
      this.dua.aturBadan(titik, aspek);
      this.#aturPotongan(titik, aspek);
      return;
    }
    const P = this.potongan, t = performance.now() / 1000;
    const gambar = P
      ? await createImageBitmap(this.video, Math.round(P.x * W), Math.round(P.y * H), Math.round(P.w * W), Math.round(P.h * H), { resizeWidth: 512, resizeHeight: 512 })
      : await createImageBitmap(this.video, { resizeWidth: Math.round(aspek > 1 ? 640 : 640 * aspek), resizeHeight: Math.round(aspek > 1 ? 640 / aspek : 640) });
    let D = await this.mesin.proses('tangan', gambar);
    if (P) D = D.map((d) => ({ ...d, p: d.p.map((q) => ({ x: P.x + q.x * P.w, y: P.y + q.y * P.h })) }));
    this.kosong = D.length ? 0 : this.kosong + 1;
    this.pada.tangan(this.dua.isi(D, aspek, t), D);
  }

  /** Pemain yang jauh dari kamera tangannya terlalu kecil, jadi yang diperiksa hanya kotak di sekitar badan atas. */
  #aturPotongan(titik, aspek) {
    if (!titik) { if (this.kosong > 30) this.potongan = null; return; }
    const S = Math.max(Math.hypot((titik[11].x - titik[12].x) * aspek, titik[11].y - titik[12].y), 0.03);
    let h = S * 3.9;
    if (h > 0.9 || h / aspek > 0.95) { this.potongan = null; return; }
    h = Math.max(h, 0.2);
    const w = h / aspek, x = (titik[11].x + titik[12].x) / 2, y = (titik[11].y + titik[12].y) / 2, P = this.potongan;
    if (P && Math.abs(x - P.x - P.w / 2) < P.w * 0.1 && Math.abs(y - P.y - P.h / 2) < P.h * 0.12 && Math.abs(P.h / h - 1) < 0.2) return;
    this.potongan = { x: Math.min(1 - w, Math.max(0, x - w / 2)), y: Math.min(1 - h, Math.max(0, y - h / 2)), w, h };
  }
}

export const TULANG = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
/** Cermin di layar HP: gambar kamera dan rangka tangan. */
export function gambarCermin(cv, video, D) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.fillStyle = '#12302F';
  g.fillRect(0, 0, W, H);
  if (!video?.videoWidth) return;
  const aspek = video.videoWidth / video.videoHeight, k = Math.min(W / aspek, H), lw = k * aspek, ox = (W - lw) / 2, oy = (H - k) / 2;
  g.save();
  g.translate(W, 0);
  g.scale(-1, 1);
  g.drawImage(video, ox, oy, lw, k);
  g.restore();
  g.lineCap = g.lineJoin = 'round';
  for (const d of D || []) for (const [warna, tebal] of [['#12302F', k / 60], ['#F5A623', k / 110]]) {
    g.strokeStyle = warna;
    g.lineWidth = tebal;
    for (const j of TULANG) { g.beginPath(); j.forEach((i, a) => g[a ? 'lineTo' : 'moveTo'](ox + (1 - d.p[i].x) * lw, oy + d.p[i].y * k)); g.stroke(); }
  }
}
