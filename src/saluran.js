// Sambungan layar <-> kamera lewat server lokal. Hanya titik gerakan yang lewat, video tidak pernah dikirim.
const alamat = (kode, peran, id) => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?ruang=${kode}&peran=${peran}&id=${id}`;
export const kodeBaru = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');

export class SaluranLayar {
  constructor(kode, pada) { this.kode = kode; this.pada = pada; this.id = kodeBaru() + kodeBaru(); this.#sambung(); }
  #sambung() {
    if (this.tutup) return;
    const ws = this.ws = new WebSocket(alamat(this.kode, 'layar', this.id));
    ws.onopen = () => { if (this.terakhir) ws.send(this.terakhir); };
    ws.onmessage = (e) => { try { this.pada(JSON.parse(e.data)); } catch { /* pesan rusak diabaikan */ } };
    ws.onclose = () => setTimeout(() => this.#sambung(), 1000);
  }
  /** Perintah terakhir disimpan server, jadi HP yang baru masuk langsung tahu mode sekarang. */
  perintah(p) { this.terakhir = JSON.stringify(p); if (this.ws.readyState === 1) this.ws.send(this.terakhir); }
  akhiri() { this.tutup = true; this.ws.close(); }
}

export class SaluranKamera {
  constructor(kode, { pesan, status }) {
    this.kode = kode; this.pesan = pesan; this.status = status; this.id = kodeBaru() + kodeBaru(); this.antre = new Map(); this.gagal = 0;
    this.#sambung();
  }
  #sambung() {
    if (this.tutup) return;
    let pernah = false;
    const ws = this.ws = new WebSocket(alamat(this.kode, 'kamera', this.id));
    const jaga = setTimeout(() => ws.readyState !== 1 && ws.close(), 2500);
    ws.onopen = () => { pernah = true; this.gagal = 0; clearTimeout(jaga); this.status(true); };
    ws.onmessage = (e) => this.#terima(e.data);
    ws.onclose = () => {
      clearTimeout(jaga);
      if (this.tutup) return;
      if (!pernah && ++this.gagal >= 2) { this.lewatPost = true; this.#putarPost(); return; }
      this.status(false);
      setTimeout(() => this.#sambung(), 800);
    };
  }
  #terima(teks) { try { this.pesan(JSON.parse(teks)); } catch { /* abaikan */ } }
  /** Per jenis pesan hanya yang terbaru yang dikirim, supaya tidak pernah menumpuk. */
  kirim(p) {
    if (this.lewatPost) { this.antre.set(p.t, p); return; }
    if (this.ws.readyState === 1 && this.ws.bufferedAmount < 8192) this.ws.send(JSON.stringify(p));
  }
  async #putarPost() {
    while (!this.tutup) {
      const awal = performance.now();
      const isi = [...this.antre.values()].map((p) => JSON.stringify(p)).join('\n');
      this.antre.clear();
      try {
        const r = await fetch(`/api/kirim?ruang=${this.kode}&id=${this.id}`, { method: 'POST', body: isi });
        this.status(r.headers.get('x-layar') !== '0');
        const balas = await r.text();
        if (balas) this.#terima(balas);
      } catch { this.status(false); await new Promise((ok) => setTimeout(ok, 700)); }
      await new Promise((ok) => setTimeout(ok, Math.max(0, 28 - (performance.now() - awal))));
    }
  }
  akhiri() { this.tutup = true; this.ws?.close(); }
}
