-- Studio AI Mang Awi — schema MySQL (import via phpMyAdmin)
SET NAMES utf8mb4;
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS provider_keys (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  provider VARCHAR(20) NOT NULL,
  label VARCHAR(100) DEFAULT '',
  api_key_enc TEXT NOT NULL,
  masked_key VARCHAR(60) NOT NULL,
  balance DECIMAL(14,2) NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  last_synced_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_provider (user_id, provider),
  CONSTRAINT fk_keys_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS jobs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  mode VARCHAR(20) NOT NULL,
  model_id VARCHAR(80) NOT NULL,
  provider VARCHAR(20) NOT NULL,
  provider_key_id INT UNSIGNED NULL,
  prompt TEXT,
  params_json TEXT,
  provider_task_id VARCHAR(190) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'processing',
  result_url TEXT NULL,
  error TEXT NULL,
  credits_used DECIMAL(14,2) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_mode (user_id, mode),
  CONSTRAINT fk_jobs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(190) NOT NULL,
  body TEXT,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS chat_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  sender ENUM('user','admin') NOT NULL DEFAULT 'user',
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS site_content (
  kunci VARCHAR(80) NOT NULL PRIMARY KEY,
  nilai MEDIUMTEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT IGNORE INTO site_content (kunci, nilai) VALUES
  ('hero_badge', 'Buat Foto · Image to Video · Motion Control'),
  ('hero_title', 'Foto diam pun bisa menari, bercerita, dan'),
  ('hero_accent', 'hidup.'),
  ('hero_subcopy', 'Unggah foto karaktermu, tambahkan video gerakan atau satu kalimat prompt, lalu biarkan AI menghidupkannya jadi video vertikal siap posting — langsung dari studio pribadi Mang Awi.'),
  ('hero_cta', 'Mulai Buat Video →'),
  ('hero_video', 'hero-motion.mp4'),
  ('hero_image', ''),
  ('fitur_title', 'Tiga cara'),
  ('fitur_accent', 'berkarya'),
  ('galeri_title', 'Galeri'),
  ('galeri_accent', 'contoh'),
  ('galeri_subcopy', 'Ilustrasi gaya hasil dari tiga jalurnya. Hasil aslimu tersimpan rapi di Library setelah generate.'),
  ('faq_title', 'Sering'),
  ('faq_accent', 'ditanyakan'),
  ('faq_items', '[{"q":"Bayarnya gimana?","a":"Studio ini tidak menjual token dan tidak ada pembayaran QRIS. Generate memakai saldo API key resmi milikmu sendiri (Kie.ai, Emix, fal.ai) yang kamu pasang di halaman Kelola."},{"q":"Bisa simpan banyak API key?","a":"Bisa. Tiap provider bisa ditambah banyak akun, kredit masing-masing tampil, dan saat generate kamu bisa pilih Auto saldo terbesar atau akun tertentu."},{"q":"Motion Control butuh apa saja?","a":"Satu foto karakter yang jelas dan satu video gerakan 3–30 detik. Ada indikator loading saat upload, jadi kelihatan sudah terupload atau belum."},{"q":"Hasilnya disimpan di mana?","a":"Di Library akunmu. Segera download ya, karena URL hasil dari provider bisa kedaluwarsa sekitar 24 jam."}]');
