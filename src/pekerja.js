import { IntiPelacak } from './inti.js';

const inti = new IntiPelacak();
self.onmessage = async ({ data }) => {
  if (data.t === 'siap') {
    try {
      await inti.siapkan((v) => self.postMessage({ t: 'maju', v }), self.location.origin);
      self.postMessage({ t: 'siap' });
    } catch (e) { self.postMessage({ t: 'gagal', pesan: String(e?.message || e) }); }
    return;
  }
  let hasil = null, galat = null;
  try { hasil = inti.proses(data.jenis, data.gambar); } catch (e) { galat = String(e?.message || e); }
  data.gambar.close();
  self.postMessage({ t: 'hasil', hasil, galat });
};
