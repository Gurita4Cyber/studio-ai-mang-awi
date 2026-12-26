// Konten landing yang bisa diubah superadmin lewat menu Administrator.
// Nilai di sini adalah fallback default bila API konten kosong/belum termigrasi.
export const DEFAULT_CONTENT = {
  hero_badge: 'Buat Foto · Image to Video · Motion Control',
  hero_title: 'Foto diam pun bisa menari, bercerita, dan',
  hero_accent: 'hidup.',
  hero_subcopy: 'Unggah foto karaktermu, tambahkan video gerakan atau satu kalimat prompt, lalu biarkan AI menghidupkannya jadi video vertikal siap posting — langsung dari studio pribadi Mang Awi.',
  hero_cta: 'Mulai Buat Video →',
  hero_video: '', // kosong = hero-motion.mp4 bawaan
  hero_image: '', // kosong = ilustrasi karakter bawaan
  fitur_title: 'Tiga cara',
  fitur_accent: 'berkarya',
  galeri_title: 'Galeri',
  galeri_accent: 'contoh',
  galeri_subcopy: 'Ilustrasi gaya hasil dari tiga jalurnya. Hasil aslimu tersimpan rapi di Library setelah generate.',
  faq_title: 'Sering',
  faq_accent: 'ditanyakan',
  faq_items: [
    { q: 'Bayarnya gimana?', a: 'Studio ini tidak menjual token dan tidak ada pembayaran QRIS. Generate memakai saldo API key resmi milikmu sendiri (Kie.ai, Emix, fal.ai) yang kamu pasang di halaman Kelola.' },
    { q: 'Bisa simpan banyak API key?', a: 'Bisa. Tiap provider bisa ditambah banyak akun, kredit masing-masing tampil, dan saat generate kamu bisa pilih Auto saldo terbesar atau akun tertentu.' },
    { q: 'Motion Control butuh apa saja?', a: 'Satu foto karakter yang jelas dan satu video gerakan 3–30 detik. Ada indikator loading saat upload, jadi kelihatan sudah terupload atau belum.' },
    { q: 'Hasilnya disimpan di mana?', a: 'Di Library akunmu. Segera download ya, karena URL hasil dari provider bisa kedaluwarsa sekitar 24 jam.' },
  ],
}

// Gabungkan konten dari API di atas default; nilai kosong tidak menimpa default.
export function mergeContent(apiContent) {
  const out = { ...DEFAULT_CONTENT }
  if (!apiContent || typeof apiContent !== 'object') return out
  for (const key of Object.keys(DEFAULT_CONTENT)) {
    const v = apiContent[key]
    if (key === 'faq_items') {
      let items = v
      if (typeof v === 'string') { try { items = JSON.parse(v) } catch { items = null } }
      if (Array.isArray(items) && items.length) {
        const clean = items.filter(i => i && i.q && i.a).map(i => ({ q: String(i.q), a: String(i.a) }))
        if (clean.length) out.faq_items = clean
      }
    } else if (typeof v === 'string' && v.trim() !== '') {
      out[key] = v
    }
  }
  return out
}
