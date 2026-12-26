# Kota Kita

Game bangun kota dari balok, dikendalikan penuh dengan dua tangan. HP atau iPad jadi kamera, gambarnya di Android TV.

## Menjalankan

Butuh Node.js 20 ke atas.

```bash
npm install
npm start
```

1. Di browser TV, buka alamat **Browser TV** yang muncul di terminal (`http://IP-LAPTOP:3200/tv`).
2. Pindai kode QR di TV dengan HP atau iPad. Semua harus satu Wi-Fi.
3. Kalau muncul peringatan keamanan, pilih **Lanjutan**, lalu **Buka situs**. Sertifikatnya dibuat laptop ini sendiri, karena browser hanya mengizinkan kamera lewat https.
4. Tekan **Nyalakan kamera**, sandarkan HP di dekat TV setinggi dada, lalu angkat kedua tangan.

Tanpa TV: buka `http://localhost:3200`, lalu **Pakai kamera perangkat ini**.

## Pilihan kendali

Pilih salah satu, bisa diganti kapan saja. Yang terakhir ditekan yang dipakai; untuk kembali ke tangan buka **Menu**, **Kendali**.

- **Gamepad**: sambungkan ke TV (atau laptop) lewat Bluetooth atau USB, lalu tekan tombol apa saja.
- **HP jadi stik sentuh**: pindai QR di TV, pilih **Pakai HP ini sebagai stik**. Tidak pakai kamera.
- **Tangan**: pindai QR, pilih **Nyalakan kamera**.
- **Keyboard**: WASD jalan, panah menoleh, Enter pasang, X hapus, E tas, Q R ganti balok, spasi lompat, Esc menu.

| Gamepad | Hasil |
| --- | --- |
| Stik kiri / kanan | Jalan / menoleh |
| LT (L2) / RT (R2) | Pasang, buka pintu, naik mobil / hapus |
| LB RB (L1 R1) | Ganti balok, atau ganti halaman di Tas |
| A / B | Lompat atau naik / turun, kembali, keluar mobil |
| Y / Start | Tas / menu |
| Arah atas, bawah, kiri, kanan | Terbang, kamera, batal, putar bangunan |

## Kendali tangan

| Tangan | Gerakan | Hasil |
| --- | --- | --- |
| Kanan | Tunjuk | Menggerakkan penunjuk |
| Kanan | Cubit | Memilih tombol, memasang balok, menghapus, membuka pintu, naik mobil |
| Kanan | Cubit dan tahan | Memasang atau menghapus terus di bidang yang sama |
| Kanan | Kepal lalu tarik | Menoleh |
| Kiri | Angkat setinggi muka | Jalan. Di mobil: gas |
| Kiri | Geser ke samping sambil terangkat | Belok. Paling pinggir: berputar di tempat |
| Kiri | Turunkan | Berhenti |
| Kiri | Kepal lalu geser | Jalan ke segala arah, termasuk mundur |
| Kiri | Dua jari | Lompat, atau naik saat terbang dan memanjat |
| Kiri | Satu jari | Turun saat terbang |

Kidal? Tukar lewat **Menu**, **Tangan penunjuk**.

## Isi

- Tiga dunia: Kota (sudah lengkap), Alam, dan Lahan kosong. Tersimpan otomatis di folder `simpanan/`. Cadangannya ada di `cadangan/`: untuk memulihkan, matikan server, lalu salin berkas `.kota` dari sana ke `simpanan/`.
- Semua balok langsung ada di **Tas**, tidak perlu menambang.
- Bangunan jadi: rumah, masjid, sekolah, rumah sakit, gedung, jalan, taman, dan lainnya, lengkap dengan perabot.
- Air: pilih Air lalu cubit tanah untuk menggali sungai, lubang untuk mengisi kolam, atau sisi tembok untuk air terjun. Danau, sungai, dan air terjun jadi ada di Tas > Taman & jalan.
- Warga, hewan, dan mobil. Mobil bisa dinaiki.
- Tas > Alat: salin bangunan, isi kotak besar, hapus kotak besar. **Batal** mengembalikan sampai 60 langkah.

## Kalau ada masalah

- **TV patah-patah**: Menu, **Gambar**, pilih **paling lancar**. Di TV gambar 3D memang dibatasi, paling tinggi 720p, dan turun sendiri kalau berat.
- **TV bilang WebGL 2 tidak didukung**: pakai browser lain di TV, misalnya TV Bro, atau sambungkan laptop dengan HDMI.
- **Layar TV mati atau muncul screensaver**: matikan screensaver di pengaturan TV. Main dengan tangan tidak dihitung sebagai menekan remote.
- **Tidak ada suara di TV**: tekan OK di remote sekali.
- **HP tidak bisa membuka alamat**: cek Wi-Fi sama, dan izinkan Node di firewall laptop.
- **Tangan sering hilang**: nyalakan lampu, dan jangan membelakangi jendela.
- **Port dipakai**: `PORT=3300 PORT_AMAN=3743 npm start`

## Privasi

Video diolah di HP dan tidak dikirim. Yang lewat ke TV hanya letak tangan. Internet hanya dipakai sekali untuk mengunduh pengenal tangan dari Google.

## Untuk pengembang

| Berkas | Isi |
| --- | --- |
| `src/blok.js`, `src/tekstur.js` | Daftar balok dan lukisan teksturnya |
| `src/bangunan.js` | Bangunan jadi. Tambah satu fungsi dan satu baris di `BANGUNAN` |
| `src/pembuat.js` | Tata kota dan dunia awal |
| `src/pekerja-dunia.js`, `src/cahaya.js`, `src/jala.js` | Cahaya dan jala, di Web Worker |
| `src/tangan.js`, `src/pelacak.js` | Titik tangan jadi kendali |
| `src/stik.js`, `src/stik-hp.js` | Gamepad, keyboard, dan HP sebagai stik |
| `src/makhluk.js` | Warga, hewan, mobil, lalu lintas |
| `src/layar.js` | Permainan dan menu |

`npm test` menjalankan tes. Tambahkan `?uji=1` di alamat untuk mengirim tangan buatan lewat `__kota.terima()`, dan jalankan server tes dengan `SIMPANAN=/folder/lain` supaya dunia asli tidak tersentuh. Urutan balok di `blok.js` ikut tersimpan di berkas dunia, jadi balok baru ditambahkan di paling akhir.

## Lisensi

[MIT](LICENSE)
