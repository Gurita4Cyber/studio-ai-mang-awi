import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { CATALOG, MODES, PROVIDERS } from './catalog.js'

const isVideo = (u) => /\.(mp4|webm|mov)(\?|$)/i.test(u || '')
const Logo = ({ className = '' }) => (
  <div className={className}>
    <div className="font-display text-xl tracking-wide text-cream">Studio AI <span className="text-gold italic">Mang Awi</span></div>
    <div className="text-[10px] tracking-widest2 text-zinc-500 uppercase mt-0.5">Foto &middot; Video &middot; Motion</div>
  </div>
)

export default function App() {
  const [user, setUser] = useState(undefined)
  const [authOpen, setAuthOpen] = useState(false)
  useEffect(() => { api.me().then(d => setUser(d.user)).catch(() => setUser(null)) }, [])
  if (user === undefined) return <div className="min-h-screen grid place-items-center bg-ink font-display text-gold">Memuat studio…</div>
  if (!user) return <><Landing onLogin={() => setAuthOpen(true)} />{authOpen && <AuthModal onClose={() => setAuthOpen(false)} onDone={u => { setUser(u); setAuthOpen(false) }} />}</>
  return <Dashboard user={user} onLogout={async () => { await api.logout().catch(() => {}); setUser(null) }} />
}

/* ---------------- Landing elegan ---------------- */
function Landing({ onLogin }) {
  return (
    <div className="min-h-screen bg-ink text-zinc-200">
      <header className="border-b border-line/70 backdrop-blur sticky top-0 bg-ink/85 z-40">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-5 py-4">
          <Logo />
          <nav className="hidden md:flex gap-8 text-sm text-zinc-400">
            <a href="#fitur" className="hover:text-gold transition">Fitur</a>
            <a href="#model" className="hover:text-gold transition">Model</a>
            <a href="#cara" className="hover:text-gold transition">Cara Kerja</a>
          </nav>
          <button onClick={onLogin} className="border border-gold/70 text-gold hover:bg-gold hover:text-ink transition font-semibold px-5 py-2 rounded-full text-sm">Masuk / Daftar</button>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 45% at 50% 0%, rgba(201,164,92,0.14), transparent 70%)' }} />
        <div className="relative max-w-4xl mx-auto px-5 pt-24 pb-16 text-center">
          <div className="text-[11px] tracking-widest2 uppercase text-gold">Motion Control &middot; Image to Video &middot; Buat Foto</div>
          <h1 className="font-display text-5xl md:text-7xl leading-tight text-cream mt-6">Karya visual AI,<br /><span className="italic text-gold">dengan sentuhan elegan.</span></h1>
          <p className="mt-6 text-zinc-400 leading-relaxed max-w-2xl mx-auto">Pilih model, unggah foto, tulis prompt, lalu generate. Studio pribadi Mang Awi yang berjalan dengan API key resmi milikmu sendiri — Kie.ai, Emix, dan fal.ai. Tanpa pembayaran QRIS.</p>
          <button onClick={onLogin} className="mt-10 bg-gold hover:bg-gold-light text-ink font-bold px-9 py-3.5 rounded-full transition shadow-[0_0_40px_rgba(201,164,92,0.25)]">Mulai Berkarya</button>
          <div className="gold-line max-w-md mx-auto mt-16" />
        </div>
      </section>

      <section id="fitur" className="max-w-6xl mx-auto px-5 pb-16 grid md:grid-cols-3 gap-5">
        {MODES.map((m, i) => (
          <div key={m.id} className="bg-panel border border-line rounded-3xl p-7 hover:border-gold/50 transition">
            <div className="font-display text-gold text-sm">0{i + 1}</div>
            <div className="font-display text-2xl text-cream mt-3">{m.label}</div>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">{m.desc}</p>
          </div>
        ))}
      </section>

      <section id="model" className="max-w-6xl mx-auto px-5 pb-16">
        <h2 className="font-display text-3xl text-cream text-center">Model Pilihan</h2>
        <div className="gold-line max-w-xs mx-auto my-6" />
        <div className="flex flex-wrap justify-center gap-2">
          {CATALOG.map(m => <span key={m.id} className="bg-panel border border-line rounded-full px-4 py-1.5 text-sm text-zinc-300">{m.name} <span className="text-gold text-xs">{m.badge}</span></span>)}
        </div>
      </section>

      <section id="cara" className="border-t border-line/70">
        <div className="max-w-6xl mx-auto px-5 py-14 grid md:grid-cols-3 gap-8 text-center">
          {[['Daftar & Masuk', 'Buat akun dengan username dan password sendiri.'],
            ['Pasang API Key', 'Tempel key resmi Kie.ai, Emix, atau fal.ai di halaman Kelola.'],
            ['Generate', 'Pilih model, unggah, tulis prompt — hasil tersimpan di Library.']].map(([t, d], i) => (
            <div key={t}>
              <div className="font-display text-gold text-lg">{['I', 'II', 'III'][i]}</div>
              <div className="font-display text-xl text-cream mt-2">{t}</div>
              <p className="text-sm text-zinc-400 mt-2 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
        <footer className="text-center text-xs text-zinc-600 pb-10">Studio AI Mang Awi &middot; studio.mangawi.my.id &middot; Generate memotong kredit provider milikmu sendiri</footer>
      </section>
    </div>
  )
}

function AuthModal({ onClose, onDone }) {
  const [tab, setTab] = useState('login'); const [u, setU] = useState(''); const [p, setP] = useState('')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { const d = tab === 'login' ? await api.login(u, p) : await api.register(u, p); onDone(d.user) }
    catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }
  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm grid place-items-center z-50 p-4" onClick={onClose}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit} className="bg-panel border border-line rounded-3xl w-full max-w-sm p-8 shadow-2xl">
        <Logo className="text-center [&>div]:mx-auto" />
        <div className="grid grid-cols-2 bg-ink border border-line rounded-full p-1 mt-6 text-sm font-semibold">
          {[['login', 'Masuk'], ['register', 'Daftar']].map(([id, label]) => (
            <button type="button" key={id} onClick={() => setTab(id)} className={`py-2 rounded-full transition ${tab === id ? 'bg-gold text-ink' : 'text-zinc-400'}`}>{label}</button>
          ))}
        </div>
        <label className="block text-sm text-zinc-300 mt-5">Username
          <input value={u} onChange={e => setU(e.target.value)} required minLength={3} autoComplete="username"
            className="mt-1.5 w-full bg-ink border border-line focus:border-gold/60 outline-none rounded-xl px-3.5 py-2.5" placeholder="mis. mangawi" /></label>
        <label className="block text-sm text-zinc-300 mt-4">Password
          <input type="password" value={p} onChange={e => setP(e.target.value)} required minLength={6}
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            className="mt-1.5 w-full bg-ink border border-line focus:border-gold/60 outline-none rounded-xl px-3.5 py-2.5" placeholder="minimal 6 karakter" /></label>
        {err && <div className="mt-4 text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">{err}</div>}
        <button disabled={busy} className="mt-6 w-full bg-gold hover:bg-gold-light disabled:opacity-50 text-ink font-bold py-3 rounded-xl transition">{busy ? 'Memproses…' : tab === 'login' ? 'Masuk' : 'Buat Akun'}</button>
        <p className="text-xs text-zinc-500 text-center mt-4 leading-relaxed">Akun dan Library terpisah per pengguna.<br />Jangan gunakan password penting yang sama.</p>
      </form>
    </div>
  )
}

/* ---------------- Dashboard ---------------- */
function Dashboard({ user, onLogout }) {
  const [page, setPage] = useState('buat')
  const [keys, setKeys] = useState([]); const [notifs, setNotifs] = useState([])
  const loadKeys = () => api.keys().then(d => setKeys(d.keys)).catch(() => {})
  const loadNotifs = () => api.notifications().then(d => setNotifs(d.notifications)).catch(() => {})
  useEffect(() => { loadKeys(); loadNotifs() }, [])
  const unread = notifs.filter(n => !n.is_read).length
  const totalBalance = keys.filter(k => k.enabled && k.balance != null).reduce((s, k) => s + Number(k.balance), 0)
  const nav = [
    ['buat', 'Buat'], ['library', 'Library'], ['kelola', 'Kelola Akun Provider'],
    ['token', 'Beli Token'], ['chat', 'Chat CS'], ['notif', `Notifikasi${unread ? ` (${unread})` : ''}`],
  ]
  return (
    <div className="min-h-screen bg-ink text-zinc-200 flex">
      <aside className="w-64 shrink-0 bg-panel border-r border-line hidden md:flex flex-col">
        <div className="p-6 pb-4"><Logo /></div>
        <div className="mx-4 mb-5 border border-gold/25 rounded-2xl p-4 bg-ink/60">
          <div className="text-[10px] tracking-widest2 uppercase text-zinc-500">Saldo Provider</div>
          <div className="font-display text-3xl text-gold mt-1">{keys.some(k => k.balance != null) ? totalBalance.toLocaleString('id-ID') : '—'}</div>
          <div className="text-[11px] text-zinc-500 mt-1">dari API key resmi milikmu</div>
        </div>
        <nav className="px-3 space-y-1">
          {nav.map(([id, label]) => (
            <button key={id} onClick={() => setPage(id)}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm transition ${page === id ? 'bg-gold/10 text-gold border border-gold/30 font-semibold' : 'text-zinc-400 hover:text-cream border border-transparent'}`}>{label}</button>
          ))}
        </nav>
        <div className="mt-auto p-5 border-t border-line text-sm">
          <div className="text-cream font-semibold">{user.username}</div>
          <button onClick={onLogout} className="text-zinc-500 hover:text-gold transition mt-0.5">Keluar</button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <div className="md:hidden flex gap-1.5 p-3 bg-panel border-b border-line overflow-x-auto">
          {nav.map(([id, label]) => <button key={id} onClick={() => setPage(id)} className={`whitespace-nowrap px-3.5 py-2 rounded-full text-xs font-semibold ${page === id ? 'bg-gold text-ink' : 'bg-ink text-zinc-300 border border-line'}`}>{label}</button>)}
          <button onClick={onLogout} className="whitespace-nowrap px-3.5 py-2 rounded-full text-xs bg-ink border border-line">Keluar</button>
        </div>
        <div className="p-5 md:p-8 max-w-6xl mx-auto">
          {page === 'buat' && <Buat keys={keys} goKelola={() => setPage('kelola')} />}
          {page === 'library' && <Library />}
          {page === 'kelola' && <Kelola keys={keys} reload={loadKeys} />}
          {page === 'token' && <BeliToken />}
          {page === 'chat' && <ChatCS />}
          {page === 'notif' && <Notifikasi notifs={notifs} reload={loadNotifs} />}
        </div>
      </main>
    </div>
  )
}

const H = ({ children, sub }) => (
  <div><h1 className="font-display text-3xl text-cream">{children}</h1>{sub && <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">{sub}</p>}<div className="gold-line w-24 mt-4" /></div>
)
const StepLabel = ({ n, children }) => (
  <div className="flex items-center gap-3 mt-8 mb-3">
    <span className="font-display text-gold border border-gold/40 rounded-full w-7 h-7 grid place-items-center text-sm">{n}</span>
    <span className="font-semibold text-cream">{children}</span>
  </div>
)

/* ---------------- Buat ---------------- */
function Buat({ keys, goKelola }) {
  const [mode, setMode] = useState('foto')
  const models = CATALOG.filter(m => m.mode === mode)
  const [modelId, setModelId] = useState(models[0].id)
  const model = CATALOG.find(m => m.id === modelId) || models[0]
  const [prompt, setPrompt] = useState('')
  const [ratio, setRatio] = useState(''); const [resolution, setResolution] = useState('')
  const [duration, setDuration] = useState(0); const [orientation, setOrientation] = useState('video'); const [sound, setSound] = useState(false)
  const [images, setImages] = useState([]); const [video, setVideo] = useState(null)
  const [busy, setBusy] = useState(false); const [status, setStatus] = useState(''); const [result, setResult] = useState(null); const [err, setErr] = useState('')
  const pollRef = useRef(null)
  useEffect(() => () => clearInterval(pollRef.current), [])
  const resetOpts = (m) => { setRatio(m.ratios?.[0] || ''); setResolution(m.resolutions?.[0] || ''); setDuration(m.durations?.[0] || 0); setOrientation(m.orientations?.[0] || 'video') }
  useEffect(() => { resetOpts(model) }, []) // eslint-disable-line
  const pickMode = (id) => { setMode(id); const m = CATALOG.find(x => x.mode === id); setModelId(m.id); resetOpts(m) }
  const pickModel = (m) => { setModelId(m.id); resetOpts(m) }
  const hasKey = keys.some(k => k.provider === model.provider && k.enabled)

  const uploadFiles = async (files, setter, single) => {
    setErr(''); const urls = []
    for (const f of files) { const d = await api.upload(f); urls.push(d.url) }
    setter(single ? urls[0] : [...images, ...urls].slice(0, model.maxImages || 1))
  }
  const generate = async () => {
    setErr(''); setResult(null)
    if (model.needsImage && !images.length) return setErr('Unggah foto terlebih dahulu.')
    if (model.needsVideo && !video) return setErr('Unggah video gerakan terlebih dahulu (3–30 detik).')
    if (!prompt.trim() && mode !== 'motion') return setErr('Tulis prompt terlebih dahulu.')
    setBusy(true); setStatus('Mengirim ke provider…')
    try {
      const d = await api.generate({ mode, model_id: model.id, provider: model.provider, kie_model: model.kie || null, fal_endpoint: model.fal || null,
        prompt, image_urls: images, video_url: video, ratio, resolution, duration, orientation, sound })
      setStatus('Sedang generate — biasanya 1–5 menit. Hasil juga tersimpan di Library.')
      pollRef.current = setInterval(async () => {
        try {
          const s = await api.jobStatus(d.job.id)
          if (s.job.status === 'success') { clearInterval(pollRef.current); setBusy(false); setStatus('Selesai.'); setResult(s.job) }
          else if (s.job.status === 'fail') { clearInterval(pollRef.current); setBusy(false); setStatus(''); setErr(s.job.error || 'Generate gagal di provider.') }
        } catch { /* polling lanjut */ }
      }, 5000)
    } catch (e) { setBusy(false); setStatus(''); setErr(e.message) }
  }
  const Pill = ({ active, onClick, children }) => (
    <button onClick={onClick} className={`px-3.5 py-1.5 rounded-full text-sm border transition ${active ? 'bg-gold text-ink border-gold font-semibold' : 'bg-panel border-line text-zinc-300 hover:border-gold/50'}`}>{children}</button>
  )
  return (
    <div>
      <H sub="Tiga jalur berkarya: foto, video dari foto, dan motion control.">Buat</H>
      <div className="grid grid-cols-3 gap-3 mt-7">
        {MODES.map((m, i) => (
          <button key={m.id} onClick={() => pickMode(m.id)}
            className={`rounded-3xl p-5 text-left border transition ${mode === m.id ? 'border-gold/70 bg-gold/[0.07]' : 'bg-panel border-line hover:border-gold/40'}`}>
            <div className="font-display text-gold text-xs">0{i + 1}</div>
            <div className="font-display text-lg md:text-xl text-cream mt-1.5">{m.label}</div>
          </button>
        ))}
      </div>

      <StepLabel n="1">Pilih Model</StepLabel>
      <div className="grid md:grid-cols-3 gap-3">
        {models.map(m => (
          <button key={m.id} onClick={() => pickModel(m)}
            className={`rounded-2xl p-4 text-left border transition ${model.id === m.id ? 'border-gold/70 bg-gold/[0.07]' : 'bg-panel border-line hover:border-gold/40'}`}>
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-cream">{m.name}</span>
              <span className="text-[10px] tracking-wider uppercase text-gold border border-gold/40 px-2 py-0.5 rounded-full h-fit">{m.badge}</span>
            </div>
            <div className="text-xs text-zinc-500 mt-1.5">{PROVIDERS.find(p => p.id === m.provider)?.name} &middot; estimasi {m.est}</div>
          </button>
        ))}
      </div>
      {!hasKey && (
        <div className="mt-4 border border-gold/40 bg-gold/[0.06] text-gold-light rounded-2xl px-4 py-3 text-sm">
          Belum ada API key {PROVIDERS.find(p => p.id === model.provider)?.name} yang aktif.{' '}
          <button onClick={goKelola} className="underline font-semibold">Pasang di Kelola Akun Provider</button>
        </div>
      )}

      <StepLabel n="2">Unggah {model.needsVideo ? 'Foto Karakter + Video Gerakan' : model.needsImage ? 'Foto' : 'Foto Referensi (opsional)'}</StepLabel>
      <div className="flex flex-wrap gap-3">
        <label className="bg-panel border border-dashed border-line hover:border-gold/60 transition rounded-2xl px-5 py-7 cursor-pointer text-sm text-zinc-300">
          Pilih foto{model.maxImages > 1 ? ` (maks ${model.maxImages})` : ''}
          <input type="file" accept="image/*" multiple={model.maxImages > 1} className="hidden" onChange={e => uploadFiles([...e.target.files], setImages).catch(x => setErr(x.message))} />
        </label>
        {images.map((u, i) => (
          <div key={i} className="relative">
            <img src={u} alt="" className="h-24 w-24 object-cover rounded-2xl border border-line" />
            <button onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 bg-gold text-ink rounded-full w-6 h-6 text-xs font-bold">×</button>
          </div>
        ))}
        {model.needsVideo && (
          <label className="bg-panel border border-dashed border-line hover:border-gold/60 transition rounded-2xl px-5 py-7 cursor-pointer text-sm text-zinc-300">
            {video ? 'Video gerakan terpasang — klik untuk ganti' : 'Pilih video gerakan (3–30 detik)'}
            <input type="file" accept="video/*" className="hidden" onChange={e => uploadFiles([...e.target.files], setVideo, true).catch(x => setErr(x.message))} />
          </label>
        )}
      </div>

      <StepLabel n="3">Prompt</StepLabel>
      <textarea value={prompt} onChange={e => setPrompt(e.target.value.slice(0, 2500))} rows={4}
        placeholder={mode === 'motion' ? 'Deskripsikan gerakan atau ekspresi (opsional)…' : 'Deskripsikan hasil yang kamu bayangkan…'}
        className="w-full bg-panel border border-line focus:border-gold/60 outline-none rounded-2xl p-4 text-sm leading-relaxed" />
      <div className="flex justify-between text-xs text-zinc-500 mt-1.5">
        <button className="text-gold font-semibold" onClick={() => prompt && setPrompt(p => p.replace(/\s+/g, ' ').trim() + ', detail tajam, pencahayaan sinematik, kualitas tinggi')}>Perbaiki prompt</button>
        <span>{prompt.length}/2500</span>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-4 mt-5">
        {model.ratios && <div><div className="text-[11px] tracking-wider uppercase text-zinc-500 mb-1.5">Rasio</div><div className="flex gap-1.5">{model.ratios.map(r => <Pill key={r} active={ratio === r} onClick={() => setRatio(r)}>{r}</Pill>)}</div></div>}
        {model.resolutions && <div><div className="text-[11px] tracking-wider uppercase text-zinc-500 mb-1.5">Resolusi</div><div className="flex gap-1.5">{model.resolutions.map(r => <Pill key={r} active={resolution === r} onClick={() => setResolution(r)}>{r}</Pill>)}</div></div>}
        {model.durations && <div><div className="text-[11px] tracking-wider uppercase text-zinc-500 mb-1.5">Durasi</div><div className="flex gap-1.5">{model.durations.map(d => <Pill key={d} active={duration === d} onClick={() => setDuration(d)}>{d} detik</Pill>)}</div></div>}
        {model.orientations && <div><div className="text-[11px] tracking-wider uppercase text-zinc-500 mb-1.5">Orientasi</div><div className="flex gap-1.5">{model.orientations.map(o => <Pill key={o} active={orientation === o} onClick={() => setOrientation(o)}>{o === 'video' ? 'Ikut video' : 'Ikut foto'}</Pill>)}</div></div>}
        {model.sound && <div><div className="text-[11px] tracking-wider uppercase text-zinc-500 mb-1.5">Suara</div><div className="flex gap-1.5"><Pill active={!sound} onClick={() => setSound(false)}>Mati</Pill><Pill active={sound} onClick={() => setSound(true)}>Nyala</Pill></div></div>}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-5">
        <button disabled={busy || !hasKey} onClick={generate}
          className="bg-gold hover:bg-gold-light disabled:opacity-40 text-ink font-bold px-10 py-3.5 rounded-full transition">
          {busy ? 'Sedang Generate…' : 'Generate'}
        </button>
        <span className="text-sm text-zinc-500">Estimasi biaya <span className="text-gold font-semibold">{model.est}</span> dari saldo provider kamu</span>
      </div>
      {status && <div className="mt-4 text-sm text-zinc-300">{status}</div>}
      {err && <div className="mt-4 text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3">{err}</div>}
      {result?.result_url && (
        <div className="mt-6 bg-panel border border-line rounded-3xl p-5">
          {isVideo(result.result_url)
            ? <video src={result.result_url} controls className="w-full max-h-[480px] rounded-2xl bg-black" />
            : <img src={result.result_url} alt="Hasil generate" className="w-full max-h-[480px] object-contain rounded-2xl" />}
          <div className="flex flex-wrap items-center gap-4 mt-4">
            <a href={result.result_url} download target="_blank" rel="noreferrer" className="bg-gold text-ink font-bold px-6 py-2.5 rounded-full text-sm">Download Hasil</a>
            <span className="text-xs text-zinc-500">Segera download — URL provider dapat kedaluwarsa ±24 jam.</span>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------- Library ---------------- */
function Library() {
  const [jobs, setJobs] = useState([]); const [filter, setFilter] = useState('')
  const load = (f) => api.library(f).then(d => setJobs(d.jobs)).catch(() => {})
  useEffect(() => { load('') }, [])
  return (
    <div>
      <H sub="Semua hasil generate milikmu, tersimpan rapi.">Library</H>
      <div className="flex flex-wrap gap-2 mt-6">
        {[['', 'Semua'], ...MODES.map(m => [m.id, m.label])].map(([id, label]) => (
          <button key={id} onClick={() => { setFilter(id); load(id) }}
            className={`px-4 py-1.5 rounded-full text-sm border transition ${filter === id ? 'bg-gold text-ink border-gold font-semibold' : 'bg-panel border-line text-zinc-300'}`}>{label}</button>
        ))}
      </div>
      {!jobs.length && <p className="text-zinc-500 mt-10 text-sm">Belum ada hasil. Mulai dari menu Buat.</p>}
      <div className="grid md:grid-cols-3 gap-5 mt-6">
        {jobs.map(j => (
          <div key={j.id} className="bg-panel border border-line rounded-3xl overflow-hidden hover:border-gold/40 transition">
            {j.result_url ? (isVideo(j.result_url)
              ? <video src={j.result_url} controls className="w-full h-44 object-cover bg-black" />
              : <img src={j.result_url} alt="" className="w-full h-44 object-cover" />)
              : <div className="h-44 grid place-items-center text-zinc-500 text-sm font-display italic">{j.status === 'fail' ? 'Gagal' : 'Sedang diproses…'}</div>}
            <div className="p-4 text-xs">
              <div className="font-display text-base text-cream">{CATALOG.find(m => m.id === j.model_id)?.name || j.model_id}</div>
              <div className="text-zinc-400 line-clamp-2 mt-1 leading-relaxed">{j.prompt || '—'}</div>
              <div className="text-zinc-600 mt-1.5">{j.created_at} &middot; {j.status}{j.credits_used ? ` · ${j.credits_used} kredit` : ''}</div>
              {j.error && <div className="text-red-300 mt-1">{j.error}</div>}
              <div className="flex gap-2 mt-3">
                {j.result_url && <a href={j.result_url} download target="_blank" rel="noreferrer" className="bg-gold text-ink font-bold px-4 py-1.5 rounded-full">Download</a>}
                <button onClick={async () => { if (confirm('Hapus dari Library?')) { await api.deleteJob(j.id); load(filter) } }} className="border border-line px-4 py-1.5 rounded-full text-zinc-300">Hapus</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Kelola ---------------- */
function Kelola({ keys, reload }) {
  const [forms, setForms] = useState({}); const [msg, setMsg] = useState(''); const [syncing, setSyncing] = useState(false)
  const add = async (provider) => {
    const f = forms[provider] || {}
    if (!f.api_key) return setMsg('Tempel API key terlebih dahulu.')
    try { await api.addKey(provider, f.label || '', f.api_key); setForms({ ...forms, [provider]: {} }); setMsg('Key tersimpan terenkripsi di database.'); reload() }
    catch (e) { setMsg(e.message) }
  }
  const sync = async () => { setSyncing(true); try { await api.syncBalances(); reload(); setMsg('Saldo diperbarui (provider yang mendukung pengecekan).') } catch (e) { setMsg(e.message) } finally { setSyncing(false) } }
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <H sub="API key resmi milikmu sendiri. Saat generate, sistem memilih key aktif dengan saldo terbesar. Key tersimpan terenkripsi dan tampil tersamar.">Kelola Akun Provider</H>
        <button onClick={sync} disabled={syncing} className="border border-gold/50 text-gold px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-50 hover:bg-gold hover:text-ink transition">{syncing ? 'Menyinkron…' : 'Sinkron Saldo'}</button>
      </div>
      {msg && <div className="mt-4 text-sm bg-panel border border-line rounded-2xl px-4 py-3">{msg}</div>}
      <div className="space-y-4 mt-6">
        {PROVIDERS.map(p => (
          <div key={p.id} className={`bg-panel border border-line rounded-3xl p-6 ${!p.active ? 'opacity-55' : ''}`}>
            <div className="flex flex-wrap justify-between gap-2">
              <div className="font-display text-xl text-cream">{p.name}
                {!p.active && <span className="ml-3 align-middle text-[10px] tracking-wider uppercase text-zinc-400 border border-line px-2 py-0.5 rounded-full">Nonaktif</span>}
              </div>
              {p.active && <div className="text-xs space-x-4">
                {p.keyUrl && <a className="text-gold underline underline-offset-4" href={p.keyUrl} target="_blank" rel="noreferrer">Buat API key</a>}
                {p.topupUrl && <a className="text-gold underline underline-offset-4" href={p.topupUrl} target="_blank" rel="noreferrer">Top up</a>}
              </div>}
            </div>
            <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">{p.desc}</p>
            {p.active && (
              <>
                <div className="space-y-2 mt-4">
                  {keys.filter(k => k.provider === p.id).map(k => (
                    <div key={k.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-ink border border-line rounded-xl px-4 py-2.5 text-sm">
                      <span className="font-semibold text-cream">{k.label || p.name}</span>
                      <code className="text-zinc-500">{k.masked_key}</code>
                      <span className="text-gold font-semibold">{k.balance != null ? `Saldo ${Number(k.balance).toLocaleString('id-ID')}` : 'Saldo belum dicek'}</span>
                      <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <input type="checkbox" checked={!!k.enabled} onChange={async e => { await api.toggleKey(k.id, e.target.checked); reload() }} className="accent-[#c9a45c]" /> Aktif
                      </label>
                      <button onClick={async () => { if (confirm('Hapus key ini?')) { await api.deleteKey(k.id); reload() } }} className="text-red-300 text-xs font-semibold">Hapus</button>
                    </div>
                  ))}
                  {!keys.some(k => k.provider === p.id) && <div className="text-xs text-zinc-600">Belum ada key terpasang.</div>}
                </div>
                <div className="flex flex-col md:flex-row gap-2 mt-4">
                  <input placeholder="Label (mis. Akun utama)" value={forms[p.id]?.label || ''}
                    onChange={e => setForms({ ...forms, [p.id]: { ...forms[p.id], label: e.target.value } })}
                    className="bg-ink border border-line focus:border-gold/60 outline-none rounded-xl px-3.5 py-2.5 text-sm md:w-52" />
                  <input placeholder={`Tempel API key ${p.name}…`} type="password" value={forms[p.id]?.api_key || ''}
                    onChange={e => setForms({ ...forms, [p.id]: { ...forms[p.id], api_key: e.target.value } })}
                    className="bg-ink border border-line focus:border-gold/60 outline-none rounded-xl px-3.5 py-2.5 text-sm flex-1" />
                  <button onClick={() => add(p.id)} className="bg-gold hover:bg-gold-light text-ink font-bold px-6 py-2.5 rounded-xl text-sm transition">Simpan Key</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Beli Token (info saja) ---------------- */
function BeliToken() {
  return (
    <div>
      <H sub="Studio ini tidak menjual token — tidak ada pembayaran QRIS atau checkout di sini.">Beli Token</H>
      <div className="mt-6 bg-panel border border-line rounded-3xl p-7 text-sm space-y-4 leading-relaxed">
        <p className="text-zinc-300">Kredit generate berasal dari saldo API key resmi milikmu sendiri. Top up langsung di provider:</p>
        <ul className="space-y-3 text-zinc-400">
          <li><span className="text-cream font-semibold">Kie.ai</span> (utama) — pay-as-you-go, kredit tidak kedaluwarsa. <a className="text-gold underline underline-offset-4" href="https://kie.ai/pricing" target="_blank" rel="noreferrer">kie.ai/pricing</a></li>
          <li><span className="text-cream font-semibold">fal.ai</span> (cadangan) — isi saldo di dashboard billing. <a className="text-gold underline underline-offset-4" href="https://fal.ai/dashboard/billing" target="_blank" rel="noreferrer">fal.ai/dashboard/billing</a></li>
          <li><span className="text-cream font-semibold">Emix</span> — top up di dashboard Emix akunmu.</li>
        </ul>
        <p className="text-zinc-500">Setelah top up, periksa key di <span className="text-gold">Kelola Akun Provider</span> lalu tekan Sinkron Saldo.</p>
      </div>
    </div>
  )
}

/* ---------------- Chat CS ---------------- */
function ChatCS() {
  const [msgs, setMsgs] = useState([]); const [text, setText] = useState('')
  const load = () => api.chatList().then(d => setMsgs(d.messages)).catch(() => {})
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t) }, [])
  const send = async (e) => { e.preventDefault(); if (!text.trim()) return; await api.chatSend(text.trim()); setText(''); load() }
  return (
    <div>
      <H sub="Tanya soal studio, API key, atau generate yang gagal.">Chat CS</H>
      <div className="bg-panel border border-line rounded-3xl p-5 mt-6 h-96 overflow-y-auto space-y-2.5">
        {!msgs.length && <p className="text-zinc-500 text-sm font-display italic">Belum ada pesan. Ada yang bisa dibantu?</p>}
        {msgs.map(m => (
          <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${m.sender === 'user' ? 'bg-gold text-ink' : 'bg-ink border border-line text-zinc-200'}`}>
              {m.message}<div className="text-[10px] opacity-60 mt-1">{m.created_at}</div>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2 mt-3">
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Tulis pesan…"
          className="flex-1 bg-panel border border-line focus:border-gold/60 outline-none rounded-full px-5 py-3 text-sm" />
        <button className="bg-gold hover:bg-gold-light text-ink font-bold px-7 rounded-full transition">Kirim</button>
      </form>
    </div>
  )
}

function Notifikasi({ notifs, reload }) {
  return (
    <div>
      <div className="flex flex-wrap justify-between items-start gap-3">
        <H>Notifikasi</H>
        <button onClick={async () => { await api.markRead(); reload() }} className="border border-line px-5 py-2.5 rounded-full text-sm font-semibold hover:border-gold/50 transition">Tandai Semua Dibaca</button>
      </div>
      <div className="space-y-2.5 mt-6">
        {!notifs.length && <p className="text-zinc-500 text-sm">Belum ada notifikasi.</p>}
        {notifs.map(n => (
          <div key={n.id} className={`bg-panel border rounded-2xl px-5 py-4 text-sm ${n.is_read ? 'border-line text-zinc-500' : 'border-gold/50'}`}>
            <div className="font-semibold text-cream">{n.title}</div>
            <div className="mt-0.5 leading-relaxed">{n.body}</div>
            <div className="text-[11px] text-zinc-600 mt-1.5">{n.created_at}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
