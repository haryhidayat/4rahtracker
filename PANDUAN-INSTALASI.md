# Panduan Instalasi — 4Rah Tracker

Ada **dua bagian** yang dipasang:

| Bagian | Isi | Dipasang di |
|---|---|---|
| **Backend** | `Kode.gs` + `appsscript.json` (berkas terpisah, bukan di dalam ZIP) | Google Apps Script |
| **Frontend** | Isi ZIP `4rah-tracker.zip` (`index.html`, `css/`, `js/`) | GitHub Pages |

Kerjakan **Bagian A dulu**, karena frontend butuh alamat (URL) dari backend.

---

## A. Backend — Google Apps Script

1. Buka **https://script.google.com** → klik **Proyek baru**.
2. Ganti nama proyek (kiri atas) menjadi `4Rah Tracker API`.
3. Di editor, file `Code.gs` → hapus semua isinya → **tempel seluruh isi `Kode.gs`**.
4. Tampilkan file manifest: ikon ⚙️ **Setelan proyek** → centang **"Tampilkan file manifes appsscript.json di editor"**. Kembali ke **Editor**, buka `appsscript.json` → ganti isinya dengan isi `appsscript.json` yang diberikan. Klik 💾 **Simpan**.
5. **Ubah nomor WA admin.** Di `Kode.gs`, cari fungsi `setupAppEnvironment` (paling bawah). Ubah dua baris ini:
   ```js
   const ADMIN_NAMA = 'Admin 4Rah';
   const ADMIN_WA   = '081234567890';   // ← ganti dengan nomor WA Anda
   ```
   Simpan.
6. **Jalankan setup — HANYA SEKALI:**
   - Di dropdown fungsi (atas editor) pilih **`setupAppEnvironment`** → klik **▶ Jalankan**.
   - Muncul "Otorisasi diperlukan" → **Tinjau izin** → pilih akun Google Anda → **Lanjutan** → **Buka 4Rah Tracker API (tidak aman)** → **Izinkan**. (Peringatan ini normal untuk skrip buatan sendiri.)
   - Lihat **Log eksekusi** di bawah: harus muncul `✅ Setup selesai!` beserta link Spreadsheet.
   - Di Google Drive Anda sekarang ada folder **📁 4Rah Tracker** berisi spreadsheet database.
   - Kalau tidak sengaja menjalankan lagi, skrip akan menolak dan tidak membuat duplikat.
7. **Deploy sebagai Web App:**
   - Klik **Terapkan** (kanan atas) → **Deployment baru**.
   - Ikon ⚙️ di samping "Pilih jenis" → **Aplikasi web**.
   - **Jalankan sebagai:** `Saya` · **Yang memiliki akses:** `Siapa saja`.
   - Klik **Terapkan** → **SALIN URL** yang berakhiran `/exec`.

> 🔁 **Kalau nanti mengubah `Kode.gs`:** Terapkan → **Kelola deployment** → ikon ✏️ → Versi: **Versi baru** → Terapkan. URL tetap sama.

---

## B. Frontend — isi URL backend

1. Ekstrak `4rah-tracker.zip`. Hasilnya **satu folder `4rah-tracker`** — di dalamnya langsung terlihat `index.html`, folder `css`, dan folder `js`.
2. Buka `js/config.js` dengan Notepad, ganti baris:
   ```js
   GAS_URL: 'https://script.google.com/macros/s/GANTI_DENGAN_ID_DEPLOYMENT/exec',
   ```
   dengan URL `/exec` yang disalin di langkah A7.
3. (Opsional) Isi `WA_ADMIN: '62812xxxx'` supaya tombol **"Lupa sandi"** dan **"Chat admin"** langsung membuka WhatsApp admin.
4. Simpan.

---

## C. Upload ke GitHub Pages

> ⚠️ **Folder yang di-push adalah folder `4rah-tracker` hasil ekstrak** — yang di dalamnya langsung ada `index.html`. Bukan folder di atasnya, bukan folder `js` atau `css`.
>
> ⚠️ Jangan pakai tombol "Upload files" di web GitHub — struktur folder `css/` dan `js/` bisa rusak. Pakai terminal seperti di bawah.

1. **Pasang Git** (sekali saja): Windows → https://git-scm.com/download/win (pengaturan default). Cek dengan `git --version`.
2. **Identitas Git** (sekali saja):
   ```bash
   git config --global user.name "Nama Anda"
   git config --global user.email "email-akun-github@contoh.com"
   ```
3. **Buat repository** di github.com: tombol **+** → **New repository** → nama misalnya `4rah-tracker` → **Public** → **jangan** centang README → **Create repository**.
4. **Buka terminal di folder `4rah-tracker`.** Di Windows: buka folder itu di File Explorer, klik address bar, ketik `powershell`, Enter.
5. **Pastikan foldernya benar:**
   ```bash
   dir
   ```
   Harus terlihat `index.html`, `css`, `js`. Kalau yang terlihat justru folder `4rah-tracker` lagi, masuk dulu: `cd 4rah-tracker`.
6. **Kirim ke GitHub** (satu per satu):
   ```bash
   git init
   git add .
   git commit -m "Upload pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/4rah-tracker.git
   git push -u origin main
   ```
   Saat diminta **Password**, tempel **Personal Access Token** (bukan sandi akun GitHub). Layar terlihat kosong saat menempel — itu normal, tekan Enter.
   Membuat token: https://github.com/settings/tokens → **Generate new token (classic)** → centang **repo** → Generate → salin `ghp_...`.
7. **Aktifkan Pages:** repo → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch: **main** / **(root)** → **Save**. Centang **Enforce HTTPS**.
8. Tunggu 1–2 menit. Aplikasi tersedia di `https://USERNAME.github.io/4rah-tracker/`.

**Update di kemudian hari** (dari folder yang sama):
```bash
git add .
git commit -m "Perubahan"
git push
```
Kalau tampilan belum berubah: tekan **Ctrl+Shift+R**.

---

## D. Uji coba

1. Buka situs → masuk sebagai **admin**: nomor WA admin dari langkah A5, sandi `1234`. **Segera ganti sandi** di Pengaturan → Akun.
2. Di HP lain / jendela samaran: **Daftar** sebagai peserta.
3. Admin → **Pendaftar** → **ACC**.
4. Peserta masuk (WA + `1234`) → **Mulai Hari 1** → centang gerakan → cek sheet `Log_Latihan` terisi.
5. Tidak ada data / muncul "Gagal terhubung"? Cek `GAS_URL` di `js/config.js`, dan pastikan deployment aksesnya **Siapa saja**. Buka F12 → Console untuk melihat errornya.

**Tip HP:** di Chrome Android buka menu ⋮ → **Tambahkan ke layar utama**, supaya 4Rah Tracker bisa dibuka seperti aplikasi.

---

## Catatan keamanan

Sesuai keputusan, sandi disimpan **tanpa hash** dengan default `1234`. Artinya:
- Siapa pun yang tahu nomor WA peserta bisa masuk selama sandinya belum diganti. Aplikasi menampilkan pengingat "ganti sandi" di Beranda.
- Siapa pun yang bisa membuka spreadsheet bisa membaca sandi. **Jangan bagikan spreadsheet** ke orang lain.
- Setelah 5 kali salah sandi, nomor itu dikunci 15 menit.

## Struktur database (Google Sheets)

| Sheet | Isi |
|---|---|
| `AppConfig` | Catatan ID environment |
| `Users` | Akun peserta & admin |
| `Periode` | Setiap putaran 14 hari per peserta |
| `Log_Latihan` | Satu baris per peserta per hari (centang G1, G2, G3, PC + catatan) |
| `Target_Fase` | Target per fase — bisa diubah di menu Pengaturan |
| `Konten` | Teks panduan gerakan & tips — bisa diubah di menu Pengaturan |

Jangan mengubah nama sheet atau urutan kolom secara manual.
