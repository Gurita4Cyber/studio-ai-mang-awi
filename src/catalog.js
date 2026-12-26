// Katalog model per provider resmi. Harga = estimasi kredit/saldo provider, bisa berubah.
export const PROVIDERS = [
  { id: 'kie', name: 'Kie.ai', desc: 'Provider utama — foto, image-to-video, motion control.', keyUrl: 'https://kie.ai/api-key', topupUrl: 'https://kie.ai/pricing', active: true },
  { id: 'emix', name: 'Emix', desc: 'Motion Control Kling 2.6/3.0 + Image to Video Kling 2.6 via API resmi Emix. Akun baru dapat 80 kredit gratis dari Emix.', keyUrl: 'https://emix.ai/api-key', topupUrl: 'https://emix.ai/pricing', active: true },
  { id: 'fal', name: 'fal.ai', desc: 'Motion Control Kling 2.6/3.0 + image-to-video (Seedance, Kling, Wan), bayar per detik pakai saldo fal.', keyUrl: 'https://fal.ai/dashboard/keys', topupUrl: 'https://fal.ai/dashboard/billing', active: true },
  { id: 'freebeat', name: 'FreeBeat', desc: 'Image-to-video Kling via API key resmi FreeBeat (fbk_/fb_ dari profil freebeat.ai).', keyUrl: 'https://freebeat.ai', topupUrl: '', active: true },
  { id: 'weavy', name: 'Weavy (Figma Weave)', desc: 'Jalankan tool/workflow Weave kamu sendiri via Weave API resmi. Butuh paket Weave Pro/Max/Team/Enterprise dan API token dari Settings > API Tokens (workspace admin). Kredit Weave terpakai tiap run. Pilih model Weavy Tool lalu isi tool_id workflow kamu.', keyUrl: 'https://developers.figma.com/docs/weave-api/', topupUrl: '', active: true },
]

export const MODES = [
  { id: 'foto', label: 'Buat Foto', desc: 'Prompt ± foto referensi jadi gambar.' },
  { id: 'i2v', label: 'Image to Video', desc: 'Foto jadi video bergerak.' },
  { id: 'motion', label: 'Motion Control', desc: 'Foto karakter + video gerakan.' },
]

// kie = nama model Kie.ai, fal = endpoint fal.ai
export const CATALOG = [
  // Buat Foto
  { id: 'nano-banana-2', mode: 'foto', provider: 'kie', kie: 'nano-banana-2', name: 'Nano Banana 2', badge: 'Cepat', est: '±4 kredit', estNum: 4, ratios: ['1:1','16:9','9:16','4:3','3:4'], resolutions: ['1K','2K'], needsImage: false, maxImages: 4 },
  { id: 'nano-banana-pro', mode: 'foto', provider: 'kie', kie: 'nano-banana-pro', name: 'Nano Banana Pro', badge: 'Pro', est: '±12 kredit', estNum: 12, ratios: ['1:1','16:9','9:16','4:3','3:4'], resolutions: ['1K','2K','4K'], needsImage: false, maxImages: 8 },
  { id: 'gpt-image-2', mode: 'foto', provider: 'kie', kie: 'gpt-image-2-text-to-image', name: 'GPT Image 2', badge: 'Baru', est: '±10 kredit', estNum: 10, ratios: ['1:1','16:9','9:16'], resolutions: ['1K','2K'], needsImage: false, maxImages: 4 },
  // Image to Video
  { id: 'kling-26-i2v', mode: 'i2v', provider: 'kie', kie: 'kling-2.6/image-to-video', name: 'Kling 2.6', badge: 'Populer', est: '±55 kredit/5dtk', estNum: 55, ratios: ['16:9','9:16','1:1'], durations: [5, 10], sound: true, needsImage: true },
  { id: 'kling-30-i2v', mode: 'i2v', provider: 'kie', kie: 'kling-3.0/image-to-video', name: 'Kling 3.0', badge: 'Pro', est: '±90 kredit/5dtk', estNum: 90, ratios: ['16:9','9:16','1:1'], durations: [5, 10], sound: true, needsImage: true },
  { id: 'veo31-fast-i2v', mode: 'i2v', provider: 'kie', kie: 'veo-3.1-fast/image-to-video', name: 'Veo 3.1 Fast', badge: 'Google', est: '±60 kredit', estNum: 60, ratios: ['16:9','9:16'], durations: [8], sound: true, needsImage: true },
  { id: 'seedance-fal', mode: 'i2v', provider: 'fal', fal: 'fal-ai/bytedance/seedance/v1/lite/image-to-video', name: 'Seedance Lite (fal)', badge: 'Cadangan', est: 'saldo fal', ratios: ['16:9','9:16','1:1'], durations: [5, 10], needsImage: true },
  { id: 'kling21-fal', mode: 'i2v', provider: 'fal', fal: 'fal-ai/kling-video/v2.1/standard/image-to-video', name: 'Kling 2.1 (fal)', badge: 'Cadangan', est: 'saldo fal', ratios: ['16:9','9:16','1:1'], durations: [5, 10], needsImage: true },
  { id: 'wan22-fal', mode: 'i2v', provider: 'fal', fal: 'fal-ai/wan/v2.2-a14b/image-to-video', name: 'Wan 2.2 (fal)', badge: 'Cadangan', est: 'saldo fal', ratios: ['16:9','9:16'], durations: [5], needsImage: true },
  // Motion Control
  { id: 'kling-26-motion', mode: 'motion', provider: 'kie', kie: 'kling-2.6/motion-control', name: 'Kling 2.6 Motion Control', badge: 'Populer', est: '±12,6 kredit/dtk', perSec: 12.6, resolutions: ['720p','1080p'], orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'kling-30-motion', mode: 'motion', provider: 'kie', kie: 'kling-3.0/motion-control', name: 'Kling 3.0 Motion Control', badge: 'Pro', est: 'per detik', resolutions: ['720p','1080p'], orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'kling-26-motion-emix', mode: 'motion', provider: 'emix', emix: 'kling/v2-6-motion-control', name: 'Kling 2.6 Motion (Emix)', badge: 'Emix', est: '±38 kredit/dtk', perSec: 38, resolutions: ['720p','1080p'], orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'kling-30-motion-emix', mode: 'motion', provider: 'emix', emix: 'kling/v3-motion-control', name: 'Kling 3.0 Motion (Emix)', badge: 'Emix', est: '±52 kredit/dtk', perSec: 52, resolutions: ['720p','1080p'], orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'kling-26-i2v-emix', mode: 'i2v', provider: 'emix', emix: 'kling/v2-6-image-to-video', name: 'Kling 2.6 (Emix)', badge: 'Emix', est: '±55 kredit/5dtk', estNum: 55, ratios: ['16:9','9:16','1:1'], durations: [5, 10], sound: true, needsImage: true },
  { id: 'kling-26-motion-fal', mode: 'motion', provider: 'fal', fal: 'fal-ai/kling-video/v2.6/standard/motion-control', name: 'Kling 2.6 Motion (fal)', badge: 'fal', est: '$0,07/dtk', perSec: 0.07, resolutions: ['720p'], orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'kling-30-motion-fal', mode: 'motion', provider: 'fal', fal: 'fal-ai/kling-video/v3/standard/motion-control', name: 'Kling 3.0 Motion (fal)', badge: 'fal', est: '$0,126/dtk', perSec: 0.126, resolutions: ['720p'], orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'weavy-tool-foto', mode: 'foto', provider: 'weavy', name: 'Weavy Tool (workflow kamu)', badge: 'Weave', est: 'kredit Weave', ratios: ['1:1','16:9','9:16'], needsImage: false, maxImages: 1 },
  { id: 'weavy-tool-i2v', mode: 'i2v', provider: 'weavy', name: 'Weavy Tool (workflow kamu)', badge: 'Weave', est: 'kredit Weave', ratios: ['16:9','9:16','1:1'], durations: [5, 10], needsImage: true },
  { id: 'weavy-tool-motion', mode: 'motion', provider: 'weavy', name: 'Weavy Tool (workflow kamu)', badge: 'Weave', est: 'kredit Weave', orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'kling-v3-std-fb', mode: 'i2v', provider: 'freebeat', fb: '95', name: 'Kling V3 Std (FreeBeat)', badge: 'FreeBeat', est: '±220 kredit/5dtk', estNum: 220, ratios: ['16:9','9:16','1:1'], durations: [5, 10], needsImage: true },
  { id: 'kling-26-pro-fb', mode: 'i2v', provider: 'freebeat', fb: '71', name: 'Kling 2.6 Pro (FreeBeat)', badge: 'FreeBeat', est: '±365 kredit/5dtk', estNum: 365, ratios: ['16:9','9:16','1:1'], durations: [5, 10], needsImage: true },
]
