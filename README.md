# 4Rah Tracker

Aplikasi pemantau latihan 14 hari — Program Strong Tanpa Obat (4Rah).

- Frontend statis (HTML/CSS/JS vanilla) untuk GitHub Pages
- Backend: Google Apps Script sebagai REST API (berkas `Kode.gs`, dipasang terpisah)
- Konfigurasi: `js/config.js` → isi `GAS_URL`

Langkah lengkap: lihat `PANDUAN-INSTALASI.md`.

```
index.html
css/style.css
js/config.js   ← URL backend
js/api.js      ← komunikasi ke GAS
js/ui.js       ← ikon, toast, sheet, grafik
js/timer.js    ← timer otot PC & istirahat set
js/peserta.js  ← halaman peserta
js/admin.js    ← halaman admin
js/app.js      ← router & halaman masuk/daftar
```
