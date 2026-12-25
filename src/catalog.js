// Katalog model per provider resmi. Harga = estimasi kredit/saldo provider, bisa berubah.
export const PROVIDERS = [
  { id: 'kie', name: 'Kie.ai', desc: 'Provider utama — foto, image-to-video, motion control.', keyUrl: 'https://kie.ai/api-key', topupUrl: 'https://kie.ai/pricing', active: true },
  { id: 'emix', name: 'Emix', desc: 'Provider cadangan. Adapter generate belum terverifikasi live.', keyUrl: '', topupUrl: '', active: true },
  { id: 'fal', name: 'fal.ai', desc: 'Cadangan image-to-video (Seedance, Kling, Wan).', keyUrl: 'https://fal.ai/dashboard/keys', topupUrl: 'https://fal.ai/dashboard/billing', active: true },
  { id: 'freebeat', name: 'FreeBeat', desc: 'Info saja — tidak dipakai. Studio ini hanya memakai API key resmi milikmu.', active: false },
  { id: 'weavy', name: 'Weavy', desc: 'Info saja — tidak dipakai. Tidak ada token sesi / panen kredit gratis.', active: false },
]

export const MODES = [
  { id: 'foto', label: 'Buat Foto', desc: 'Prompt ± foto referensi jadi gambar.' },
  { id: 'i2v', label: 'Image to Video', desc: 'Foto jadi video bergerak.' },
  { id: 'motion', label: 'Motion Control', desc: 'Foto karakter + video gerakan.' },
]

// kie = nama model Kie.ai, fal = endpoint fal.ai
export const CATALOG = [
  // Buat Foto
  { id: 'nano-banana-2', mode: 'foto', provider: 'kie', kie: 'nano-banana-2', name: 'Nano Banana 2', badge: 'Cepat', est: '±4 kredit', ratios: ['1:1','16:9','9:16','4:3','3:4'], resolutions: ['1K','2K'], needsImage: false, maxImages: 4 },
  { id: 'nano-banana-pro', mode: 'foto', provider: 'kie', kie: 'nano-banana-pro', name: 'Nano Banana Pro', badge: 'Pro', est: '±12 kredit', ratios: ['1:1','16:9','9:16','4:3','3:4'], resolutions: ['1K','2K','4K'], needsImage: false, maxImages: 8 },
  { id: 'gpt-image-2', mode: 'foto', provider: 'kie', kie: 'gpt-image-2-text-to-image', name: 'GPT Image 2', badge: 'Baru', est: '±10 kredit', ratios: ['1:1','16:9','9:16'], resolutions: ['1K','2K'], needsImage: false, maxImages: 4 },
  // Image to Video
  { id: 'kling-26-i2v', mode: 'i2v', provider: 'kie', kie: 'kling-2.6/image-to-video', name: 'Kling 2.6', badge: 'Populer', est: '±55 kredit/5dtk', ratios: ['16:9','9:16','1:1'], durations: [5, 10], sound: true, needsImage: true },
  { id: 'kling-30-i2v', mode: 'i2v', provider: 'kie', kie: 'kling-3.0/image-to-video', name: 'Kling 3.0', badge: 'Pro', est: '±90 kredit/5dtk', ratios: ['16:9','9:16','1:1'], durations: [5, 10], sound: true, needsImage: true },
  { id: 'veo31-fast-i2v', mode: 'i2v', provider: 'kie', kie: 'veo-3.1-fast/image-to-video', name: 'Veo 3.1 Fast', badge: 'Google', est: '±60 kredit', ratios: ['16:9','9:16'], durations: [8], sound: true, needsImage: true },
  { id: 'seedance-fal', mode: 'i2v', provider: 'fal', fal: 'fal-ai/bytedance/seedance/v1/lite/image-to-video', name: 'Seedance Lite (fal)', badge: 'Cadangan', est: 'saldo fal', ratios: ['16:9','9:16','1:1'], durations: [5, 10], needsImage: true },
  { id: 'kling21-fal', mode: 'i2v', provider: 'fal', fal: 'fal-ai/kling-video/v2.1/standard/image-to-video', name: 'Kling 2.1 (fal)', badge: 'Cadangan', est: 'saldo fal', ratios: ['16:9','9:16','1:1'], durations: [5, 10], needsImage: true },
  { id: 'wan22-fal', mode: 'i2v', provider: 'fal', fal: 'fal-ai/wan/v2.2-a14b/image-to-video', name: 'Wan 2.2 (fal)', badge: 'Cadangan', est: 'saldo fal', ratios: ['16:9','9:16'], durations: [5], needsImage: true },
  // Motion Control
  { id: 'kling-26-motion', mode: 'motion', provider: 'kie', kie: 'kling-2.6/motion-control', name: 'Kling 2.6 Motion Control', badge: 'Populer', est: 'per detik', orientations: ['video', 'image'], needsImage: true, needsVideo: true },
  { id: 'kling-30-motion', mode: 'motion', provider: 'kie', kie: 'kling-3.0/motion-control', name: 'Kling 3.0 Motion Control', badge: 'Pro', est: 'per detik', orientations: ['video', 'image'], needsImage: true, needsVideo: true },
]
