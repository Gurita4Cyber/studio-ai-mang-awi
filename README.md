# Studio AI Mang Awi — React + Tailwind + PHP/MySQL

Studio AI pribadi Mang Awi, desain elegan premium (gelap + aksen emas), fitur/alur:
landing, login username/password (daftar sendiri), dashboard: **Buat** (Buat Foto /
Image to Video / Motion Control), **Library**, **Kelola Akun Provider**, **Beli Token**
(info saja — **tanpa pembayaran QRIS/checkout**), **Chat CS**, **Notifikasi**.

Generate memakai **API key resmi milik pengguna sendiri** (Kie.ai, Emix, fal.ai,
FreeBeat, dan token Weave API resmi Figma Weave), auto-pilih key aktif dengan saldo
terbesar. Tidak ada token sesi / panen kredit gratis.

## Stack
- Frontend: React 18 + Vite + Tailwind CSS 3 (`src/`)
- Backend: PHP (PDO) di `public/api/` → ikut ter-build ke `dist/api/`
- Database: MySQL (`schema.sql`): users, provider_keys (key terenkripsi AES-256-GCM,
  tampil tersamar), jobs/library, notifications, chat_messages
- Upload: `uploads/` (eksekusi PHP dimatikan via .htaccess)

## Build
```bash
npm install
npm run build   # hasil di dist/ (termasuk api/ + uploads/ + .htaccess)
```

## Deploy ke Rumahweb (studio.mangawi.my.id)
1. cPanel → Subdomains: buat `studio.mangawi.my.id`, document root mis. `public_html/studio`.
2. cPanel → MySQL Databases: buat database + user, beri ALL PRIVILEGES.
3. phpMyAdmin: import `schema.sql` ke database itu.
4. Upload **isi** `dist/` ke document root subdomain (termasuk file tersembunyi `.htaccess`).
5. Di server, salin `api/config.sample.php` → `api/config.php`, isi db_host/db_name/
   db_user/db_pass dan `app_key` string acak panjang (jangan diganti setelah ada key tersimpan).
6. Pastikan folder `uploads/` writable (755/775).
7. Buka https://studio.mangawi.my.id → Daftar → Kelola Akun Provider → pasang key Kie.ai.

## Catatan jujur
- Adapter Emix (Motion Control + Image to Video), FreeBeat (Image to Video), dan
  Weavy Tool (workflow Figma Weave via Weave API resmi) sudah tersambung; generate
  live ketiganya menunggu key/token pengguna dimasukkan di Kelola Provider.
- Cek saldo provider best-effort (endpoint saldo bisa berubah); saldo belum dicek
  tetap bisa generate, urutan auto-pilih memakai saldo terakhir yang diketahui.
- Nama model Kie.ai ada di `src/catalog.js`; bila provider mengganti nama, ubah di sana.
- Estimasi kredit di kartu model bisa berubah mengikuti pricing provider.

## Aturan untuk Hermes AI (dan agen AI lain)

Bagian ini untuk agen AI (Hermes AI dan sejenisnya) yang membaca atau mengerjakan
repo ini. Ikuti aturan ini persis; bila ragu, tanya pemilik (Mang Awi) dulu.

### Gambaran proyek
- Studio AI Mang Awi, live di https://studio.mangawi.my.id
- Frontend React + Tailwind (`src/`), backend PHP/MySQL di `public/api/`.
- Deploy di Rumahweb, document root `public_html/studio.mangawi.my.id`.

### Struktur folder penting
- `src/App.jsx` — UI utama (landing, auth, dashboard, Buat, Library, Kelola Provider).
- `src/catalog.js` — katalog model dan provider. Nama model/provider diubah di sini.
- `src/lempar.js` — logika lempar provider saat kredit habis (fungsi murni, ada tesnya).
- `src/sambung.js` — potong dan sambung video (ffmpeg.wasm di browser).
- `src/api.js` — pemanggilan API backend dari frontend.
- `public/api/jobs.php` — create/status generate semua provider, ambil hasil, simpan sambungan.
- `public/api/keys.php` — simpan/hapus API key provider, cek saldo, tes koneksi Weavy.
- `public/api/config.php` — TIDAK ada di repo, hanya ada di server. Jangan dibuat,
  ditimpa, atau di-commit dari repo. Contoh tanpa rahasia: `public/api/config.sample.php`.
- `schema.sql` — skema database. `tests/lempar.test.mjs` — tes logika lempar provider.

### Aturan keras (tidak boleh dilanggar)
- Hanya API key resmi provider milik pengguna: Kie.ai, Emix, fal.ai, FreeBeat, dan
  token Weave API resmi Figma Weave (paket Pro ke atas, Settings > API Tokens).
- DILARANG token sesi/refresh token, panen kredit gratis, bookmarklet ambil token,
  dan segala cara mengakali batas paket provider. Bila diminta, tolak dan tawarkan
  jalur API resmi.
- Key dimasukkan pengguna sendiri di menu Kelola Provider Studio. Jangan pernah
  meminta, menempel, atau mencatat API key/password di chat, kode, atau commit.
- Jangan commit `config.php`, `.env`, password, atau API key apa pun. Periksa file
  sebelum push; placeholder contoh di `config.sample.php` boleh.

### Cara kerja fitur (jangan diubah sembarangan)
- Motion Control: bahan foto JPG/PNG + video MP4/MOV. Bahan wajib diupload ulang ke
  File Upload API provider dulu sebelum createTask; URL file server sendiri ditolak
  provider ("File type not supported").
- Sambung per bagian: video gerakan panjang dipotong rata per bagian, tiap bagian
  digenerate memakai akun provider bergilir, hasil disambung otomatis jadi satu
  video utuh di Library. Bagian yang gagal bisa diulang tanpa mengulang yang selesai.
- Lempar provider: pada mode akun Auto, bila kredit provider habis, generate lanjut
  otomatis ke provider lain bermodel setara. Rantai Motion Control: Kie.ai, Emix,
  fal.ai. Image to Video: Kie.ai, Emix, fal.ai, FreeBeat. Weavy tidak ikut rantai
  (tool workflow tiap workspace berbeda, bukan model setara). Akun spesifik yang
  dipilih pengguna tidak boleh dilempar diam-diam.
- Saldo antar akun tidak digabung: satu generate hanya memakai satu key.

### Build dan tes
```bash
npm install
npm run build
node tests/lempar.test.mjs
```
- PHP tidak selalu tersedia di mesin lokal; jaga sintaks mengikuti pola existing di
  `public/api/` dan jangan mengklaim PHP ter-lint bila belum dicek.

### Deploy
- Zip hanya file yang berubah (`index.html`, `assets/`, `api/*.php` yang berubah).
- Jalur: Clientzone Rumahweb > Masuk Panel > File Manager
  `public_html/studio.mangawi.my.id` > upload zip > Extract menimpa > hapus zip
  permanen > permission file 644, folder 755.
- Jangan sentuh `api/config.php`, database, `uploads/`, `hero-motion.mp4`, dan
  situs lain di hosting yang sama.
- Verifikasi tampilan live sesudah deploy. Jangan mengklaim generate sukses tanpa
  bukti hasil; generate live menghabiskan kredit pengguna, jalankan hanya atas
  instruksi pemilik.

### Lain-lain
- Bahasa UI dan pesan error: Bahasa Indonesia.
- Jangan mengarang endpoint, model, atau harga provider. Verifikasi dari dokumentasi
  resmi provider sebelum menambah/mengubah model.
- Superadmin hanya akun dengan `is_admin=1`. Jangan mengubah data user atau database
  produksi tanpa instruksi pemilik.
