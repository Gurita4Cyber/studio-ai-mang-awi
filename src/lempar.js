// Lempar provider: kalau kredit provider/akun terpilih habis, lanjut ke
// provider lain yang punya model setara (mode sama) dan key aktif.
// Urutan: provider model terpilih dulu (semua key aktifnya), lalu
// Kie.ai -> Emix -> fal.ai -> FreeBeat (yang sama dilewati). Weavy tidak
// ikut rantai: tool workflow-nya beda-beda tiap workspace, bukan model setara.
// Semua fungsi di sini murni (tanpa fetch/React) supaya bisa diuji node.

export const PROVIDER_ORDER = ['kie', 'emix', 'fal', 'freebeat']

export function modelVersion(model) {
  const m = /Kling\s+([\d.]+)/i.exec(model?.name || '')
  return m ? parseFloat(m[1]) : null
}

// Model setara di provider lain (mode sama): utamakan versi Kling yang sama,
// kalau tidak ada pakai yang tersedia (ditandai downgraded bila versi Kling
// lebih rendah; model non-Kling dianggap setara fungsi, mis. Seedance/Veo).
export function equivalentModel(catalog, providerId, selectedModel) {
  const pool = catalog.filter(m => m.mode === selectedModel.mode && m.provider === providerId)
  if (!pool.length) return null
  const v = modelVersion(selectedModel)
  if (v != null) {
    const same = pool.find(m => modelVersion(m) === v)
    if (same) return { model: same, downgraded: false }
    const kling = pool.filter(m => modelVersion(m) != null)
    if (kling.length) {
      const best = [...kling].sort((a, b) => modelVersion(b) - modelVersion(a))[0]
      return { model: best, downgraded: modelVersion(best) < v }
    }
  }
  return { model: pool[0], downgraded: false }
}
export const equivalentMotionModel = equivalentModel

// Estimasi kredit satu bagian di model tertentu. null = tarif tidak diketahui.
export function estFor(model, len, resolution) {
  if (!model) return null
  if (model.perSec && len) {
    const v = model.perSec * len * (resolution === '1080p' && model.perSec >= 1 ? 1.6 : 1)
    return model.perSec < 1 ? Math.round(v * 100) / 100 : Math.ceil(v) // fal: tarif dolar/detik
  }
  if (model.estNum) return model.mode === 'i2v' && len ? Math.ceil(model.estNum * len / 5) : model.estNum
  return null
}

// Pemicu lempar hanya kegagalan kredit. Error lain (file, prompt, provider
// error umum) tidak dilempar.
export function isCreditError(message) {
  return /credits?\s+insufficient|insufficient|saldo|balance|not enough (credit|balance)|kredit[^.]{0,24}(habis|kurang|tidak cukup)|out of credits?/i
    .test(String(message || ''))
}

// Daftar kandidat berurutan: [{provider, model, downgraded, key:{...key, sisa}}]
// sisa = saldo diketahui, atau Infinity bila saldo belum terbaca (tetap dicoba;
// kalau ternyata habis, respons kredit yang memicu lempar berikutnya).
// - Akun spesifik dipilih pengguna: kandidat hanya akun itu, tidak dilempar.
// - lempar mati: hanya key provider terpilih.
// - lempar nyala (mode Auto): provider terpilih, lalu provider lain berurutan.
export function buildCandidates({ catalog, keys, selectedModel, lempar = true, keyChoice = 'auto' }) {
  const sisaOf = (k) => (k.balance != null ? Number(k.balance) : Infinity)
  const keysOf = (providerId) => keys
    .filter(k => k.provider === providerId && k.enabled)
    .map(k => ({ ...k, sisa: sisaOf(k) }))
    .sort((a, b) => b.sisa - a.sisa)

  if (keyChoice !== 'auto') {
    const key = keysOf(selectedModel.provider).find(k => String(k.id) === String(keyChoice))
    return key ? [{ provider: selectedModel.provider, model: selectedModel, downgraded: false, key }] : []
  }
  const providers = lempar
    ? [selectedModel.provider, ...PROVIDER_ORDER.filter(p => p !== selectedModel.provider)]
    : [selectedModel.provider]
  const out = []
  for (const providerId of providers) {
    const eq = providerId === selectedModel.provider
      ? { model: selectedModel, downgraded: false }
      : equivalentModel(catalog, providerId, selectedModel)
    if (!eq) continue // provider tanpa model setara di mode ini
    for (const key of keysOf(providerId)) {
      out.push({ provider: providerId, model: eq.model, downgraded: eq.downgraded, key })
    }
  }
  return out
}

// Kandidat pertama yang belum dicoba dan saldonya (yang diketahui) cukup.
// Key yang saldonya diketahui tidak cukup dilewati tanpa generate.
// Return { candidate, est, skipped } atau null bila tidak ada yang cukup.
export function pickCandidate(candidates, len, resolution, triedKeyIds = new Set()) {
  const skipped = []
  for (const candidate of candidates) {
    if (triedKeyIds.has(candidate.key.id)) continue
    const est = estFor(candidate.model, len, resolution)
    if (est != null && candidate.key.sisa < est) { skipped.push({ candidate, est }); continue }
    return { candidate, est, skipped }
  }
  return null
}

// Rencana alokasi semua bagian untuk ditampilkan di UI: simulasi saldo
// berkurang tiap bagian, provider lain dipakai begitu provider utama
// tidak lagi cukup. Bagian yang tidak kebagian saldo ditandai kurang.
export function allocateParts({ parts, catalog, keys, selectedModel, resolution, lempar = true, keyChoice = 'auto' }) {
  const candidates = buildCandidates({ catalog, keys, selectedModel, lempar, keyChoice })
  return parts.map((p) => {
    const picked = pickCandidate(candidates, p.len, resolution)
    if (!picked) {
      const last = candidates[candidates.length - 1] || null
      return { part: p, candidate: last, est: last ? estFor(last.model, p.len, resolution) : null, kurang: true }
    }
    if (picked.est != null && isFinite(picked.candidate.key.sisa)) picked.candidate.key.sisa -= picked.est
    return { part: p, candidate: picked.candidate, est: picked.est, kurang: false, skipped: picked.skipped }
  })
}
