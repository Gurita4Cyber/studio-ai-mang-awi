// Sambung per bagian: potong video gerakan & sambung hasil generate di browser
// pakai ffmpeg.wasm (dimuat dari CDN hanya saat fitur dipakai, single-thread,
// tidak butuh SharedArrayBuffer). Server shared hosting tidak punya ffmpeg.

// Rencana bagian: n = ceil(durasi / maksPerBagian), dibagi rata supaya tiap
// bagian <= maks detik dan tidak ada sisa pendek (<3 dtk ditolak provider).
export function planParts(duration, maxPer) {
  if (!duration || !isFinite(duration) || duration <= maxPer) return []
  const n = Math.ceil(duration / maxPer)
  const len = duration / n
  return Array.from({ length: n }, (_, i) => ({
    index: i,
    start: +(i * len).toFixed(2),
    end: +((i + 1) * len).toFixed(2),
    len: +len.toFixed(2),
  }))
}

let ffPromise = null
export function loadFFmpeg(onLog) {
  if (!ffPromise) {
    ffPromise = (async () => {
      const { FFmpeg } = await import('@ffmpeg/ffmpeg')
      const { toBlobURL } = await import('@ffmpeg/util')
      const ff = new FFmpeg()
      if (onLog) ff.on('log', ({ message }) => onLog(message))
      const base = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'
      await ff.load({
        coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm'),
      })
      return ff
    })().catch((e) => { ffPromise = null; throw e })
  }
  return ffPromise
}

// Potong file video jadi potongan MP4 H.264 sesuai rencana. Return File[].
export async function cutParts(file, parts, onProgress) {
  const ff = await loadFFmpeg()
  const { fetchFile } = await import('@ffmpeg/util')
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4'
  const input = `input.${ext}`
  await ff.writeFile(input, await fetchFile(file))
  const out = []
  try {
    for (const p of parts) {
      const name = `bagian-${p.index + 1}.mp4`
      if (onProgress) onProgress(p.index, parts.length)
      const code = await ff.exec([
        '-ss', String(p.start), '-t', String(p.len), '-i', input,
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
        '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '128k',
        '-movflags', '+faststart', '-y', name,
      ])
      if (code !== 0) throw new Error(`Gagal memotong bagian ${p.index + 1}. Coba video MP4 H.264.`)
      const data = await ff.readFile(name)
      out.push(new File([data.buffer], name, { type: 'video/mp4' }))
      await ff.deleteFile(name).catch(() => {})
    }
  } finally {
    await ff.deleteFile(input).catch(() => {})
  }
  return out
}

// Sambung blob hasil generate (urutan = urutan bagian) jadi satu MP4.
// Re-encode dengan filter concat supaya beda ukuran/fps antar bagian aman.
export async function concatVideos(blobs, onProgress) {
  const ff = await loadFFmpeg()
  const { fetchFile } = await import('@ffmpeg/util')
  const names = []
  for (let i = 0; i < blobs.length; i++) {
    const name = `hasil-${i}.mp4`
    await ff.writeFile(name, await fetchFile(blobs[i]))
    names.push(name)
  }
  const n = names.length
  const inputs = names.flatMap((name) => ['-i', name])
  const vChain = names.map((_, i) => `[${i}:v]scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1,fps=30[v${i}]`).join(';')
  const aChain = names.map((_, i) => `[${i}:a]aresample=44100[a${i}]`).join(';')
  const vIns = names.map((_, i) => `[v${i}]`).join('')
  const vaIns = names.map((_, i) => `[v${i}][a${i}]`).join('')
  const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-y', 'sambungan.mp4']
  if (onProgress) onProgress()
  // Coba dengan audio dulu; bila ada bagian tanpa audio, ulangi video saja.
  let code = await ff.exec([...inputs, '-filter_complex',
    `${vChain};${aChain};${vaIns}concat=n=${n}:v=1:a=1[v][a]`,
    '-map', '[v]', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k', ...enc])
  if (code !== 0) {
    code = await ff.exec([...inputs, '-filter_complex',
      `${vChain};${vIns}concat=n=${n}:v=1:a=0[v]`,
      '-map', '[v]', ...enc])
  }
  for (const name of names) await ff.deleteFile(name).catch(() => {})
  if (code !== 0) throw new Error('Gagal menyambung hasil bagian. Bagian-bagiannya tetap ada di Library.')
  const data = await ff.readFile('sambungan.mp4')
  await ff.deleteFile('sambungan.mp4').catch(() => {})
  return new File([data.buffer], 'hasil-sambungan.mp4', { type: 'video/mp4' })
}
