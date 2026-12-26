import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { CATALOG, MODES, PROVIDERS } from './catalog.js'
import { DEFAULT_CONTENT, mergeContent } from './content.js'
import { planParts, cutParts, concatVideos } from './sambung.js'
import { buildCandidates, pickCandidate, allocateParts, isCreditError, estFor } from './lempar.js'

const isVideo = (u) => /\.(mp4|webm|mov)(\?|$)/i.test(u || '')

/* Logo teks Studio AI Mang Awi (dipakai dashboard juga) */
const Logo = ({ className = '' }) => (
  <div className={className}>
    <div className="font-display text-xl tracking-wide text-cream">Studio AI <span className="text-gold italic">Mang Awi</span></div>
    <div className="text-[10px] tracking-widest2 text-zinc-500 uppercase mt-0.5">Foto &middot; Video &middot; Motion</div>
  </div>
)

/* Mark kecil: segitiga play di kotak cream membulat */
const Mark = ({ size = 34, dark = false }) => (
  <span className="inline-grid place-items-center rounded-[10px] shrink-0" style={{ width: size, height: size, background: dark ? '#0b2e2a' : '#f5efe4' }}>
    <svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24" fill="none"><path d="M7 4.5v15l13-7.5-13-7.5Z" fill={dark ? '#f5efe4' : '#d63a2f'} /></svg>
  </span>
)
const Brand = ({ dark = false, center = false }) => (
  <span className={`inline-flex items-center gap-2.5 ${center ? 'justify-center' : ''}`}>
    <Mark dark={dark} />
    <span className={`font-extrabold tracking-tight text-[15px] sm:text-[17px] leading-none whitespace-nowrap ${dark ? 'text-[#123b36]' : 'text-cream'}`}>
      Studio AI <span className="font-display italic font-semibold text-gold">Mang Awi</span>
    </span>
  </span>
)

export default function App() {
  const [user, setUser] = useState(undefined)
  const [view, setView] = useState('landing') // landing | login | register
  const [content, setContent] = useState(DEFAULT_CONTENT)
  useEffect(() => { api.me().then(d => setUser(d.user)).catch(() => setUser(null)) }, [])
  useEffect(() => { api.content().then(d => setContent(mergeContent(d.content))).catch(() => {}) }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [view])
  if (user === undefined) return <div className="min-h-screen grid place-items-center starbg font-display text-gold text-lg">Memuat studio…</div>
  if (!user) {
    if (view === 'login' || view === 'register')
      return <AuthPage mode={view} go={setView} onDone={u => setUser(u)} content={content} />
    return <Landing go={setView} content={content} />
  }
  return <Dashboard user={user} content={content} onContentChange={c => setContent(mergeContent(c))}
    onLogout={async () => { await api.logout().catch(() => {}); setUser(null); setView('landing') }} />
}

/* ---------------- Visual kartu (ilustrasi CSS/SVG, bukan aset pihak lain) ---------------- */
const CharacterArt = () => (
  <svg viewBox="0 0 200 240" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="skyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7c873" /><stop offset="1" stopColor="#e2703a" /></linearGradient>
      <linearGradient id="hillA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2e7d6b" /><stop offset="1" stopColor="#14532d" /></linearGradient>
    </defs>
    <rect width="200" height="240" fill="url(#skyA)" />
    <circle cx="152" cy="52" r="24" fill="#fff3d6" opacity="0.9" />
    <path d="M0 168 Q55 128 105 158 T200 148 V240 H0 Z" fill="url(#hillA)" />
    <path d="M0 198 Q70 168 130 192 T200 186 V240 H0 Z" fill="#0b3d33" opacity="0.85" />
    {/* karakter */}
    <circle cx="100" cy="96" r="26" fill="#f2c29b" />
    <path d="M74 92 a26 26 0 0 1 52 0 l0 -6 a26 20 0 0 0 -52 0 Z" fill="#2b2118" />
    <rect x="76" y="92" width="48" height="7" rx="3.5" fill="#1c1c22" />
    <circle cx="90" cy="98" r="2.6" fill="#241a12" /><circle cx="110" cy="98" r="2.6" fill="#241a12" />
    <path d="M92 110 q8 6 16 0" stroke="#8a5a33" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <path d="M100 122 c-20 0 -30 12 -32 34 l-2 34 h68 l-2 -34 c-2 -22 -12 -34 -32 -34Z" fill="#175e52" />
    <path d="M100 122 l-9 14 h18 Z" fill="#f5efe4" />
    <path d="M68 140 q-18 10 -20 30" stroke="#175e52" strokeWidth="13" fill="none" strokeLinecap="round" />
    <path d="M132 140 q20 -6 26 -26" stroke="#175e52" strokeWidth="13" fill="none" strokeLinecap="round" />
    <circle cx="159" cy="111" r="7" fill="#f2c29b" />
  </svg>
)
const MotionArt = () => (
  <svg viewBox="0 0 200 240" className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="skyB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#134e4a" /><stop offset="1" stopColor="#0b2e2a" /></linearGradient></defs>
    <rect width="200" height="240" fill="url(#skyB)" />
    {[[28, 36], [168, 28], [46, 196], [176, 176], [150, 84], [24, 120]].map(([x, y], i) => (
      <path key={i} d={`M${x} ${y - 7} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z`} fill="#e3c98a" opacity="0.85" />
    ))}
    <path d="M18 176 q40 -34 76 -8" stroke="#e3c98a" strokeWidth="3" fill="none" strokeDasharray="2 9" strokeLinecap="round" opacity="0.8" />
    <path d="M182 66 q-38 30 -72 10" stroke="#f5efe4" strokeWidth="3" fill="none" strokeDasharray="2 9" strokeLinecap="round" opacity="0.55" />
    <circle cx="100" cy="92" r="25" fill="#f2c29b" />
    <path d="M75 88 a25 25 0 0 1 50 0 l0 -6 a25 19 0 0 0 -50 0 Z" fill="#2b2118" />
    <rect x="77" y="88" width="46" height="7" rx="3.5" fill="#1c1c22" />
    <circle cx="91" cy="94" r="2.5" fill="#241a12" /><circle cx="109" cy="94" r="2.5" fill="#241a12" />
    <path d="M92 106 q8 7 16 0" stroke="#8a5a33" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    <path d="M100 118 c-19 0 -29 11 -31 32 l-2 40 h66 l-2 -40 c-2 -21 -12 -32 -31 -32Z" fill="#d63a2f" />
    <path d="M100 118 l-8 13 h16 Z" fill="#f5efe4" />
    <path d="M70 134 q-24 -2 -34 -22" stroke="#d63a2f" strokeWidth="12" fill="none" strokeLinecap="round" />
    <path d="M130 134 q24 -14 28 -38" stroke="#d63a2f" strokeWidth="12" fill="none" strokeLinecap="round" />
    <circle cx="34" cy="109" r="6.5" fill="#f2c29b" /><circle cx="159" cy="93" r="6.5" fill="#f2c29b" />
    <ellipse cx="100" cy="208" rx="52" ry="9" fill="#000" opacity="0.28" />
  </svg>
)

const Polaroid = ({ label, children, className = '', style }) => (
  <figure className={`bg-[#fbf7ee] p-2.5 pb-9 rounded-[6px] shadow-[0_24px_50px_rgba(0,0,0,0.45)] relative ${className}`} style={style}>
    <div className="overflow-hidden rounded-[3px] aspect-[4/5] bg-[#0b2e2a]">{children}</div>
    <figcaption className="absolute bottom-2.5 left-0 right-0 text-center text-[12px] font-semibold text-[#5b4a2f]">{label}</figcaption>
  </figure>
)

/* Komposisi hero: foto + video gerakan -> video vertikal */
function HeroVisual({ compact = false, content = DEFAULT_CONTENT }) {
  const videoSrc = content.hero_video || `${import.meta.env.BASE_URL}hero-motion.mp4`
  return (
    <div className={`relative mx-auto w-full ${compact ? 'max-w-[430px]' : 'max-w-[560px]'}`}>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-3">
        <div className="order-2 sm:order-1 flex flex-row sm:flex-col gap-3 shrink-0">
          <Polaroid label="Foto karakter" className="w-[92px] sm:w-[142px] -rotate-6 floaty">
            {content.hero_image
              ? <img src={content.hero_image} alt="Foto karakter" className="w-full h-full object-cover" />
              : <CharacterArt />}
          </Polaroid>
          <div className="w-[92px] sm:w-[142px] rotate-3 bg-[#fbf7ee] p-2.5 pb-2.5 rounded-[6px] shadow-[0_24px_50px_rgba(0,0,0,0.45)]">
            <div className="relative overflow-hidden rounded-[3px] aspect-[4/3] bg-gradient-to-br from-[#175e52] to-[#0b2e2a] grid place-items-center">
              <span className="w-11 h-11 rounded-full bg-cream/95 grid place-items-center shadow-lg">
                <svg width="16" height="16" viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5-13-7.5Z" fill="#d63a2f" /></svg>
              </span>
              <span className="absolute bottom-1.5 right-2 text-[10px] font-bold text-cream/90">0:15</span>
            </div>
            <div className="text-center text-[12px] font-semibold text-[#5b4a2f] mt-2">Video gerakan</div>
          </div>
        </div>
        <svg className="order-2 hidden sm:block shrink-0 text-gold w-[22px] sm:w-[34px]" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true">
          <path d="M2 12h26M21 4l8 8-8 8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="order-1 sm:order-3 relative shrink-0 w-[190px] sm:w-[205px] rotate-2 floaty-slow">
          <div className="rounded-[22px] overflow-hidden border-[5px] border-[#fbf7ee] shadow-[0_30px_60px_rgba(0,0,0,0.55)] aspect-[9/16] bg-[#0b2e2a]">
            <video
              key={videoSrc}
              className="w-full h-full object-cover"
              src={videoSrc}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="Contoh video gerakan Motion Control"
            />
          </div>
          <span className="absolute -top-3 -right-2 bg-[#d63a2f] text-white text-[11px] font-extrabold tracking-wide px-3 py-1.5 rounded-full shadow-lg rotate-3">Motion Control</span>
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/45 backdrop-blur text-cream text-[11px] font-semibold px-3 py-1 rounded-full">9:16 · siap posting</span>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Landing ---------------- */
function Landing({ go, content = DEFAULT_CONTENT }) {
  const nav = [['#fitur', 'Fitur'], ['#galeri', 'Galeri'], ['#cara', 'Cara Kerja'], ['#faq', 'FAQ']]
  return (
    <div className="min-h-screen starbg text-zinc-100 overflow-x-clip">
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#07211e]/80 border-b border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-4 sm:px-5 h-16 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-2">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="justify-self-start" aria-label="Studio AI Mang Awi"><Brand /></button>
          <nav className="hidden md:flex items-center gap-8 text-sm text-teal-50/75">
            {nav.map(([href, label]) => <a key={href} href={href} className="hover:text-cream transition">{label}</a>)}
          </nav>
          <div className="justify-self-end flex items-center gap-3 sm:gap-5 shrink-0">
            <button onClick={() => go('login')} className="text-sm font-semibold text-cream/90 hover:text-white transition">Masuk</button>
            <button onClick={() => go('register')} className="bg-cream text-[#123b36] hover:bg-white transition font-bold text-sm px-4 sm:px-5 py-2.5 rounded-full shadow">Daftar</button>
          </div>
        </div>
      </header>

      <section className="relative">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 55% 45% at 78% 18%, rgba(227,201,138,0.16), transparent 70%), radial-gradient(ellipse 45% 40% at 12% 30%, rgba(45,140,120,0.35), transparent 70%)' }} />
        <div className="relative max-w-6xl mx-auto px-5 pt-14 pb-16 md:pt-20 md:pb-24 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <div className="inline-flex items-center gap-2 border border-gold/40 bg-gold/10 text-gold-light text-[11px] font-bold tracking-widest2 uppercase px-3.5 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" /> {content.hero_badge}
            </div>
            <h1 className="mt-6 text-cream font-extrabold tracking-tight leading-[1.04] text-[42px] sm:text-6xl">
              {content.hero_title}{' '}
              <span className="font-display italic font-semibold text-gold">{content.hero_accent}</span>
            </h1>
            <p className="mt-5 text-teal-50/75 text-base sm:text-lg leading-relaxed max-w-xl">
              {content.hero_subcopy}
            </p>
            <button onClick={() => go('register')}
              className="mt-8 w-full sm:w-auto sm:min-w-[340px] bg-[#d63a2f] hover:bg-[#e8493c] active:scale-[0.99] transition text-white font-extrabold text-base px-10 py-4 rounded-2xl shadow-[0_16px_40px_rgba(214,58,47,0.4)]">
              {content.hero_cta}
            </button>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-teal-50/60">
              <span>✓ Tanpa pembayaran QRIS</span><span>✓ API key resmi milikmu</span><span>✓ Library pribadi</span>
            </div>
          </div>
          <HeroVisual content={content} />
        </div>
      </section>

      <section id="fitur" className="max-w-6xl mx-auto px-5 pb-16 scroll-mt-24">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-cream">{content.fitur_title} <span className="font-display italic font-semibold text-gold">{content.fitur_accent}</span></h2>
        <div className="grid md:grid-cols-3 gap-5 mt-8">
          {MODES.map((m, i) => (
            <button key={m.id} onClick={() => go('register')} className="text-left bg-white/[0.045] border border-white/10 hover:border-gold/50 hover:bg-white/[0.07] transition rounded-3xl p-7 group">
              <div className="flex items-center justify-between">
                <span className="font-display italic text-gold text-lg">0{i + 1}</span>
                <span className="text-teal-50/40 group-hover:text-gold group-hover:translate-x-1 transition">→</span>
              </div>
              <div className="text-xl font-bold text-cream mt-4">{m.label}</div>
              <p className="text-sm text-teal-50/65 mt-2 leading-relaxed">{m.desc}</p>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-7">
          {CATALOG.map(m => <span key={m.id} className="border border-white/12 bg-white/[0.04] rounded-full px-3.5 py-1.5 text-[13px] text-teal-50/80">{m.name} <span className="text-gold text-[11px] font-bold">{m.badge}</span></span>)}
        </div>
      </section>

      <section id="galeri" className="max-w-6xl mx-auto px-5 pb-16 scroll-mt-24">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-cream">{content.galeri_title} <span className="font-display italic font-semibold text-gold">{content.galeri_accent}</span></h2>
        <p className="text-teal-50/65 mt-3 max-w-2xl leading-relaxed">{content.galeri_subcopy}</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          {[
            ['Motion Control', 'Foto + gerakan', <MotionArt key="a" />, '-rotate-1'],
            ['Buat Foto', 'Prompt jadi gambar', <CharacterArt key="b" />, 'rotate-1'],
            ['Image to Video', 'Foto jadi bergerak', <MotionArt key="c" />, 'rotate-1'],
            ['Motion Control', 'Vertikal 9:16', <CharacterArt key="d" />, '-rotate-1'],
          ].map(([label, sub, art, rot]) => (
            <figure key={label + sub} className={`bg-[#fbf7ee] p-2.5 pb-3 rounded-[8px] shadow-[0_20px_44px_rgba(0,0,0,0.4)] ${rot} hover:rotate-0 transition`}>
              <div className="overflow-hidden rounded-[4px] aspect-[4/5]">{art}</div>
              <figcaption className="pt-2.5 px-1">
                <span className="block text-[13px] font-extrabold text-[#123b36]">{label}</span>
                <span className="block text-[12px] text-[#7a6a4d]">{sub}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="cara" className="border-y border-white/[0.08] bg-black/20 scroll-mt-24">
        <div className="max-w-6xl mx-auto px-5 py-14 grid md:grid-cols-3 gap-9">
          {[['Daftar & masuk', 'Buat akun dengan username dan password sendiri, tanpa ribet.'],
            ['Pasang API key', 'Tempel key resmi Kie.ai, Emix, atau fal.ai — bisa banyak akun, kreditnya tampil.'],
            ['Generate & download', 'Pilih model dan akun, unggah, tulis prompt. Hasil masuk Library.']].map(([t, d], i) => (
            <div key={t}>
              <div className="font-display italic text-gold text-xl">Langkah {i + 1}</div>
              <div className="text-lg font-bold text-cream mt-2">{t}</div>
              <p className="text-sm text-teal-50/65 mt-1.5 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="max-w-3xl mx-auto px-5 py-16 scroll-mt-24">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-cream text-center">{content.faq_title} <span className="font-display italic font-semibold text-gold">{content.faq_accent}</span></h2>
        <div className="mt-9 space-y-3">
          {content.faq_items.map(({ q, a }) => (
            <details key={q} className="group bg-white/[0.045] border border-white/10 rounded-2xl px-5 py-4 open:border-gold/40">
              <summary className="cursor-pointer list-none font-bold text-cream flex justify-between gap-4">{q}<span className="text-gold group-open:rotate-45 transition">+</span></summary>
              <p className="text-sm text-teal-50/70 leading-relaxed mt-2.5">{a}</p>
            </details>
          ))}
        </div>
        <div className="text-center mt-12">
          <button onClick={() => go('register')} className="bg-[#d63a2f] hover:bg-[#e8493c] transition text-white font-extrabold px-10 py-4 rounded-2xl shadow-[0_16px_40px_rgba(214,58,47,0.4)]">Daftar Sekarang →</button>
          <p className="text-xs text-teal-50/45 mt-8">Studio AI Mang Awi · studio.mangawi.my.id · Generate memotong kredit provider milikmu sendiri</p>
        </div>
      </section>
    </div>
  )
}

/* ---------------- Auth halaman penuh split-screen ---------------- */
const IconUser = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6" /></svg>)
const IconLock = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>)
const IconEye = ({ off }) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
)

function AuthPage({ mode, go, onDone, content = DEFAULT_CONTENT }) {
  const login = mode === 'login'
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false)
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try { const d = login ? await api.login(u, p) : await api.register(u, p); onDone(d.user) }
    catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }
  const field = 'w-full bg-white border border-[#ddd5c4] focus:border-[#175e52] focus:ring-4 focus:ring-[#175e52]/10 outline-none rounded-2xl pl-11 pr-11 py-3.5 text-[15px] text-[#123b36] placeholder:text-[#a89a7d] transition'
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Kiri: form off-white */}
      <div className="bg-[#faf6ec] text-[#123b36] flex flex-col px-6 py-7 sm:px-12">
        <div className="flex items-center justify-between">
          <button onClick={() => go('landing')} className="text-sm font-semibold text-[#175e52] hover:text-[#0b2e2a] transition">← Kembali</button>
          <span className="text-xs text-[#a89a7d] hidden sm:block">studio.mangawi.my.id</span>
        </div>
        <form onSubmit={submit} className="w-full max-w-[400px] mx-auto my-auto py-12">
          <div className="text-center"><Brand dark center /></div>
          <h1 className="text-center text-[32px] font-extrabold tracking-tight mt-7">{login ? 'Selamat datang kembali' : 'Buat akun barumu'}</h1>
          <p className="text-center text-sm text-[#6f7d76] mt-2 leading-relaxed">
            {login ? 'Masuk untuk lanjut berkarya di studio.' : 'Satu akun untuk foto, video, dan motion control.'}
          </p>
          <label className="block text-sm font-bold mt-9">Username
            <span className="relative block mt-2">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a89a7d]"><IconUser /></span>
              <input value={u} onChange={e => setU(e.target.value)} required minLength={3} autoComplete="username" autoFocus
                className={field} placeholder="mis. mangawi" />
            </span>
          </label>
          <label className="block text-sm font-bold mt-5">Password
            <span className="relative block mt-2">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a89a7d]"><IconLock /></span>
              <input type={show ? 'text' : 'password'} value={p} onChange={e => setP(e.target.value)} required minLength={6}
                autoComplete={login ? 'current-password' : 'new-password'}
                className={field} placeholder="minimal 6 karakter" />
              <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#a89a7d] hover:text-[#175e52] transition p-1">
                <IconEye off={show} />
              </button>
            </span>
          </label>
          {err && <div className="mt-5 text-sm text-[#b3261e] bg-[#d63a2f]/[0.08] border border-[#d63a2f]/30 rounded-2xl px-4 py-3">{err}</div>}
          <button disabled={busy}
            className="mt-7 w-full bg-[#d63a2f] hover:bg-[#e8493c] active:scale-[0.99] disabled:opacity-50 transition text-white font-extrabold text-base py-4 rounded-2xl shadow-[0_14px_32px_rgba(214,58,47,0.35)]">
            {busy ? 'Memproses…' : login ? 'Masuk' : 'Daftar'}
          </button>
          <p className="text-center text-sm text-[#6f7d76] mt-6">
            {login ? 'Belum punya akun? ' : 'Sudah punya akun? '}
            <button type="button" onClick={() => go(login ? 'register' : 'login')} className="font-extrabold text-[#175e52] hover:text-[#d63a2f] transition">
              {login ? 'Daftar di sini' : 'Masuk di sini'}
            </button>
          </p>
          <p className="text-[12px] text-[#a89a7d] text-center mt-8 leading-relaxed">Akun dan Library terpisah per pengguna.<br />Jangan gunakan password penting yang sama.</p>
        </form>
      </div>

      {/* Kanan: showcase hijau gelap */}
      <div className="hidden lg:flex relative starbg overflow-hidden flex-col justify-center px-14 py-14">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 45% at 70% 15%, rgba(227,201,138,0.18), transparent 70%)' }} />
        <div className="relative">
          <HeroVisual compact content={content} />
          <h2 className="text-center text-cream font-extrabold tracking-tight leading-tight text-4xl mt-12">
            Gerakanmu, karaktermu,<br /><span className="font-display italic font-semibold text-gold">videomu sendiri.</span>
          </h2>
          <p className="text-center text-teal-50/65 mt-4 max-w-md mx-auto leading-relaxed">
            Motion Control, Image to Video, dan Buat Foto dalam satu studio — pakai API key resmi milikmu.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Dashboard (terang ala MotionFly, branding Mang Awi) ---------------- */
const Ico = ({ d, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    {d.map((p, i) => <path key={i} d={p} />)}
  </svg>
)
const ICONS = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5', 'M9.5 21v-6h5v6'],
  motion: ['M4 5c3 3 5-3 8 0s5-3 8 0', 'M4 12c3 3 5-3 8 0s5-3 8 0', 'M4 19c3 3 5-3 8 0s5-3 8 0'],
  video: ['M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z', 'm10 9 5 3-5 3Z'],
  image: ['M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z', 'm3 16 5-5 4 4 3-3 6 6', 'M8.5 8.5h.01'],
  library: ['M4 4h7v7H4Z', 'M13 4h7v7h-7Z', 'M4 13h7v7H4Z', 'M13 13h7v7h-7Z'],
  key: ['M14 10a4 4 0 1 0-4 4c.5 0 1-.1 1.4-.4L13 15h3v3h3v3h2v-2.6L14.6 11.4c.3-.4.4-.9.4-1.4Z', 'M8 12h.01'],
  coin: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 7v10', 'M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.3 0 1.3-1.3 2.2-3 2.2-1.3 0-2.4-.5-3-1.5'],
  chat: ['M21 12a8 8 0 0 1-8 8H4l-1 1V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z', 'M8.5 11h.01M12 11h.01M15.5 11h.01'],
  bell: ['M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7', 'M10 20a2.2 2.2 0 0 0 4 0'],
  shield: ['M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6Z', 'm9 12 2 2 4-4'],
  plus: ['M12 5v14M5 12h14'],
  upload: ['M12 16V4', 'm6 10 6-6 6 6', 'M4 20h16'],
  spark: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z', 'M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z'],
  chev: ['m6 9 6 6 6-6'],
}

function Dashboard({ user, onLogout, content, onContentChange }) {
  const [page, setPage] = useState('beranda')
  const [buatMode, setBuatMode] = useState('motion')
  const [buatKey, setBuatKey] = useState(0)
  const [keys, setKeys] = useState([]); const [notifs, setNotifs] = useState([])
  const [menuOpen, setMenuOpen] = useState(false)
  const loadKeys = () => api.keys().then(d => setKeys(d.keys)).catch(() => {})
  const loadNotifs = () => api.notifications().then(d => setNotifs(d.notifications)).catch(() => {})
  useEffect(() => { loadKeys(); loadNotifs() }, [])
  useEffect(() => { window.scrollTo(0, 0); setMenuOpen(false) }, [page])
  const unread = notifs.filter(n => !n.is_read).length
  const totalBalance = keys.filter(k => k.enabled && k.balance != null).reduce((s, k) => s + Number(k.balance), 0)
  const hasBalance = keys.some(k => k.enabled && k.balance != null)
  const goBuat = (mode) => {
    if (page === 'buat' && buatMode === mode) { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    setBuatMode(mode); setBuatKey(k => k + 1); setPage('buat')
  }
  const isBuat = (mode) => page === 'buat' && buatMode === mode

  const sideItem = (active, onClick, icon, label, badge) => (
    <button key={label} onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 min-h-[46px] rounded-2xl text-[15px] transition ${active ? 'bg-white text-[#123b36] font-extrabold shadow-[0_6px_18px_rgba(18,59,54,0.10)]' : 'text-[#3d5a4e] font-semibold hover:bg-white/60'}`}>
      <span className={active ? 'text-[#0f513f]' : 'text-[#7b9484]'}><Ico d={ICONS[icon]} /></span>
      <span className="flex-1 text-left">{label}</span>
      {!!badge && <span className="bg-[#d63a2f] text-white text-[11px] font-extrabold min-w-[22px] h-[22px] px-1 grid place-items-center rounded-full">{badge}</span>}
    </button>
  )
  const groupLabel = (t) => <div className="px-4 pt-5 pb-1.5 text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#8aa391]">{t}</div>

  const titles = {
    beranda: [`Halo, ${user.username}.`, 'Mau bikin apa hari ini?'],
    buat: [MODES.find(m => m.id === buatMode)?.label || 'Buat', 'Pilih model, akun provider, kasih bahan, lalu generate.'],
    library: ['Library', 'Semua hasil generate milikmu, tersimpan rapi.'],
    kelola: ['Kelola Akun Provider', 'API key resmi milikmu sendiri, bisa banyak akun per provider.'],
    token: ['Beli Token', 'Studio ini tidak menjual token — top up langsung di provider.'],
    chat: ['Chat CS', 'Tanya soal studio, API key, atau generate yang gagal.'],
    notif: ['Notifikasi', 'Kabar generate selesai atau gagal.'],
    admin: ['Administrator', 'Khusus superadmin: konten landing, user, dan statistik.'],
  }
  const [title, subtitle] = titles[page] || titles.beranda

  const bottomNav = [
    ['beranda', 'home', 'Beranda', page === 'beranda', () => setPage('beranda')],
    ['buat', 'plus', 'Buat', page === 'buat', () => goBuat(buatMode)],
    ['library', 'library', 'Library', page === 'library', () => setPage('library')],
    ['kelola', 'key', 'Kelola', page === 'kelola', () => setPage('kelola')],
    ...(user.is_admin ? [['admin', 'shield', 'Admin', page === 'admin', () => setPage('admin')]] : []),
  ]

  return (
    <div className="dashboard-light min-h-screen text-[#1d4038] flex overflow-x-clip">
      {/* Sidebar desktop */}
      <aside className="w-[268px] shrink-0 hidden md:flex flex-col sticky top-0 h-screen overflow-y-auto">
        <div className="px-6 pt-7 pb-2"><Brand dark /></div>
        <nav className="px-3 pb-4">
          {sideItem(page === 'beranda', () => setPage('beranda'), 'home', 'Beranda')}
          {groupLabel('Bikin')}
          {sideItem(isBuat('motion'), () => goBuat('motion'), 'motion', 'Motion Control')}
          {sideItem(isBuat('i2v'), () => goBuat('i2v'), 'video', 'Video')}
          {sideItem(isBuat('foto'), () => goBuat('foto'), 'image', 'Gambar')}
          {groupLabel('Hasilmu')}
          {sideItem(page === 'library', () => setPage('library'), 'library', 'Library')}
          {groupLabel('Akun')}
          {sideItem(page === 'kelola', () => setPage('kelola'), 'key', 'Kelola Provider')}
          {sideItem(page === 'token', () => setPage('token'), 'coin', 'Beli Token')}
          {sideItem(page === 'chat', () => setPage('chat'), 'chat', 'Chat CS')}
          {sideItem(page === 'notif', () => setPage('notif'), 'bell', 'Notifikasi', unread)}
          {!!user.is_admin && sideItem(page === 'admin', () => setPage('admin'), 'shield', 'Administrator')}
        </nav>
        <div className="mt-auto p-4">
          <div className="bg-white rounded-3xl border border-[#e3dbc4] shadow-[0_10px_30px_rgba(18,59,54,0.07)] p-5">
            <div className="text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#8aa391]">Saldo Provider</div>
            <div className="text-[32px] leading-none font-extrabold text-[#123b36] mt-2">
              {hasBalance ? totalBalance.toLocaleString('id-ID') : '—'} <span className="text-sm font-bold text-[#e07b24]">kredit</span>
            </div>
            <div className="text-xs text-[#647a6e] mt-2 leading-relaxed">{hasBalance ? 'dari API key resmi milikmu' : 'Belum ada saldo terbaca. Pasang API key lalu sinkron.'}</div>
            <button onClick={() => setPage('kelola')}
              className="mt-4 w-full bg-[#d63a2f] hover:bg-[#e8493c] active:scale-[0.99] transition text-white font-extrabold py-3 rounded-2xl shadow-[0_12px_26px_rgba(214,58,47,0.30)]">
              Kelola Saldo
            </button>
          </div>
          <div className="flex items-center gap-2 px-2 pt-4 text-sm">
            <span className="font-bold text-[#123b36] truncate">{user.username}</span>
            {!!user.is_admin && <span className="text-[10px] tracking-wider uppercase font-extrabold text-[#0f513f] bg-[#e2f0df] px-2 py-0.5 rounded-full">Superadmin</span>}
            <button onClick={onLogout} className="ml-auto text-[#647a6e] hover:text-[#b3261e] font-semibold transition">Keluar</button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        {/* Topbar */}
        <div className="sticky top-0 z-30 bg-[#f7f5ea]/85 backdrop-blur-md border-b border-[#e6e2cf]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-3">
            <span className="md:hidden"><Mark dark size={36} /></span>
            <div className="min-w-0 flex-1">
              <h1 className="text-[22px] sm:text-[28px] leading-tight font-extrabold tracking-tight text-[#123b36] truncate">{title}</h1>
              <p className="text-[13px] sm:text-sm text-[#647a6e] truncate">{subtitle}</p>
            </div>
            <button onClick={() => setPage('notif')} aria-label="Notifikasi"
              className="relative shrink-0 flex items-center gap-2 bg-white border border-[#e3dbc4] hover:border-[#0f513f] transition rounded-full pl-3.5 pr-4 min-h-[44px] font-bold text-sm text-[#123b36]">
              <Ico d={ICONS.bell} size={18} /><span className="hidden sm:inline">Berita</span>
              {!!unread && <span className="absolute -top-1.5 -right-1.5 bg-[#d63a2f] text-white text-[11px] font-extrabold min-w-[22px] h-[22px] px-1 grid place-items-center rounded-full border-2 border-[#f7f5ea]">{unread}</span>}
            </button>
            <div className="relative shrink-0">
              <button onClick={() => setMenuOpen(o => !o)} aria-label="Menu akun"
                className="flex items-center gap-2.5 bg-white border border-[#e3dbc4] hover:border-[#0f513f] transition rounded-full p-1.5 sm:pr-3.5 min-h-[44px]">
                <span className="w-8 h-8 rounded-full bg-[#0f513f] text-white grid place-items-center font-extrabold text-sm uppercase">{(user.username || '?')[0]}</span>
                <span className="hidden sm:block text-sm font-bold text-[#123b36] max-w-[140px] truncate">{user.username}</span>
                <span className="hidden sm:block text-[#8aa391]"><Ico d={ICONS.chev} size={16} /></span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white border border-[#e3dbc4] rounded-3xl shadow-[0_24px_50px_rgba(18,59,54,0.16)] p-2 z-40">
                  <div className="px-3.5 py-2.5">
                    <div className="font-extrabold text-[#123b36] truncate">{user.username}</div>
                    <div className="text-xs text-[#647a6e]">{user.is_admin ? 'Superadmin' : 'Pengguna studio'} · saldo {hasBalance ? `${totalBalance.toLocaleString('id-ID')} kredit` : 'belum terbaca'}</div>
                  </div>
                  {[['kelola', 'key', 'Kelola Provider'], ['token', 'coin', 'Beli Token'], ['chat', 'chat', 'Chat CS'],
                    ...(user.is_admin ? [['admin', 'shield', 'Administrator']] : [])].map(([id, icon, label]) => (
                    <button key={id} onClick={() => setPage(id)} className="w-full flex items-center gap-3 px-3.5 min-h-[44px] rounded-2xl font-semibold text-[15px] text-[#3d5a4e] hover:bg-[#eef5ea] transition">
                      <Ico d={ICONS[icon]} size={18} />{label}
                    </button>
                  ))}
                  <button onClick={onLogout} className="w-full flex items-center gap-3 px-3.5 min-h-[44px] rounded-2xl font-semibold text-[15px] text-[#b3261e] hover:bg-[#fdeceb] transition">Keluar</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-28 md:pb-10 max-w-6xl mx-auto w-full">
          {page === 'beranda' && <Beranda user={user} content={content} goBuat={goBuat} goLibrary={() => setPage('library')} goKelola={() => setPage('kelola')} />}
          {page === 'buat' && <Buat key={buatKey} initialMode={buatMode} keys={keys} goKelola={() => setPage('kelola')} />}
          {page === 'library' && <Library />}
          {page === 'kelola' && <Kelola keys={keys} reload={loadKeys} />}
          {page === 'token' && <BeliToken />}
          {page === 'chat' && <ChatCS />}
          {page === 'notif' && <Notifikasi notifs={notifs} reload={loadNotifs} />}
          {page === 'admin' && !!user.is_admin && <Administrator user={user} content={content} onContentChange={onContentChange} />}
        </div>
      </main>

      {/* Bottom nav mobile */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e3dbc4] shadow-[0_-10px_30px_rgba(18,59,54,0.10)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} aria-label="Navigasi utama">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${bottomNav.length}, minmax(0,1fr))` }}>
          {bottomNav.map(([id, icon, label, active, onClick]) => (
            <button key={id} onClick={onClick} aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[62px] py-1.5 text-[11px] font-bold transition ${active ? 'text-[#0f513f]' : 'text-[#8aa391]'}`}>
              <span className={`grid place-items-center w-11 h-8 rounded-full transition ${active ? 'bg-[#e2f0df]' : ''}`}>
                <Ico d={ICONS[icon]} size={22} />
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

/* ---------------- Beranda ---------------- */
function Beranda({ content, goBuat, goLibrary, goKelola }) {
  const [jobs, setJobs] = useState(null)
  useEffect(() => { api.library('').then(d => setJobs(d.jobs || [])).catch(() => setJobs([])) }, [])
  const actions = [
    ['motion', 'motion', 'Motion Control', 'Foto karakter + video gerakan jadi video menari.', 'per detik kredit', '#e2f0df', '#0f513f', () => goBuat('motion')],
    ['i2v', 'video', 'Image to Video', 'Satu foto jadi video bergerak dengan suara.', 'mulai ±55 kredit', '#fdeceb', '#b3261e', () => goBuat('i2v')],
    ['foto', 'image', 'Buat Foto', 'Prompt dan foto referensi jadi gambar tajam.', 'mulai ±4 kredit', '#fdf3d7', '#8a5a12', () => goBuat('foto')],
    ['kelola', 'key', 'Kelola Provider', 'Pasang banyak API key, kredit tiap akun tampil.', 'API key resmi', '#e6f0f7', '#1d4e6b', goKelola],
  ]
  const recent = (jobs || []).slice(0, 8)
  const heroVideo = content?.hero_video || `${import.meta.env.BASE_URL}hero-motion.mp4`
  return (
    <div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {actions.map(([id, icon, label, desc, price, bg, fg, onClick]) => (
          <button key={id} onClick={onClick}
            className="text-left bg-white border border-[#e9e2cd] hover:border-[#0f513f] hover:-translate-y-0.5 transition rounded-[26px] p-5 sm:p-6 shadow-[0_10px_30px_rgba(18,59,54,0.05)] min-h-[168px] flex flex-col">
            <span className="w-12 h-12 rounded-2xl grid place-items-center" style={{ background: bg, color: fg }}><Ico d={ICONS[icon]} size={24} /></span>
            <span className="font-extrabold text-[17px] sm:text-lg text-[#123b36] mt-4 leading-tight">{label}</span>
            <span className="text-[13px] text-[#647a6e] leading-relaxed mt-1.5 flex-1">{desc}</span>
            <span className="text-[13px] font-extrabold text-[#0f6a4f] mt-3">{price}</span>
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#e9e2cd] rounded-[28px] shadow-[0_10px_30px_rgba(18,59,54,0.05)] p-5 sm:p-7 mt-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#123b36] flex-1">Contoh hasil &amp; Library terbaru</h2>
          <button onClick={goLibrary} className="border border-[#cfe0cf] hover:border-[#0f513f] transition text-[#0f513f] font-bold text-sm px-4 min-h-[42px] rounded-full">Buka Library</button>
        </div>
        {jobs === null && <p className="text-sm text-[#647a6e] mt-5">Memuat hasil terbaru…</p>}
        {jobs !== null && !recent.length && (
          <div className="grid sm:grid-cols-[180px_1fr] gap-5 items-center mt-5">
            <div className="rounded-3xl overflow-hidden aspect-[3/4] max-w-[180px] w-full bg-[#0b2e2a] relative">
              <video src={heroVideo} autoPlay muted loop playsInline preload="metadata" className="w-full h-full object-cover" aria-label="Contoh hasil Motion Control" />
              <span className="absolute top-2.5 left-2.5 bg-black/55 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">Motion Control</span>
            </div>
            <div>
              <div className="font-extrabold text-lg text-[#123b36]">Belum ada hasil di Library</div>
              <p className="text-sm text-[#647a6e] leading-relaxed mt-1.5 max-w-md">Ini contoh gerakannya. Bikin punyamu sendiri dari foto karakter + video gerakan, hasilnya langsung tersimpan di sini.</p>
              <button onClick={() => goBuat('motion')} className="mt-4 bg-[#d63a2f] hover:bg-[#e8493c] transition text-white font-extrabold px-6 min-h-[48px] rounded-2xl shadow-[0_12px_26px_rgba(214,58,47,0.30)]">Coba Motion Control</button>
            </div>
          </div>
        )}
        {!!recent.length && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 mt-5">
            {recent.map(j => (
              <button key={j.id} onClick={goLibrary} className="text-left group">
                <span className="relative block rounded-3xl overflow-hidden aspect-[3/4] bg-[#eef5ea] border border-[#e9e2cd]">
                  {j.result_url ? (isVideo(j.result_url)
                    ? <video src={j.result_url} muted playsInline preload="metadata" className="w-full h-full object-cover group-hover:scale-[1.03] transition" />
                    : <img src={j.result_url} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.03] transition" />)
                    : <span className="w-full h-full grid place-items-center text-sm font-bold text-[#8aa391] px-3 text-center">{j.status === 'fail' ? 'Generate gagal' : 'Sedang dibikin…'}</span>}
                  <span className="absolute top-2.5 left-2.5 bg-black/55 backdrop-blur text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                    {MODES.find(m => m.id === j.mode)?.label || j.mode}
                  </span>
                  {!!j.credits_used && <span className="absolute bottom-2.5 right-2.5 bg-black/55 backdrop-blur text-white text-[11px] font-bold px-2.5 py-1 rounded-full">{j.credits_used} kredit</span>}
                </span>
                <span className="block text-[13px] font-bold text-[#123b36] mt-2 truncate">{CATALOG.find(m => m.id === j.model_id)?.name || j.model_id}</span>
                <span className="block text-xs text-[#8aa391] truncate">{j.created_at}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const H = ({ children, sub }) => (
  <div><h2 className="text-[26px] sm:text-3xl font-extrabold tracking-tight text-[#123b36]">{children}</h2>{sub && <p className="text-sm text-[#647a6e] mt-1.5 leading-relaxed">{sub}</p>}</div>
)
const StepLabel = ({ n, children, first = false }) => (
  <div className={`flex items-center gap-3 ${first ? 'mt-0' : 'mt-9'} mb-3.5`}>
    <span className="bg-[#0f513f] text-white rounded-full w-8 h-8 grid place-items-center text-sm font-extrabold shrink-0">{n}</span>
    <span className="font-extrabold text-[17px] text-[#123b36]">{children}</span>
  </div>
)

/* ---------------- Buat ---------------- */
function Buat({ initialMode = 'motion', keys, goKelola }) {
  const [mode, setMode] = useState(initialMode)
  const models = CATALOG.filter(m => m.mode === mode)
  const [modelId, setModelId] = useState(() => CATALOG.find(m => m.mode === initialMode).id)
  const model = CATALOG.find(m => m.id === modelId) || models[0]
  const [prompt, setPrompt] = useState('')
  const [ratio, setRatio] = useState(''); const [resolution, setResolution] = useState('')
  const [duration, setDuration] = useState(0); const [orientation, setOrientation] = useState('video'); const [sound, setSound] = useState(false)
  const [images, setImages] = useState([]); const [video, setVideo] = useState(null)
  const [uploads, setUploads] = useState({ foto: null, video: null }) // {name,size,percent,done}
  const [videoMeta, setVideoMeta] = useState(null)
  const uploading = Object.values(uploads).some(u => u && !u.done)
  const [keyChoice, setKeyChoice] = useState('auto')
  // Sambung per bagian (Motion Control): video panjang digenerate per potongan
  const [sambung, setSambung] = useState(false); const [perDetik, setPerDetik] = useState(5)
  // Lempar ke provider lain kalau kredit habis (hanya mode Auto)
  const [lempar, setLempar] = useState(true)
  const [weavyToolId, setWeavyToolId] = useState('')
  const candidatesRef = useRef([])
  const [videoFile, setVideoFile] = useState(null); const [videoDur, setVideoDur] = useState(0)
  const [parts, setParts] = useState([]) // {index,start,end,len,status,jobId,error,keyLabel,credits}
  const partFilesRef = useRef({}); const stopRef = useRef(false)
  const [busy, setBusy] = useState(false); const [status, setStatus] = useState(''); const [result, setResult] = useState(null); const [err, setErr] = useState('')
  const pollRef = useRef(null)
  useEffect(() => () => clearInterval(pollRef.current), [])
  const resetOpts = (m) => { setRatio(m.ratios?.[0] || ''); setResolution(m.resolutions?.[0] || ''); setDuration(m.durations?.[0] || 0); setOrientation(m.orientations?.[0] || 'video') }
  useEffect(() => { resetOpts(model) }, []) // eslint-disable-line
  const pickMode = (id) => { setMode(id); const m = CATALOG.find(x => x.mode === id); setModelId(m.id); resetOpts(m) }
  const pickModel = (m) => { setModelId(m.id); resetOpts(m) }
  const provider = PROVIDERS.find(p => p.id === model.provider)
  const providerKeys = keys.filter(k => k.provider === model.provider && k.enabled)
  const hasKey = providerKeys.length > 0
  const totalCredit = providerKeys.reduce((sum, k) => sum + (k.balance != null ? Number(k.balance) : 0), 0)
  const anyBalance = providerKeys.some(k => k.balance != null)
  const chosenKey = keyChoice === 'auto' ? null : providerKeys.find(k => String(k.id) === keyChoice)
  useEffect(() => { if (keyChoice !== 'auto' && !providerKeys.some(k => String(k.id) === keyChoice)) setKeyChoice('auto') }, [model.provider, keys]) // eslint-disable-line
  const bahanSiap = (!model.needsImage || images.length > 0) && (!model.needsVideo || !!video)
  const providerName = (id) => PROVIDERS.find(p => p.id === id)?.name || id
  const lemparAktif = keyChoice === 'auto' && lempar && model.provider !== 'weavy'
  // Kandidat generate berurutan semua mode (provider terpilih, lalu provider lain)
  const kandidatMotion = buildCandidates({ catalog: CATALOG, keys, selectedModel: model, lempar, keyChoice })
  const hasKeyEff = hasKey || (lemparAktif && kandidatMotion.length > 0)

  const uploadFiles = async (files, setter, single) => {
    setErr(''); const urls = []; const kind = single ? 'video' : 'foto'
    try {
      for (const f of files) {
        setUploads(u => ({ ...u, [kind]: { name: f.name, size: f.size, percent: 0, done: false } }))
        const d = await api.upload(f, (p) => setUploads(u => ({ ...u, [kind]: { name: f.name, size: f.size, percent: p, done: p >= 100 } })))
        urls.push(d.url)
        if (single) {
          setVideoMeta({ name: f.name, size: f.size }); setVideoFile(f); setParts([])
          const obj = URL.createObjectURL(f); const v = document.createElement('video')
          v.preload = 'metadata'; v.onloadedmetadata = () => { setVideoDur(isFinite(v.duration) ? v.duration : 0); URL.revokeObjectURL(obj) }
          v.onerror = () => URL.revokeObjectURL(obj); v.src = obj
        }
      }
      setter(single ? urls[0] : (model.maxImages > 1 ? [...images, ...urls].slice(0, model.maxImages) : urls.slice(0, 1)))
      setUploads(u => ({ ...u, [kind]: { ...u[kind], percent: 100, done: true } }))
    } catch (e) {
      setUploads(u => ({ ...u, [kind]: null })); throw e
    }
  }
  const fmtSize = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`
  const UploadBar = ({ u, label }) => u && (
    <div className="w-full bg-[#fbfdf8] border border-[#dfe8d8] rounded-2xl px-4 py-3">
      <div className="flex justify-between gap-3 text-xs">
        <span className="text-[#2c4f46] font-semibold truncate">{label}: {u.name} <span className="text-[#8aa391]">({fmtSize(u.size)})</span></span>
        <span className={u.done ? 'text-[#15803d] font-extrabold' : 'text-[#0f513f] font-extrabold'}>{u.done ? '✓ Terupload' : `${u.percent}%`}</span>
      </div>
      <div className="h-2 bg-[#e9f3e2] rounded-full mt-2 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${u.done ? 'bg-[#22a35a]' : 'bg-[#0f513f]'}`} style={{ width: `${u.percent}%` }} />
      </div>
    </div>
  )
  const payloadGenerate = (candModel, candProvider, keyId, videoUrl) => ({
    mode, model_id: candModel.id, provider: candProvider, kie_model: candModel.kie || null,
    fal_endpoint: candModel.fal || null, emix_model: candModel.emix || null, fb_model: candModel.fb || null,
    prompt, image_urls: images, video_url: videoUrl,
    ratio: candModel.ratios?.includes(ratio) ? ratio : (candModel.ratios?.[0] || ratio),
    resolution: candModel.resolutions?.includes(resolution) ? resolution : (candModel.resolutions?.[0] || resolution),
    duration: candModel.durations?.includes(duration) ? duration : (candModel.durations?.[0] || duration),
    orientation, sound, weavy_tool_id: weavyToolId.trim(),
    provider_key_id: keyId })
  const generate = async () => {
    setErr(''); setResult(null)
    if (model.needsImage && !images.length) return setErr('Unggah foto terlebih dahulu.')
    if (model.needsVideo && !video) return setErr('Unggah video gerakan terlebih dahulu (3–30 detik).')
    if (!prompt.trim() && mode !== 'motion') return setErr('Tulis prompt terlebih dahulu.')
    if (model.provider === 'weavy' && !weavyToolId.trim()) return setErr('Isi tool_id workflow Weavy kamu dulu (Kelola Provider > Weavy > Tes koneksi menampilkan daftar tool).')
    setBusy(true); setStatus('Mengirim ke provider…')
    // Semua mode: coba kandidat berurutan; kredit habis -> lempar provider lain.
    try {
      const candidates = buildCandidates({ catalog: CATALOG, keys, selectedModel: model, lempar, keyChoice })
      if (!candidates.length) throw new Error(`Belum ada API key ${provider?.name} aktif. Pasang dulu di Kelola Provider.`)
      const len = mode === 'motion' ? (videoDur || 0) : mode === 'i2v' ? (duration || 5) : 0
      const tried = new Set(); let lastCreditErr = ''
      for (;;) {
        const picked = pickCandidate(candidates, len, resolution, tried)
        if (!picked) throw new Error(lastCreditErr
          ? `Kredit habis di semua provider yang tersedia (${lastCreditErr}). Top up atau tambah akun di Kelola Provider.`
          : 'Saldo semua akun yang tersedia tidak cukup untuk generate ini. Top up atau tambah akun di Kelola Provider.')
        const { candidate } = picked
        if (picked.skipped.length || tried.size) {
          const dari = picked.skipped[0]?.candidate || candidates.find(c => tried.has(c.key.id))
          setStatus(`Kredit ${providerName(dari?.provider)} tidak cukup, lanjut ${providerName(candidate.provider)} (${candidate.key.label || providerName(candidate.provider)}) pakai ${candidate.model.name}…`)
        }
        tried.add(candidate.key.id)
        try {
          const d = await api.generate(payloadGenerate(candidate.model, candidate.provider, Number(candidate.key.id), video))
          setStatus(`Sedang generate di ${providerName(candidate.provider)} — biasanya 1–5 menit. Hasil juga tersimpan di Library.`)
          const job = await tungguJob(d.job.id)
          setStatus('Selesai.'); setResult(job); return
        } catch (e) {
          if (!isCreditError(e.message)) throw e
          candidate.key.sisa = 0; lastCreditErr = e.message
        }
      }
    } catch (e) { setStatus(''); setErr(e.message) }
    finally { setBusy(false) }
  }
  /* ---- Sambung per bagian ---- */
  const rencana = (mode === 'motion' && sambung) ? planParts(videoDur, perDetik) : []
  // Rencana alokasi: akun+provider tiap bagian, termasuk lempar ke provider
  // lain bila saldo provider utama tidak cukup untuk semua bagian.
  const alokasi = rencana.length
    ? allocateParts({ parts: rencana, catalog: CATALOG, keys, selectedModel: model, resolution, lempar, keyChoice }) : []
  const setPart = (i, patch) => setParts(ps => ps.map(p => p.index === i ? { ...p, ...patch } : p))
  const tungguJob = async (jobId) => {
    for (;;) {
      await new Promise(r => setTimeout(r, 5000))
      try {
        const s = await api.jobStatus(jobId)
        if (s.job.status === 'success') return s.job
        if (s.job.status === 'fail') throw new Error(s.job.error || 'Generate gagal di provider.')
      } catch (e) { if (e.message && !/Error \d/.test(e.message)) throw e }
    }
  }
  // Generate satu bagian: coba kandidat berurutan dari candidatesRef.
  // Saldo diketahui tidak cukup -> dilewati; gagal karena kredit -> lempar
  // ke akun/provider berikutnya. Error lain langsung gagal (tombol Ulangi).
  const generateBagian = async (p) => {
    if (!candidatesRef.current.length) {
      candidatesRef.current = buildCandidates({ catalog: CATALOG, keys, selectedModel: model, lempar, keyChoice })
    }
    const candidates = candidatesRef.current
    if (!candidates.length) throw new Error(`Belum ada API key ${provider?.name} aktif. Pasang dulu di Kelola Provider.`)
    setPart(p.index, { status: 'generate', error: '' })
    const up = await api.upload(partFilesRef.current[p.index])
    const tried = new Set(); let lastCreditErr = ''
    for (;;) {
      const picked = pickCandidate(candidates, p.len, resolution, tried)
      if (!picked) throw new Error(lastCreditErr
        ? `Kredit habis di semua provider yang tersedia (${lastCreditErr}). Top up atau tambah akun, lalu tekan Ulangi.`
        : 'Saldo semua akun yang tersedia tidak cukup untuk bagian ini. Top up atau tambah akun di Kelola Provider, lalu tekan Ulangi.')
      const { candidate } = picked
      const label = `${providerName(candidate.provider)} (${candidate.key.label || providerName(candidate.provider)})`
      if (picked.skipped.length || tried.size) {
        const dari = picked.skipped[0]?.candidate || candidates.find(c => tried.has(c.key.id))
        const note = `Kredit ${providerName(dari?.provider)} habis, lanjut ${label}${candidate.downgraded ? ` pakai model setara ${candidate.model.name}` : ''}`
        p.note = note; setPart(p.index, { note, keyLabel: label })
        setStatus(`Bagian ${p.index + 1}: ${note}…`)
      } else {
        p.keyLabel = label; setPart(p.index, { keyLabel: label })
      }
      tried.add(candidate.key.id)
      try {
        const d = await api.generate(payloadGenerate(candidate.model, candidate.provider, Number(candidate.key.id), up.url))
        setPart(p.index, { jobId: d.job.id })
        const job = await tungguJob(d.job.id)
        const used = Number(job.credits_used) || picked.est || 0
        if (isFinite(candidate.key.sisa)) candidate.key.sisa -= used
        p.jobId = job.id; p.credits = job.credits_used; p.status = 'selesai'
        setPart(p.index, { status: 'selesai', jobId: job.id, credits: job.credits_used })
        return job
      } catch (e) {
        if (!isCreditError(e.message)) throw e
        candidate.key.sisa = 0; lastCreditErr = e.message
      }
    }
  }
  const sambungHasil = async (plan) => {
    setStatus('Semua bagian selesai. Menyambung jadi satu video…')
    const blobs = []
    for (const p of plan) blobs.push(await api.fetchResultBlob(p.jobId))
    const file = await concatVideos(blobs)
    setStatus('Mengupload video utuh ke Library…')
    const d = await api.saveConcat(file, { model_id: model.id, provider: model.provider, prompt,
      part_job_ids: plan.map(p => p.jobId),
      credits_used: plan.reduce((s, p) => s + (Number(p.credits) || 0), 0) || null })
    setResult(d.job); setStatus('Selesai — video utuh tersimpan di Library.')
  }
  const generateSambung = async () => {
    setErr(''); setResult(null); stopRef.current = false
    if (!images.length) return setErr('Unggah foto karakter terlebih dahulu.')
    if (!videoFile || !rencana.length) return setErr('Unggah video gerakan yang lebih panjang dari detik per bagian.')
    candidatesRef.current = buildCandidates({ catalog: CATALOG, keys, selectedModel: model, lempar, keyChoice })
    const plan = rencana.map((p, i) => {
      const a = alokasi[i]
      const label = a?.candidate ? `${providerName(a.candidate.provider)} (${a.candidate.key.label || providerName(a.candidate.provider)})` : provider?.name
      return { ...p, status: 'menunggu', jobId: null, error: '', keyLabel: label, note: '', credits: null }
    })
    setParts(plan); setBusy(true)
    try {
      setStatus('Memuat pemotong video di browser (sekali saja)…')
      const files = await cutParts(videoFile, rencana, (i, n) => setStatus(`Memotong video: bagian ${i + 1} dari ${n}…`))
      files.forEach((f, i) => { partFilesRef.current[i] = f })
      for (const p of plan) {
        if (stopRef.current) { setStatus('Dihentikan. Bagian yang sudah selesai ada di Library; tekan Ulangi di bagian yang belum untuk lanjut.'); return }
        setStatus(`Generate bagian ${p.index + 1} dari ${plan.length} (${p.start}–${p.end} dtk) pakai ${p.keyLabel}…`)
        try { await generateBagian(p) }
        catch (e) { p.status = 'gagal'; p.error = e.message; setPart(p.index, { status: 'gagal', error: e.message }) }
      }
      if (plan.every(p => p.status === 'selesai')) await sambungHasil(plan)
      else setStatus('Ada bagian yang gagal. Tekan Ulangi pada bagian itu — bagian selesai tidak diulang.')
    } catch (e) { setErr(e.message); setStatus('') }
    finally { setBusy(false) }
  }
  const ulangiBagian = async (p) => {
    setErr(''); setBusy(true)
    try {
      if (!partFilesRef.current[p.index]) {
        setStatus('Memotong ulang video gerakan…')
        const files = await cutParts(videoFile, parts.map(({ index, start, end, len }) => ({ index, start, end, len })))
        files.forEach((f, i) => { partFilesRef.current[i] = f })
      }
      const job = await generateBagian({ ...p })
      const plan = parts.map(x => x.index === p.index ? { ...x, status: 'selesai', jobId: job.id, credits: job.credits_used } : x)
      setParts(plan)
      if (plan.every(x => x.status === 'selesai')) await sambungHasil(plan)
      else setStatus('Bagian itu selesai. Bagian lain yang belum: tekan Ulangi masing-masing.')
    } catch (e) { setPart(p.index, { status: 'gagal', error: e.message }); setErr(e.message) }
    finally { setBusy(false) }
  }
  const Pill = ({ active, onClick, children }) => (
    <button onClick={onClick} className={`px-4 min-h-[42px] rounded-full text-sm border transition ${active ? 'bg-[#0f513f] text-white border-[#0f513f] font-extrabold' : 'bg-white border-[#dfe8d8] text-[#2c4f46] font-semibold hover:border-[#0f513f]'}`}>{children}</button>
  )
  const optGroup = (label, node) => (
    <div><div className="text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#8aa391] mb-2">{label}</div><div className="flex flex-wrap gap-1.5">{node}</div></div>
  )
  const sumRow = (label, value, strong = false) => (
    <div className="flex items-baseline justify-between gap-4 py-2 border-b border-[#f0ead8] last:border-0">
      <span className="text-sm text-[#647a6e]">{label}</span>
      <span className={`text-sm text-right ${strong ? 'font-extrabold text-[#e07b24] text-base' : 'font-bold text-[#123b36]'}`}>{value}</span>
    </div>
  )

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
      {/* Kolom form */}
      <div className="bg-white border border-[#e9e2cd] rounded-[28px] shadow-[0_10px_30px_rgba(18,59,54,0.05)] p-5 sm:p-7 min-w-0">
        <div className="grid grid-cols-3 gap-1.5 bg-[#eef5ea] rounded-full p-1.5" role="tablist" aria-label="Jalur buat">
          {MODES.map(m => (
            <button key={m.id} onClick={() => pickMode(m.id)} role="tab" aria-selected={mode === m.id}
              className={`min-h-[46px] rounded-full text-[13px] sm:text-sm font-extrabold transition px-1 ${mode === m.id ? 'bg-[#0f513f] text-white shadow' : 'text-[#3d5a4e] hover:bg-white/70'}`}>
              {m.label}
            </button>
          ))}
        </div>

        <div className="mt-7"><StepLabel n="1" first>Pilih model</StepLabel></div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {models.map(m => {
            const sel = model.id === m.id
            return (
              <button key={m.id} onClick={() => pickModel(m)} aria-pressed={sel}
                className={`rounded-3xl p-4 text-left border transition min-h-[104px] ${sel ? 'bg-[#0f513f] border-[#0f513f] text-white shadow-[0_14px_30px_rgba(15,81,63,0.30)]' : 'bg-[#fbfdf8] border-[#dfe8d8] hover:border-[#0f513f]'}`}>
                <div className="flex justify-between gap-2">
                  <span className={`font-extrabold leading-tight ${sel ? 'text-white' : 'text-[#123b36]'}`}>{m.name}</span>
                  <span className={`text-[11px] font-extrabold whitespace-nowrap ${sel ? 'text-[#ffb26b]' : 'text-[#e07b24]'}`}>{m.est}</span>
                </div>
                <div className={`text-xs mt-2 ${sel ? 'text-white/75' : 'text-[#8aa391]'}`}>
                  {PROVIDERS.find(p => p.id === m.provider)?.name} · {m.badge}
                  {m.ratios ? ` · ${m.ratios.join(' ')}` : ''}{m.durations ? ` · ${m.durations.join('/')} dtk` : ''}
                </div>
              </button>
            )
          })}
        </div>
        {!hasKey && (
          <div className="mt-4 border border-[#f0d9a8] bg-[#fdf6e0] text-[#8a5a12] rounded-2xl px-4 py-3 text-sm leading-relaxed">
            Belum ada API key {provider?.name} yang aktif.{' '}
            <button onClick={goKelola} className="underline font-extrabold">Pasang di Kelola Provider</button>
          </div>
        )}

        <StepLabel n="2">Pilih akun provider</StepLabel>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#647a6e] mb-3">
          <span>Provider <span className="text-[#123b36] font-extrabold">{provider?.name}</span></span>
          <span>· {providerKeys.length} akun aktif</span>
          <span>· Total kredit <span className="text-[#e07b24] font-extrabold">{anyBalance ? totalCredit.toLocaleString('id-ID') : 'saldo belum dicek'}</span></span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <button onClick={() => setKeyChoice('auto')} aria-pressed={keyChoice === 'auto'}
            className={`rounded-3xl p-4 text-left border transition ${keyChoice === 'auto' ? 'border-[#0f513f] bg-[#e9f4e3] shadow-[0_8px_22px_rgba(15,81,63,0.12)]' : 'bg-[#fbfdf8] border-[#dfe8d8] hover:border-[#0f513f]'}`}>
            <div className="font-extrabold text-[#123b36]">Auto — saldo terbesar {keyChoice === 'auto' && <span className="text-[#0f513f]">✓</span>}</div>
            <div className="text-xs text-[#647a6e] mt-1.5 leading-relaxed">Sistem memilih akun {provider?.name} aktif dengan kredit terbesar.</div>
          </button>
          {providerKeys.map(k => (
            <button key={k.id} onClick={() => setKeyChoice(String(k.id))} aria-pressed={keyChoice === String(k.id)}
              className={`rounded-3xl p-4 text-left border transition ${keyChoice === String(k.id) ? 'border-[#0f513f] bg-[#e9f4e3] shadow-[0_8px_22px_rgba(15,81,63,0.12)]' : 'bg-[#fbfdf8] border-[#dfe8d8] hover:border-[#0f513f]'}`}>
              <div className="flex justify-between gap-2">
                <span className="font-extrabold text-[#123b36] truncate">{k.label || provider?.name} {keyChoice === String(k.id) && <span className="text-[#0f513f]">✓</span>}</span>
                <span className="text-[#e07b24] font-extrabold text-sm whitespace-nowrap">{k.balance != null ? `${Number(k.balance).toLocaleString('id-ID')} kredit` : 'saldo belum dicek'}</span>
              </div>
              <div className="text-xs text-[#8aa391] mt-1.5">{provider?.name} · <code>{k.masked_key}</code></div>
            </button>
          ))}
        </div>
        {!hasKey && <div className="text-xs text-[#8aa391] mt-2">Belum ada akun aktif untuk provider ini.</div>}
        {keyChoice === 'auto' && model.provider !== 'weavy' && (
          <div className="mt-3 flex items-center justify-between gap-4 bg-[#fbfdf8] border border-[#dfe8d8] rounded-3xl px-5 py-4">
            <div>
              <div className="font-extrabold text-[#123b36] text-sm">Lempar ke provider lain kalau kredit habis</div>
              <p className="text-xs text-[#647a6e] leading-relaxed mt-1">
                Kredit {provider?.name} habis, otomatis lanjut ke provider lain yang punya model setara
                di jalur ini dan key aktif (urutan Kie.ai → Emix → fal.ai → FreeBeat). Berlaku Motion Control,
                Image to Video, dan Buat Foto.
              </p>
            </div>
            <button onClick={() => setLempar(s => !s)} aria-pressed={lempar} aria-label="Lempar ke provider lain kalau kredit habis"
              className={`shrink-0 w-14 h-8 rounded-full transition relative ${lempar ? 'bg-[#0f513f]' : 'bg-[#cfdccf]'}`}>
              <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-all ${lempar ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        )}
        {keyChoice !== 'auto' && model.provider !== 'weavy' && (
          <p className="text-xs text-[#8aa391] mt-3 leading-relaxed">
            Akun spesifik dipilih — generate hanya memakai akun itu, tidak dilempar ke provider lain. Pilih Auto untuk mengaktifkan lempar provider.
          </p>
        )}

        {model.provider === 'weavy' && (
          <div className="mt-3 bg-[#fbfdf8] border border-[#dfe8d8] rounded-3xl px-5 py-4">
            <div className="font-extrabold text-[#123b36] text-sm">tool_id workflow Weavy kamu</div>
            <p className="text-xs text-[#647a6e] leading-relaxed mt-1">
              Tool harus sudah dipublish dan dishare ke workspace. Daftar tool_id bisa dilihat di Kelola Provider &gt; Weavy &gt; Tes koneksi.
              Prompt dan bahan foto/video di bawah dipetakan ke input tool; input lain memakai default terbitan tool.
            </p>
            <input value={weavyToolId} onChange={e => setWeavyToolId(e.target.value)} placeholder="mis. wf_xxxxxxxx"
              className="mt-3 w-full bg-white border border-[#dfe8d8] focus:border-[#0f513f] outline-none rounded-2xl px-4 py-3 text-sm" />
          </div>
        )}

        <StepLabel n="3">Kasih bahan</StepLabel>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="bg-[#fbfdf8] border-2 border-dashed border-[#b9d2bd] hover:border-[#0f513f] transition rounded-3xl px-5 py-6 cursor-pointer text-center min-h-[132px] grid place-items-center">
            <span>
              <span className="mx-auto w-11 h-11 rounded-2xl bg-[#e2f0df] text-[#0f513f] grid place-items-center"><Ico d={ICONS.image} size={22} /></span>
              <span className="block font-extrabold text-[#123b36] mt-2.5">
                {model.needsVideo ? 'Foto karakter' : model.needsImage ? 'Foto' : 'Foto referensi (opsional)'}
              </span>
              <span className="block text-xs text-[#8aa391] mt-1">JPG/PNG{model.maxImages > 1 ? ` · maks ${model.maxImages} foto` : ''} · ketuk untuk pilih</span>
            </span>
            <input type="file" accept="image/*" multiple={model.maxImages > 1} className="hidden" onChange={e => uploadFiles([...e.target.files], setImages).catch(x => setErr(x.message))} />
          </label>
          {model.needsVideo && !video && (
            <label className="bg-[#fbfdf8] border-2 border-dashed border-[#b9d2bd] hover:border-[#0f513f] transition rounded-3xl px-5 py-6 cursor-pointer text-center min-h-[132px] grid place-items-center">
              <span>
                <span className="mx-auto w-11 h-11 rounded-2xl bg-[#fdeceb] text-[#b3261e] grid place-items-center"><Ico d={ICONS.video} size={22} /></span>
                <span className="block font-extrabold text-[#123b36] mt-2.5">Video gerakan</span>
                <span className="block text-xs text-[#8aa391] mt-1">MP4/MOV · 3–30 detik · ketuk untuk pilih</span>
              </span>
              <input type="file" accept="video/*" className="hidden" onChange={e => uploadFiles([...e.target.files], setVideo, true).catch(x => setErr(x.message))} />
            </label>
          )}
          {model.needsVideo && video && (
            <div className="bg-[#fbfdf8] border border-[#dfe8d8] rounded-3xl p-3">
              <video src={video} controls muted playsInline className="w-full h-32 object-cover rounded-2xl bg-black" />
              <div className="text-xs mt-2.5 text-[#15803d] font-extrabold">✓ Video terupload</div>
              {videoMeta && <div className="text-xs text-[#647a6e] truncate">{videoMeta.name} ({fmtSize(videoMeta.size)})</div>}
              <div className="flex gap-2 mt-2.5">
                <label className="border border-[#dfe8d8] hover:border-[#0f513f] transition px-4 min-h-[40px] grid place-items-center rounded-full text-xs font-bold text-[#2c4f46] cursor-pointer">
                  Ganti video
                  <input type="file" accept="video/*" className="hidden" onChange={e => uploadFiles([...e.target.files], setVideo, true).catch(x => setErr(x.message))} />
                </label>
                <button onClick={() => { setVideo(null); setVideoMeta(null); setVideoFile(null); setVideoDur(0); setParts([]); setUploads(u => ({ ...u, video: null })) }}
                  className="border border-[#f0b8b3] text-[#b3261e] px-4 min-h-[40px] rounded-full text-xs font-bold">Hapus</button>
              </div>
            </div>
          )}
        </div>
        {!!images.length && (
          <div className="flex flex-wrap gap-3 mt-3">
            {images.map((u, i) => (
              <div key={i} className="relative">
                <img src={u} alt="" className="h-24 w-24 object-cover rounded-3xl border border-[#dfe8d8]" />
                <button onClick={() => setImages(images.filter((_, j) => j !== i))} aria-label="Hapus foto"
                  className="absolute -top-2 -right-2 bg-[#0f513f] text-white rounded-full w-7 h-7 text-sm font-extrabold shadow">×</button>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-2 mt-3">
          <UploadBar u={uploads.foto} label="Foto" />
          <UploadBar u={uploads.video} label="Video" />
        </div>

        <StepLabel n="4">Prompt{mode === 'motion' ? ' (opsional)' : ''}</StepLabel>
        <div className="relative">
          <textarea value={prompt} onChange={e => setPrompt(e.target.value.slice(0, 2500))} rows={4}
            placeholder={mode === 'motion' ? 'Deskripsikan gerakan atau ekspresi (opsional)…' : 'Deskripsikan hasil yang kamu bayangkan…'}
            className="w-full bg-[#fbfdf8] border border-[#dfe8d8] focus:border-[#0f513f] focus:ring-4 focus:ring-[#0f513f]/10 outline-none rounded-3xl p-4 pb-9 text-[15px] leading-relaxed text-[#123b36] placeholder:text-[#a9bda9] transition" />
          <span className="absolute bottom-3 right-4 text-xs text-[#8aa391]">{prompt.length}/2500</span>
        </div>
        <button className="text-[#0f513f] font-extrabold text-sm mt-2 min-h-[40px]"
          onClick={() => prompt && setPrompt(p => p.replace(/\s+/g, ' ').trim() + ', detail tajam, pencahayaan sinematik, kualitas tinggi')}>
          Perbaiki prompt
        </button>

        <div className="flex flex-wrap gap-x-7 gap-y-5 mt-4">
          {model.ratios && optGroup('Rasio', model.ratios.map(r => <Pill key={r} active={ratio === r} onClick={() => setRatio(r)}>{r}</Pill>))}
          {model.resolutions && optGroup('Resolusi', model.resolutions.map(r => <Pill key={r} active={resolution === r} onClick={() => setResolution(r)}>{r}</Pill>))}
          {model.durations && optGroup('Durasi', model.durations.map(d => <Pill key={d} active={duration === d} onClick={() => setDuration(d)}>{d} detik</Pill>))}
          {model.orientations && optGroup('Orientasi', model.orientations.map(o => <Pill key={o} active={orientation === o} onClick={() => setOrientation(o)}>{o === 'video' ? 'Ikut video' : 'Ikut foto'}</Pill>))}
          {model.sound && optGroup('Suara', <><Pill active={!sound} onClick={() => setSound(false)}>Mati</Pill><Pill active={sound} onClick={() => setSound(true)}>Nyala</Pill></>)}
        </div>

        {mode === 'motion' && (
          <div className="mt-6 border border-[#dfe8d8] bg-[#fbfdf8] rounded-3xl p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-extrabold text-[#123b36]">Sambung per bagian</div>
                <p className="text-xs text-[#647a6e] leading-relaxed mt-1 max-w-md">
                  Video gerakan panjang digenerate per potongan, tiap bagian memakai akun provider bergilir
                  (saldo satu akun cukup untuk satu bagian), lalu hasilnya disambung otomatis jadi satu video utuh di Library.
                </p>
              </div>
              <button onClick={() => setSambung(s => !s)} aria-pressed={sambung} aria-label="Sambung per bagian"
                className={`shrink-0 w-14 h-8 rounded-full transition relative ${sambung ? 'bg-[#0f513f]' : 'bg-[#cfdccf]'}`}>
                <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-all ${sambung ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
            {sambung && (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#8aa391] mr-1">Maks detik per bagian</span>
                  {[3, 5, 8, 10].map(d => <Pill key={d} active={perDetik === d} onClick={() => setPerDetik(d)}>{d} detik</Pill>)}
                </div>
                {video && videoDur > 0 && videoDur <= perDetik && (
                  <p className="text-sm text-[#647a6e] mt-3">Video gerakanmu {videoDur.toFixed(1)} detik — cukup sekali generate, tidak perlu disambung.</p>
                )}
                {video && !videoDur && (
                  <p className="text-sm text-[#647a6e] mt-3">Durasi video belum terbaca. Ganti video dengan MP4 supaya rencana bagian bisa dihitung.</p>
                )}
                {!video && <p className="text-sm text-[#647a6e] mt-3">Unggah video gerakan dulu, rencana bagiannya muncul di sini.</p>}
                {rencana.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-bold text-[#123b36]">
                      Video {videoDur.toFixed(1)} detik → {rencana.length} bagian
                      {alokasi.some(a => a.est != null) ? ` · estimasi total ±${alokasi.reduce((s, a) => s + (a.est || 0), 0)} kredit` : ''}
                    </p>
                    {rencana.map((p, i) => {
                      const live = parts.find(x => x.index === p.index)
                      const a = alokasi[i]
                      const cand = a?.candidate
                      const planLabel = cand ? `${providerName(cand.provider)} (${cand.key.label || providerName(cand.provider)})` : provider?.name
                      const st = live?.status
                      return (
                        <div key={p.index} className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-white border border-[#e9f0e2] rounded-2xl px-4 py-2.5 text-sm">
                          <span className="font-extrabold text-[#123b36]">Bagian {i + 1}</span>
                          <span className="text-[#647a6e]">{p.start}–{p.end} dtk</span>
                          {a?.est != null && <span className="text-[#e07b24] font-bold">±{a.est} kredit</span>}
                          <span className="text-[#647a6e]">{live?.keyLabel || planLabel}{cand && cand.provider !== model.provider ? ` · ${cand.model.name}` : ''}{cand?.downgraded ? ' (model setara)' : ''}</span>
                          {a?.kurang && !live && <span className="text-xs font-extrabold text-[#b3261e]">saldo tidak cukup</span>}
                          <span className={`ml-auto font-extrabold ${st === 'selesai' ? 'text-[#15803d]' : st === 'gagal' ? 'text-[#b3261e]' : st === 'generate' ? 'text-[#0f513f]' : 'text-[#8aa391]'}`}>
                            {st === 'selesai' ? '✓ Selesai' : st === 'gagal' ? 'Gagal' : st === 'generate' ? 'Sedang generate…' : 'Menunggu'}
                          </span>
                          {live?.note && <span className="w-full text-xs font-semibold text-[#0f513f]">{live.note}</span>}
                          {st === 'gagal' && (
                            <span className="w-full flex flex-wrap items-center gap-3">
                              <span className="text-xs text-[#b3261e]">{live.error}</span>
                              <button disabled={busy} onClick={() => ulangiBagian(live)}
                                className="text-xs font-extrabold text-white bg-[#d63a2f] hover:bg-[#e8493c] disabled:opacity-40 px-4 min-h-[36px] rounded-full">Ulangi bagian ini</button>
                            </span>
                          )}
                        </div>
                      )
                    })}
                    {alokasi.some(a => a.candidate && a.candidate.provider !== model.provider) && (
                      <p className="text-xs text-[#0f513f] bg-[#e9f4e3] border border-[#b9d2bd] rounded-2xl px-4 py-2.5 leading-relaxed">
                        Saldo {provider?.name} tidak cukup untuk semua bagian — bagian berikutnya otomatis dilempar ke provider lain sesuai rencana di atas.
                      </p>
                    )}
                    {alokasi.some(a => a.kurang) && (
                      <p className="text-xs text-[#8a5a12] bg-[#fdf6e0] border border-[#f0d9a8] rounded-2xl px-4 py-2.5 leading-relaxed">
                        Ada bagian yang saldonya tidak cukup di semua provider yang tersedia. Top up atau tambah akun di Kelola Provider,
                        atau kecilkan maks detik per bagian. Bagian yang cukup tetap bisa digenerate dulu.
                      </p>
                    )}
                    <p className="text-xs text-[#8aa391] leading-relaxed">Sambungan antar bagian bisa sedikit lompat karena tiap bagian digenerate terpisah. Jangan tutup halaman ini selama proses berjalan.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Kolom ringkasan */}
      <div className="space-y-5 lg:sticky lg:top-24 min-w-0">
        <div className="bg-white border border-[#e9e2cd] rounded-[28px] shadow-[0_10px_30px_rgba(18,59,54,0.05)] p-6">
          <h2 className="text-xl font-extrabold tracking-tight text-[#123b36]">Ringkasan</h2>
          <div className="mt-3">
            {sumRow('Jalur', MODES.find(m => m.id === mode)?.label)}
            {sumRow('Model', model.name)}
            {sumRow('Provider', provider?.name)}
            {sumRow('Akun', keyChoice === 'auto' ? 'Auto — saldo terbesar' : (chosenKey?.label || provider?.name))}
            {sumRow('Bahan', bahanSiap ? 'Siap ✓' : 'Belum lengkap')}
            {sumRow('Kredit akun', anyBalance ? `${totalCredit.toLocaleString('id-ID')} kredit` : 'saldo belum dicek')}
            {sumRow('Estimasi biaya', rencana.length && alokasi.some(a => a.est != null) ? `±${alokasi.reduce((s, a) => s + (a.est || 0), 0)} kredit (${rencana.length} bagian)` : model.est, true)}
          </div>
          {!hasKeyEff && <p className="text-[13px] font-semibold text-[#b3261e] mt-3 leading-relaxed">Belum ada API key {provider?.name} aktif. Pasang dulu di Kelola Provider.</p>}
          {!hasKey && hasKeyEff && <p className="text-[13px] font-semibold text-[#0f513f] mt-3 leading-relaxed">Belum ada key {provider?.name}, generate langsung dilempar ke {providerName(kandidatMotion[0]?.provider)}.</p>}
          {hasKeyEff && !bahanSiap && <p className="text-[13px] font-semibold text-[#b3261e] mt-3">Bahan belum lengkap{model.needsVideo ? ': foto karakter + video gerakan' : ': foto'}.</p>}
          <button disabled={busy || uploading || !hasKeyEff} onClick={rencana.length ? generateSambung : generate}
            className="mt-5 w-full bg-[#d63a2f] hover:bg-[#e8493c] active:scale-[0.99] disabled:opacity-40 disabled:active:scale-100 transition text-white font-extrabold text-base min-h-[56px] rounded-2xl shadow-[0_14px_32px_rgba(214,58,47,0.32)]">
            {uploading ? 'Mengupload…' : busy ? 'Sedang Generate…' : rencana.length ? `Generate ${rencana.length} bagian + sambung` : 'Generate'}
          </button>
          {busy && parts.length > 0 && (
            <button onClick={() => { stopRef.current = true; setStatus('Berhenti setelah bagian yang sedang jalan selesai…') }}
              className="mt-3 w-full border border-[#f0b8b3] text-[#b3261e] font-extrabold min-h-[48px] rounded-2xl">Berhenti</button>
          )}
          <p className="text-xs text-[#8aa391] text-center mt-3 leading-relaxed">Biaya memotong saldo provider kamu sendiri.</p>
          {err && <div className="mt-4 text-sm text-[#b3261e] bg-[#fdeceb] border border-[#f0b8b3] rounded-2xl px-4 py-3 leading-relaxed">{err}</div>}
        </div>

        <div className="bg-white border border-[#e9e2cd] rounded-[28px] shadow-[0_10px_30px_rgba(18,59,54,0.05)] p-6">
          <h2 className="text-xl font-extrabold tracking-tight text-[#123b36]">Sedang dibikin</h2>
          {!status && !result && (
            <div className="bg-[#eef5ea] rounded-3xl p-5 mt-4 text-center">
              <span className="mx-auto w-12 h-12 rounded-2xl bg-white text-[#0f513f] grid place-items-center shadow-sm"><Ico d={ICONS.spark} size={24} /></span>
              <p className="text-sm text-[#647a6e] leading-relaxed mt-3">Belum ada yang sedang dibikin. Hasil generate muncul di sini dan tersimpan di Library.</p>
            </div>
          )}
          {status && (
            <div className="flex items-start gap-3 mt-4">
              {busy && <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full border-[3px] border-[#cfe0cf] border-t-[#0f513f] animate-spin" aria-hidden="true" />}
              <p className="text-sm text-[#2c4f46] leading-relaxed">{status}</p>
            </div>
          )}
          {result?.result_url && (
            <div className="mt-4">
              {isVideo(result.result_url)
                ? <video src={result.result_url} controls playsInline className="w-full max-h-[420px] rounded-3xl bg-black" />
                : <img src={result.result_url} alt="Hasil generate" className="w-full max-h-[420px] object-contain rounded-3xl" />}
              <a href={result.result_url} download target="_blank" rel="noreferrer"
                className="mt-4 flex items-center justify-center bg-[#0f513f] hover:bg-[#176b52] transition text-white font-extrabold min-h-[50px] rounded-2xl">Download Hasil</a>
              <p className="text-xs text-[#8aa391] text-center mt-2.5">Segera download — URL provider dapat kedaluwarsa ±24 jam.</p>
            </div>
          )}
        </div>
      </div>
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
      <div className="flex flex-wrap gap-2">
        {[['', 'Semua'], ...MODES.map(m => [m.id, m.label])].map(([id, label]) => (
          <button key={id} onClick={() => { setFilter(id); load(id) }}
            className={`px-4 py-1.5 rounded-full text-sm border transition ${filter === id ? 'bg-gold text-ink border-gold font-semibold' : 'bg-panel border-line text-zinc-300'}`}>{label}</button>
        ))}
      </div>
      {!jobs.length && <p className="text-zinc-500 mt-10 text-sm">Belum ada hasil. Mulai dari menu Buat.</p>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 mt-6">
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#647a6e] leading-relaxed max-w-xl">Saat generate, sistem memilih key aktif dengan saldo terbesar. Key tersimpan terenkripsi dan tampil tersamar.</p>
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
                        <input type="checkbox" checked={!!k.enabled} onChange={async e => { await api.toggleKey(k.id, e.target.checked); reload() }} className="accent-[#0f513f]" /> Aktif
                      </label>
                      {p.id === 'weavy' && <button onClick={async () => {
                        try { const d = await api.testKey(k.id)
                          setMsg(d.tools?.length ? `Token Weavy nyambung. Tool di workspace: ${d.tools.map(t => `${t.name} (${t.id})`).join(', ')}` : 'Token Weavy nyambung, tapi belum ada tool terpublish yang dishare ke workspace.')
                        } catch (e) { setMsg(e.message) }
                      }} className="text-gold text-xs font-semibold underline underline-offset-4">Tes koneksi</button>}
                      <button onClick={async () => { if (confirm('Hapus key ini?')) { await api.deleteKey(k.id); reload() } }} className="text-red-300 text-xs font-semibold">Hapus</button>
                    </div>
                  ))}
                  {!keys.some(k => k.provider === p.id) && <div className="text-xs text-zinc-600">Belum ada key terpasang.</div>}
                </div>
                <div className="flex flex-col md:flex-row gap-2 mt-4">
                  <input placeholder="Label (mis. Akun utama)" value={forms[p.id]?.label || ''}
                    onChange={e => setForms({ ...forms, [p.id]: { ...forms[p.id], label: e.target.value } })}
                    className="bg-ink border border-line focus:border-gold/60 outline-none rounded-xl px-3.5 py-2.5 text-sm md:w-52" />
                  <input placeholder={p.id === 'weavy' ? 'Tempel API token Weavy (Settings > API Tokens)…' : `Tempel API key ${p.name}…`} type="password" value={forms[p.id]?.api_key || ''}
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
      <div className="bg-panel border border-line rounded-3xl p-7 text-sm space-y-4 leading-relaxed">
        <p className="text-zinc-300">Kredit generate berasal dari saldo API key resmi milikmu sendiri. Top up langsung di provider:</p>
        <ul className="space-y-3 text-zinc-400">
          <li><span className="text-cream font-semibold">Kie.ai</span> (utama) — pay-as-you-go, kredit tidak kedaluwarsa. <a className="text-gold underline underline-offset-4" href="https://kie.ai/pricing" target="_blank" rel="noreferrer">kie.ai/pricing</a></li>
          <li><span className="text-cream font-semibold">fal.ai</span> (cadangan) — isi saldo di dashboard billing. <a className="text-gold underline underline-offset-4" href="https://fal.ai/dashboard/billing" target="_blank" rel="noreferrer">fal.ai/dashboard/billing</a></li>
          <li><span className="text-cream font-semibold">Emix</span> — top up di dashboard Emix akunmu. <a className="text-gold underline underline-offset-4" href="https://emix.ai/pricing" target="_blank" rel="noreferrer">emix.ai/pricing</a></li>
          <li><span className="text-cream font-semibold">FreeBeat</span> — kredit dari akun freebeat.ai kamu.</li>
          <li><span className="text-cream font-semibold">Weavy (Figma Weave)</span> — kredit workspace Weave, butuh paket Pro ke atas.</li>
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
      <div className="bg-panel border border-line rounded-3xl p-5 h-96 overflow-y-auto space-y-2.5">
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
      <div className="flex flex-wrap justify-end items-start gap-3">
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

/* ---------------- Administrator (superadmin) ---------------- */
function Administrator({ user, content, onContentChange }) {
  const [form, setForm] = useState(() => ({ ...content }))
  const [faq, setFaq] = useState(() => content.faq_items.map(i => ({ ...i })))
  const [users, setUsers] = useState([]); const [stats, setStats] = useState(null)
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false); const [uploading, setUploading] = useState(null) // {field, percent}
  const load = () => api.adminOverview().then(d => {
    const merged = mergeContent(d.content)
    setForm(merged); setFaq(merged.faq_items.map(i => ({ ...i })))
    setUsers(d.users || []); setStats(d.stats || null)
  }).catch(e => setErr(e.message))
  useEffect(() => { load() }, []) // eslint-disable-line
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const save = async () => {
    setSaving(true); setMsg(''); setErr('')
    try {
      const { faq_items, ...rest } = form
      const d = await api.adminSaveContent({ ...rest, faq_items: faq.filter(i => i.q.trim() && i.a.trim()) })
      onContentChange(d.content); setMsg('Konten tersimpan. Landing langsung memakai konten baru.')
    } catch (e) { setErr(e.message) } finally { setSaving(false) }
  }
  const upload = async (file, field) => {
    if (!file) return
    setMsg(''); setErr(''); setUploading({ field, percent: 0 })
    try {
      const d = await api.adminUpload(file, field, p => setUploading({ field, percent: p }))
      set(field, d.url); onContentChange(d.content)
      setMsg(field === 'hero_video' ? 'Video hero terupload dan langsung dipakai di landing.' : 'Gambar hero terupload dan langsung dipakai di landing.')
    } catch (e) { setErr(e.message) } finally { setUploading(null) }
  }
  const toggleAdmin = async (u) => {
    const next = u.is_admin ? 0 : 1
    if (!confirm(next ? `Jadikan ${u.username} superadmin?` : `Cabut superadmin ${u.username}?`)) return
    setMsg(''); setErr('')
    try {
      const d = await api.adminSetAdmin(u.id, next)
      setUsers(d.users || []); setStats(d.stats || stats)
      setMsg(next ? `${u.username} sekarang superadmin.` : `Superadmin ${u.username} dicabut.`)
    } catch (e) { setErr(e.message) }
  }
  const input = 'w-full bg-ink border border-line focus:border-gold/60 outline-none rounded-xl px-3.5 py-2.5 text-sm text-zinc-100'
  const Field = ({ label, k, area }) => (
    <label className="block text-xs font-semibold text-zinc-400">{label}
      {area
        ? <textarea value={form[k] || ''} onChange={e => set(k, e.target.value)} rows={3} className={`${input} mt-1.5 leading-relaxed`} />
        : <input value={form[k] || ''} onChange={e => set(k, e.target.value)} className={`${input} mt-1.5`} />}
    </label>
  )
  const UploadBox = ({ field, label, accept, hint }) => (
    <div className="bg-ink border border-line rounded-2xl p-4">
      <div className="text-xs font-semibold text-zinc-400">{label}</div>
      {field === 'hero_video' && form.hero_video && <video src={form.hero_video} controls muted playsInline className="w-full h-36 object-cover rounded-xl bg-black mt-3" />}
      {field === 'hero_image' && form.hero_image && <img src={form.hero_image} alt="Gambar hero" className="w-full h-36 object-cover rounded-xl mt-3" />}
      <input value={form[field] || ''} onChange={e => set(field, e.target.value)} placeholder="URL file (kosong = bawaan)" className={`${input} mt-3`} />
      <div className="flex flex-wrap items-center gap-3 mt-3">
        <label className="bg-gold hover:bg-gold-light text-ink font-bold px-5 py-2 rounded-full text-sm cursor-pointer transition">
          {uploading?.field === field ? `Mengupload ${uploading.percent}%` : 'Upload File'}
          <input type="file" accept={accept} className="hidden" disabled={!!uploading}
            onChange={e => { upload(e.target.files[0], field); e.target.value = '' }} />
        </label>
        <span className="text-[11px] text-zinc-500">{hint}</span>
      </div>
      {uploading?.field === field && (
        <div className="h-2 bg-panel rounded-full mt-3 overflow-hidden">
          <div className="h-full bg-gold rounded-full transition-all" style={{ width: `${uploading.percent}%` }} />
        </div>
      )}
    </div>
  )
  const statCards = stats ? [
    ['Total User', stats.users], ['Superadmin', stats.admins],
    ['Total Job', stats.jobs], ['Job Hari Ini', stats.jobs_today],
    ['Sukses', stats.jobs_status?.success || 0], ['Diproses', stats.jobs_status?.processing || 0],
    ['Gagal', stats.jobs_status?.fail || 0], ['Kredit Terpakai', Number(stats.credits_used || 0).toLocaleString('id-ID')],
  ] : []
  return (
    <div>
      {msg && <div className="mt-4 text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl px-4 py-3">{msg}</div>}
      {err && <div className="mt-4 text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3">{err}</div>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-7">
        {statCards.map(([label, v]) => (
          <div key={label} className="bg-panel border border-line rounded-2xl p-4">
            <div className="text-[10px] tracking-widest2 uppercase text-zinc-500">{label}</div>
            <div className="font-display text-3xl text-gold mt-1">{v}</div>
          </div>
        ))}
        {!stats && <p className="text-zinc-500 text-sm">Memuat statistik…</p>}
      </div>
      {stats && (
        <p className="text-xs text-zinc-500 mt-3">
          Job per jalur: Buat Foto {stats.jobs_mode?.foto || 0} · Image to Video {stats.jobs_mode?.i2v || 0} · Motion Control {stats.jobs_mode?.motion || 0}
          {' '}· API key provider tersimpan: {stats.provider_keys}
        </p>
      )}

      <div className="bg-panel border border-line rounded-3xl p-6 mt-7">
        <div className="font-display text-xl text-cream">Section Hero</div>
        <div className="grid md:grid-cols-2 gap-4 mt-5">
          <Field label="Badge atas judul" k="hero_badge" />
          <Field label="Teks tombol CTA" k="hero_cta" />
          <Field label="Judul hero" k="hero_title" />
          <Field label="Kata aksen (italic emas)" k="hero_accent" />
        </div>
        <div className="mt-4"><Field label="Subcopy hero" k="hero_subcopy" area /></div>
        <div className="grid md:grid-cols-2 gap-4 mt-5">
          <UploadBox field="hero_video" label="Video gerakan hero" accept="video/*" hint="MP4/WebM/MOV, maks 100 MB. Tampil di kartu video hero + login/daftar." />
          <UploadBox field="hero_image" label="Gambar foto karakter hero" accept="image/*" hint="JPG/PNG/WebP/GIF, maks 20 MB. Kosong = ilustrasi bawaan." />
        </div>
      </div>

      <div className="bg-panel border border-line rounded-3xl p-6 mt-5">
        <div className="font-display text-xl text-cream">Judul Section</div>
        <div className="grid md:grid-cols-2 gap-4 mt-5">
          <Field label="Judul Fitur" k="fitur_title" />
          <Field label="Aksen Fitur" k="fitur_accent" />
          <Field label="Judul Galeri" k="galeri_title" />
          <Field label="Aksen Galeri" k="galeri_accent" />
          <Field label="Judul FAQ" k="faq_title" />
          <Field label="Aksen FAQ" k="faq_accent" />
        </div>
        <div className="mt-4"><Field label="Subcopy Galeri" k="galeri_subcopy" area /></div>
      </div>

      <div className="bg-panel border border-line rounded-3xl p-6 mt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-display text-xl text-cream">Item FAQ</div>
          <button onClick={() => setFaq([...faq, { q: '', a: '' }])} className="border border-gold/50 text-gold px-4 py-1.5 rounded-full text-sm font-semibold hover:bg-gold hover:text-ink transition">+ Tambah FAQ</button>
        </div>
        <div className="space-y-4 mt-5">
          {faq.map((item, i) => (
            <div key={i} className="bg-ink border border-line rounded-2xl p-4">
              <div className="flex gap-2">
                <input value={item.q} placeholder="Pertanyaan" onChange={e => setFaq(faq.map((x, j) => j === i ? { ...x, q: e.target.value } : x))} className={input} />
                <button onClick={() => setFaq(faq.filter((_, j) => j !== i))} className="shrink-0 border border-red-500/40 text-red-300 px-3.5 rounded-xl text-sm">Hapus</button>
              </div>
              <textarea value={item.a} placeholder="Jawaban" rows={2} onChange={e => setFaq(faq.map((x, j) => j === i ? { ...x, a: e.target.value } : x))} className={`${input} mt-2 leading-relaxed`} />
            </div>
          ))}
          {!faq.length && <p className="text-zinc-500 text-sm">Belum ada item FAQ. Landing memakai FAQ bawaan bila kosong.</p>}
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="mt-6 bg-gold hover:bg-gold-light disabled:opacity-50 text-ink font-bold px-10 py-3.5 rounded-full transition">
        {saving ? 'Menyimpan…' : 'Simpan Semua Konten'}
      </button>
      <span className="text-xs text-zinc-500 ml-4">Upload video/gambar hero tersimpan otomatis saat upload selesai.</span>

      <div className="bg-panel border border-line rounded-3xl p-6 mt-7">
        <div className="font-display text-xl text-cream">Kelola User</div>
        <div className="space-y-2 mt-5">
          {users.map(u => (
            <div key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 bg-ink border border-line rounded-xl px-4 py-3 text-sm">
              <span className="font-semibold text-cream">{u.username}</span>
              {!!u.is_admin && <span className="text-[10px] tracking-wider uppercase text-gold border border-gold/40 px-2 py-0.5 rounded-full">Superadmin</span>}
              <span className="text-xs text-zinc-500">daftar {u.created_at} · {u.jobs} job</span>
              <span className="ml-auto">
                {u.id === user.id
                  ? <span className="text-xs text-zinc-500">akun kamu</span>
                  : <button onClick={() => toggleAdmin(u)}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition ${u.is_admin ? 'border-red-500/40 text-red-300' : 'border-gold/50 text-gold hover:bg-gold hover:text-ink'}`}>
                      {u.is_admin ? 'Cabut Admin' : 'Jadikan Admin'}
                    </button>}
              </span>
            </div>
          ))}
          {!users.length && <p className="text-zinc-500 text-sm">Belum ada data user.</p>}
        </div>
      </div>
    </div>
  )
}
