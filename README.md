# Studio AI Mang Awi — React + Tailwind + PHP/MySQL

Studio AI pribadi Mang Awi, desain elegan premium (gelap + aksen emas), fitur/alur:
landing, login username/password (daftar sendiri), dashboard: **Buat** (Buat Foto /
Image to Video / Motion Control), **Library**, **Kelola Akun Provider**, **Beli Token**
(info saja — **tanpa pembayaran QRIS/checkout**), **Chat CS**, **Notifikasi**.

Generate memakai **API key resmi milik pengguna sendiri** (Kie.ai utama, Emix, fal.ai),
auto-pilih key aktif dengan saldo terbesar. FreeBeat/Weavy hanya tampil sebagai info
nonaktif — tidak ada token sesi / panen kredit gratis.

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
- Adapter Emix: key bisa disimpan, tapi generate Emix belum terverifikasi live
  (pesan jelas ditampilkan). Jalur aktif: Kie.ai + fal.ai.
- Cek saldo provider best-effort (endpoint saldo bisa berubah); saldo belum dicek
  tetap bisa generate, urutan auto-pilih memakai saldo terakhir yang diketahui.
- Nama model Kie.ai ada di `src/catalog.js`; bila provider mengganti nama, ubah di sana.
- Estimasi kredit di kartu model bisa berubah mengikuti pricing provider.
