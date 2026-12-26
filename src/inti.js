// Pembungkus MediaPipe. Dipakai di worker, atau langsung di halaman kalau worker tidak bisa jalan.
import { FilesetResolver, PoseLandmarker, HandLandmarker } from '@mediapipe/tasks-vision';

const MODEL = 'https://storage.googleapis.com/mediapipe-models/';
const BERKAS = {
  badan: MODEL + 'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  tangan: MODEL + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
};

// Metrik pemakaian MediaPipe tidak perlu keluar dari rumah. CSP server juga memblokirnya.
const ambilAsli = globalThis.fetch.bind(globalThis);
globalThis.fetch = (u, o) => (String(u?.url ?? u).includes('odml.pa.googleapis.com') ? Promise.resolve(new Response(null, { status: 204 })) : ambilAsli(u, o));

async function unduh(url, maju) {
  const simpanan = globalThis.caches ? await caches.open('kotakita-model-1').catch(() => null) : null;
  const ada = await simpanan?.match(url);
  if (ada) { maju(1); return new Uint8Array(await ada.arrayBuffer()); }
  const r = await ambilAsli(url);
  if (!r.ok) throw new Error('Model gagal diunduh: ' + r.status);
  const total = Number(r.headers.get('content-length')) || 7e6;
  const potong = [];
  let n = 0;
  for (const baca = r.body.getReader(); ;) {
    const { done, value } = await baca.read();
    if (done) break;
    potong.push(value);
    n += value.length;
    maju(Math.min(0.99, n / total));
  }
  const isi = new Uint8Array(n);
  let i = 0;
  for (const p of potong) { isi.set(p, i); i += p.length; }
  simpanan?.put(url, new Response(isi)).catch(() => {});
  maju(1);
  return isi;
}

export class IntiPelacak {
  async siapkan(maju, asal) {
    const p = { badan: 0, tangan: 0 };
    const lapor = (k) => (v) => { p[k] = v; maju((p.badan * 5.8 + p.tangan * 7.8) / 13.6); };
    const diWorker = typeof document === 'undefined';
    const [fs, badan, tangan, contoh] = await Promise.all([
      FilesetResolver.forVisionTasks(asal + '/mp', diWorker), unduh(BERKAS.badan, lapor('badan')), unduh(BERKAS.tangan, lapor('tangan')),
      ambilAsli(asal + '/pemanas.jpg').then((r) => r.blob())]);
    // MediaPipe menghapus ModuleFactory setiap selesai membuat satu pengenal, padahal modul ES hanya
    // dijalankan sekali. Tanpa dipasang ulang, pengenal kedua gagal dengan "ModuleFactory not set".
    const pabrik = diWorker ? (await import(fs.wasmLoaderPath)).default : null;
    const buat = async (Kelas, isi, opsi) => {
      for (const delegate of ['GPU', 'CPU']) {
        try {
          if (pabrik) globalThis.ModuleFactory = pabrik;
          const k = await Kelas.createFromOptions(fs, { baseOptions: { modelAssetBuffer: isi.slice(), delegate }, runningMode: 'VIDEO', ...opsi });
          // Pengenalan pertama mengompilasi shader GPU dan bisa makan belasan detik. Lakukan sekarang,
          // pakai gambar yang ada orang dan tangannya, supaya menu langsung responsif.
          const gambar = await createImageBitmap(contoh);
          k.detectForVideo(gambar, 1).close?.();
          gambar.close();
          return k;
        } catch (e) { if (delegate === 'CPU') throw e; }
      }
    };
    this.badan = await buat(PoseLandmarker, badan, { numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
    this.tangan = await buat(HandLandmarker, tangan, { numHands: 2, minHandDetectionConfidence: 0.45, minHandPresenceConfidence: 0.45, minTrackingConfidence: 0.45 });
    this.cap = 1;
  }

  /**
   * Orang yang duduk dekat kamera kadang terbaca dengan bahu selebar kepala, dan pelacaknya betah di situ berdetik-detik.
   * Bahu normal 2,5 sampai 3,3 kali jarak telinga. Kalau jauh di bawah itu, satu gambar kosong memaksanya mencari dari awal.
   */
  #lepaskanNyangkut(titik, gambar) {
    const lebar = (a, b) => Math.hypot((titik[a].x - titik[b].x) * gambar.width / gambar.height, titik[a].y - titik[b].y);
    const nyangkut = !!titik && Math.min(titik[7].visibility, titik[8].visibility) > 0.6 && lebar(11, 12) < lebar(7, 8) * 1.7;
    this.nyangkut = nyangkut ? (this.nyangkut || 0) + 1 : 0;
    const bolehUlang = this.cap - (this.capUlang ?? -9999) > 1500;
    if (this.nyangkut < 4 || !bolehUlang) return;
    this.nyangkut = 0;
    this.capUlang = this.cap;
    const kosong = new OffscreenCanvas(gambar.width, gambar.height);
    kosong.getContext('2d').fillRect(0, 0, 1, 1);
    this.badan.detectForVideo(kosong, ++this.cap).close?.();
  }

  proses(jenis, gambar) {
    this.cap = Math.max(this.cap + 1, Math.round(performance.now()));
    const h = this[jenis].detectForVideo(gambar, this.cap);
    const rapi = (d) => d.map((p) => ({ x: p.x, y: p.y, visibility: p.visibility }));
    const hasil = jenis === 'badan' ? (h.landmarks[0] ? rapi(h.landmarks[0]) : null)
      : h.landmarks.map((p, i) => ({ p: rapi(p), w: h.worldLandmarks[i].map((q) => [q.x, q.y, q.z]), sisi: (h.handedness ?? h.handednesses)?.[i]?.[0]?.categoryName || '' }));
    h.close?.();
    if (jenis === 'badan' && typeof OffscreenCanvas !== 'undefined') this.#lepaskanNyangkut(hasil, gambar);
    return hasil;
  }
}
