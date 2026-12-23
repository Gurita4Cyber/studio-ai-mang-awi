# Studio AI Mang Awi — Pribadi (ala Clarisa AI)

Web studio AI khusus Mang Awi, cara kerja sama seperti Clarisa AI:
**1 Pilih model → 2 Upload → 3 Generate**, dengan 3 jalur:

- **🖼️ Buat Foto** — Nano Banana 2, Nano Banana Pro, GPT Image 2 (prompt ± foto referensi)
- **🎬 Image-to-Video** — Kling 2.6/3.0 Pro, Veo 3.1 Fast via Kie.ai; cadangan Seedance/Kling 2.1/Wan 2.2 via fal.ai
- **🕺 Motion Control** — Kling 2.6/3.0 Motion Control (foto karakter + video gerakan 3–30 dtk)

Fitur: kartu model + badge + estimasi kredit, upload foto/video, prompt maks 2500 karakter + tombol **Perbaiki prompt**, pill rasio/resolusi/durasi/orientasi/suara, baris biaya live, **Library** per user (preview, download, generate ulang, hapus, filter jalur), login user lokal.

**Tanpa pembayaran/member, jangan dipublish publik.** Yang membayar generate adalah kredit Kie.ai / saldo fal.ai milikmu sendiri. Studio ini **tidak** memakai panen kredit gratis multi-akun atau token sesi orang lain seperti token murah Clarisa — hanya API key resmi milikmu.

## Cara menjalankan

```bash
cd ~/workspace/studio-ai-mangawi
python3 -m http.server 8000
```

Lalu buka http://localhost:8000 (atau `npx serve -l 8000`).

## Login user (lokal)

- Tab **Daftar** buat akun pertama, berikutnya **Masuk**. Sesi tersimpan sampai **Keluar**.
- Akun, API key, dan Library **terpisah per nama pengguna**, tersimpan di `localStorage` browser ini saja.
- Password disimpan sebagai hash SHA-256 + salt (WebCrypto), bukan teks asli.
- Tidak ada reset password; lupa = daftar nama baru (library lama tidak bisa dibuka). Jangan pakai password penting yang sama.
- API key versi lama (fal.ai) tetap terbaca sebagai key cadangan; key Kie.ai perlu ditempel sekali.

## Cara dapat API key Kie.ai (utama) + top up

1. Daftar di https://kie.ai
2. Top up kredit: menu **Billing / Pricing** (https://kie.ai/pricing) — pay-as-you-go, 1 kredit ≈ $0,005, kredit tidak kedaluwarsa, task gagal biasanya tidak dicharge. Isi secukupnya dulu buat tes.
3. Buka https://kie.ai/api-key → buat API key → salin.
4. Di studio ini: tempel di kolom **Kie.ai** → **Simpan Kie**.
5. Pilih jalur + model → upload → prompt → **Generate**. Tunggu 1–5 menit, hasil muncul + masuk Library. **Download segera** — URL hasil provider bisa kedaluwarsa ±24 jam.

## Cara dapat API key fal.ai (cadangan)

1. Daftar di https://fal.ai, isi saldo di Dashboard → Billing.
2. Dashboard → **API Keys** → Create key → salin.
3. Tempel di kolom fal.ai studio ini → **Simpan fal**. Hanya dipakai model cadangan Image-to-Video.

## Cara kerja teknis (adapter)

- **Kie.ai**: `POST https://api.kie.ai/api/v1/jobs/createTask` body `{model, input}`, auth `Authorization: Bearer <key>`; polling `GET /api/v1/jobs/recordInfo?taskId=...` sampai `data.state` = `success`/`fail`; URL hasil dari `data.resultJson` → `resultUrls[]`; `creditsConsumed` ditampilkan bila ada.
- **Upload file Kie**: `POST https://kieai.redpandaai.co/api/file-stream-upload` (multipart `file`, `uploadPath`, `fileName`) → `data.downloadUrl`. File upload dihapus provider ±24 jam.
- **fal.ai**: `POST https://queue.fal.run/<endpoint>`, polling `status_url`/`response_url` (skema per model: Wan pakai `num_frames`, lainnya `duration`).
- Nama model Kie (mis. `kling-2.6/motion-control`, `nano-banana-pro`) ada di konstanta `CATALOG` di `index.html`. Kalau provider mengganti nama / error 404, cek docs.kie.ai lalu ubah field `kie`/`fal` di sana. Model bertanda "(cek nama model)" belum terverifikasi live.
- Estimasi kredit di kartu model mengikuti riset Clarisa/pricing publik dan bisa berubah; angka persisnya ada di dashboard provider.

## ⚠️ Peringatan biaya & keamanan

- Setiap Generate **memotong kredit/saldo kamu** (video jauh lebih mahal dari foto; Motion Control dihitung per detik). Cek harga terbaru sebelum generate banyak.
- Jangan bagikan API key — orang lain bisa menghabiskan kreditmu. Bocor = hapus key di dashboard provider, buat baru.
- Key tersimpan di browser ini; jangan tempel di komputer bersama, dan jangan hosting web ini publik dengan key kamu.
- Foto Motion Control harus jelas kepala–bahu–badan; video gerakan 3–30 detik, maks 100 MB.

## File

- `index.html` — seluruh aplikasi (satu file, tanpa build).
- `README.md` — panduan ini.
