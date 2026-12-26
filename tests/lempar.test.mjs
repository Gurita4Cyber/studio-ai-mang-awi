// Uji logika lempar provider (fungsi murni). Jalankan: node tests/lempar.test.mjs
import assert from 'node:assert'
import { CATALOG } from '../src/catalog.js'
import { buildCandidates, pickCandidate, allocateParts, equivalentMotionModel, isCreditError, estFor } from '../src/lempar.js'
import { planParts } from '../src/sambung.js'

const kie26 = CATALOG.find(m => m.id === 'kling-26-motion')
const kie30 = CATALOG.find(m => m.id === 'kling-30-motion')
const emix26 = CATALOG.find(m => m.id === 'kling-26-motion-emix')
const key = (id, provider, balance, label = provider + id) => ({ id, provider, balance, label, enabled: true })

// Model setara: 2.6 -> Emix/fal 2.6, 3.0 -> Emix/fal 3.0
assert.equal(equivalentMotionModel(CATALOG, 'emix', kie26).model.id, 'kling-26-motion-emix')
assert.equal(equivalentMotionModel(CATALOG, 'emix', kie30).model.id, 'kling-30-motion-emix')
assert.equal(equivalentMotionModel(CATALOG, 'fal', kie26).model.id, 'kling-26-motion-fal')
assert.equal(equivalentMotionModel(CATALOG, 'fal', kie30).model.id, 'kling-30-motion-fal')
assert.equal(equivalentMotionModel(CATALOG, 'freebeat', kie26), null) // FreeBeat tanpa motion
// i2v setara antar Kie/Emix/fal/FreeBeat; foto hanya Kie (tanpa lemparan)
const kieI2v = CATALOG.find(m => m.id === 'kling-26-i2v')
assert.equal(equivalentMotionModel(CATALOG, 'emix', kieI2v).model.id, 'kling-26-i2v-emix')
assert.equal(equivalentMotionModel(CATALOG, 'freebeat', kieI2v).model.id, 'kling-26-pro-fb')
assert.ok(equivalentMotionModel(CATALOG, 'fal', kieI2v))
const foto = CATALOG.find(m => m.id === 'nano-banana-2')
assert.equal(equivalentMotionModel(CATALOG, 'emix', foto), null)
let i2vCands = buildCandidates({ catalog: CATALOG, selectedModel: kieI2v, keys: [key(1,'kie',10),key(2,'emix',100),key(3,'fal',5),key(4,'freebeat',500)] })
assert.deepEqual(i2vCands.map(c => c.provider), ['kie','emix','fal','freebeat'])
// Downgrade bila versi sama tidak ada (katalog buatan tanpa Emix 3.0)
const tanpaEmix30 = CATALOG.filter(m => m.id !== 'kling-30-motion-emix')
const dg = equivalentMotionModel(tanpaEmix30, 'emix', kie30)
assert.equal(dg.model.id, 'kling-26-motion-emix'); assert.equal(dg.downgraded, true)

// Deteksi error kredit vs error lain
assert.ok(isCreditError('Kie.ai menolak task: Credits insufficient'))
assert.ok(isCreditError('insufficient balance'))
assert.ok(isCreditError('Saldo tidak cukup'))
assert.ok(!isCreditError('File type not supported'))
assert.ok(!isCreditError('Generate gagal di Kie.ai.'))

// Urutan kandidat: provider terpilih dulu, lalu Kie -> Emix -> fal
let cands = buildCandidates({ catalog: CATALOG, selectedModel: emix26, keys: [key(1, 'kie', 80), key(2, 'emix', 80), key(3, 'fal', 99)] })
assert.deepEqual(cands.map(c => c.provider), ['emix', 'kie', 'fal'])
// lempar mati: hanya provider terpilih
cands = buildCandidates({ catalog: CATALOG, selectedModel: kie26, lempar: false, keys: [key(1, 'kie', 80), key(2, 'emix', 800)] })
assert.deepEqual(cands.map(c => c.provider), ['kie'])
// akun spesifik: hanya akun itu, tidak dilempar
cands = buildCandidates({ catalog: CATALOG, selectedModel: kie26, keyChoice: '1', keys: [key(1, 'kie', 80), key(2, 'kie', 80), key(3, 'emix', 800)] })
assert.deepEqual(cands.map(c => c.key.id), [1])

// Skenario nyata: video 14,6 dtk, maks 5 -> 3 bagian ±4,87 dtk.
// Kie JOSLAH sisa 15 (tidak cukup ±62), Emix 80 (est ±186 di 38/dtk: tidak cukup juga),
// tambah Emix kedua 300 -> semua bagian lempar ke Emix akun besar.
const parts = planParts(14.6, 5)
assert.equal(parts.length, 3)
let plan = allocateParts({ parts, catalog: CATALOG, selectedModel: kie26, resolution: '720p',
  keys: [key(1, 'kie', 15, 'JOSLAH'), key(2, 'emix', 80, 'EMIX80'), key(3, 'emix', 600, 'EMIXBESAR')] })
assert.ok(plan.every(a => a.candidate.provider === 'emix' && a.candidate.key.label === 'EMIXBESAR' && !a.kurang))

// Dua key Kie 80 + satu Emix besar: bagian 1-2 Kie bergilir, bagian 3 lempar Emix
plan = allocateParts({ parts, catalog: CATALOG, selectedModel: kie26, resolution: '720p',
  keys: [key(1, 'kie', 80, 'KIE1'), key(2, 'kie', 80, 'KIE2'), key(3, 'emix', 600, 'EMIX')] })
assert.deepEqual(plan.map(a => a.candidate.key.label), ['KIE1', 'KIE2', 'EMIX'])
assert.deepEqual(plan.map(a => a.candidate.model.id), ['kling-26-motion', 'kling-26-motion', 'kling-26-motion-emix'])

// Saldo tidak terbaca (null) tetap dicoba lebih dulu sesuai urutan provider
plan = allocateParts({ parts: [parts[0]], catalog: CATALOG, selectedModel: kie26, resolution: '720p',
  keys: [key(1, 'kie', null, 'KIE?'), key(2, 'emix', 600, 'EMIX')] })
assert.equal(plan[0].candidate.key.label, 'KIE?')

// Semua saldo diketahui tidak cukup -> kurang, tidak ada generate yang pasti gagal
plan = allocateParts({ parts, catalog: CATALOG, selectedModel: kie26, resolution: '720p',
  keys: [key(1, 'kie', 15), key(2, 'emix', 80)] })
assert.ok(plan.every(a => a.kurang))

// pickCandidate melewati key yang sudah dicoba (habis di tengah jalan)
cands = buildCandidates({ catalog: CATALOG, selectedModel: kie26, keys: [key(1, 'kie', 80), key(2, 'emix', 600)] })
assert.equal(pickCandidate(cands, 4.87, '720p').candidate.provider, 'kie')
assert.equal(pickCandidate(cands, 4.87, '720p', new Set([1])).candidate.provider, 'emix')
assert.equal(pickCandidate(cands, 4.87, '720p', new Set([1, 2])), null)

// Estimasi 1080p lebih mahal
assert.ok(estFor(kie26, 5, '1080p') > estFor(kie26, 5, '720p'))

console.log('lempar.test.mjs: semua lolos')
