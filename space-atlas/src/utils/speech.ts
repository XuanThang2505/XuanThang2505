/**
 * Speech for little learners.
 *
 * 1. Pre-recorded clips in /audio/en (natural American voice, Kokoro af_heart, made with
 *    scripts/make_voice.py). They are decoded once and played through the Web Audio
 *    context, which iOS lets us use at any time after the first tap.
 * 2. Fallback: Web Speech API, forced to an en-US voice,
 *    so the iPad never reads English with a Vietnamese voice.
 *
 * Vietnamese: a line the family recorded on this iPad first, then a clip shipped with the app in
 * /audio/vi (recorded by a person, see README "Giọng tiếng Việt"), then the iPad's own voice.
 * Vietnamese always comes after the English, a little quieter, so the English stands out.
 * Background music is turned down while anything is being said.
 */
import { audioIsHealthy, duckMusic, ensureAudio, getAudioContext, getOutput, getOutputVolume } from './soundEffects'
import { slugify } from './slug'
import { getVi } from './viRecordings'

export { slugify }
export type SpeechRate = 'slow' | 'normal'

/** The iPad's own English voice (only when a clip is missing): close to the clips' pace. */
const RATE: Record<SpeechRate, number> = { slow: 0.8, normal: 0.95 }
/** The iPad's Vietnamese voice: a touch quicker than its default, so the English is not held up. */
const VI_RATE = 1.08
/** Vietnamese is said a little quieter than the English (English is what the child is learning). */
const VI_LEVEL = 0.7
/** Pause between the English and its Vietnamese meaning. */
const VI_GAP_MS = 250
/** Clip playback speed: recordings are already child-paced; Slow makes them a bit slower. */
const CLIP_RATE: Record<SpeechRate, number> = { slow: 0.88, normal: 1 }

// Natural US voices that match the recorded clips (warm female), then any other en-US voice.
const PREFERRED_EN = [
  'Ava',
  'Samantha',
  'Allison',
  'Nicky',
  'Microsoft Jenny',
  'Microsoft Aria',
  'Google US English',
  'Evan',
  'Nathan',
  'Tom',
  'Aaron',
]
const PREFERRED_VI = ['Linh', 'Google Tiếng Việt', 'Microsoft HoaiMy', 'Microsoft An']

let currentRate: SpeechRate = 'normal'
let enVoice: SpeechSynthesisVoice | null = null
let viVoice: SpeechSynthesisVoice | null = null
let currentSource: AudioBufferSourceNode | null = null
/** Bumped every time speech is interrupted, so queued follow-ups can bail out. */
let generation = 0

const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined

/** Optional debug log (used by the automated tests): set window.__speechLog = [] to record. */
function log(text: string, via: 'clip' | 'synth') {
  ;(window as unknown as { __speechLog?: { text: string; via: string }[] }).__speechLog?.push({ text, via })
}

// ---------------------------------------------------------------- recorded clips
type Lang = 'en' | 'vi'
const manifests: Record<Lang, Record<string, string> | null> = { en: null, vi: null }
const manifestPromises: Partial<Record<Lang, Promise<void>>> = {}
const buffers = new Map<string, AudioBuffer>()
const loading = new Map<string, Promise<AudioBuffer | null>>()

function loadManifest(lang: Lang = 'en') {
  if (!manifestPromises[lang]) {
    manifestPromises[lang] = fetch(`./audio/${lang}/manifest.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { clips?: Record<string, string> } | null) => {
        manifests[lang] = j?.clips ?? {}
      })
      .catch(() => {
        manifests[lang] = {}
      })
  }
  return manifestPromises[lang]!
}

function loadClip(slug: string, lang: Lang = 'en'): Promise<AudioBuffer | null> {
  const key = `${lang}/${slug}`
  if (buffers.has(key)) return Promise.resolve(buffers.get(key)!)
  if (loading.has(key)) return loading.get(key)!
  const ctx = getAudioContext()
  const file = manifests[lang]?.[slug]
  if (!ctx || !file) return Promise.resolve(null)
  const p = fetch(`./audio/${lang}/${file}`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing'))))
    // callback form: older iOS Safari has no promise-based decodeAudioData
    .then((data) => new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(data, res, rej)))
    .then((buf) => {
      buffers.set(key, buf)
      return buf
    })
    .catch(() => null)
  loading.set(key, p)
  return p
}

/**
 * Warm up only the clips needed first (planet names), slowly, when the device is idle.
 * Decoding all ~250 clips at start-up competed with the 3D scene and made the first seconds lag;
 * every other clip is decoded the first time it is needed (a few milliseconds).
 */
export async function preloadVoiceClips(texts: string[]) {
  await loadManifest()
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  for (const t of texts) {
    await new Promise<void>((r) => (idle ? idle(() => r(), { timeout: 1500 }) : setTimeout(r, 120)))
    await loadClip(slugify(t))
  }
}

/**
 * Play a decoded clip. Resolves true when it played to the end, false when the sound engine is
 * asleep and iOS would not wake it outside a tap: the caller then speaks with the iPad's voice,
 * so the child always hears the word.
 */
async function playBuffer(buf: AudioBuffer, rate?: number, onStart?: () => void, level = 1): Promise<boolean> {
  let ctx = getAudioContext()
  if (ctx && ctx.state !== 'running') {
    await ensureAudio()
    ctx = getAudioContext() // may be a new engine if iOS had killed the old one
  }
  // a "ghost" engine (running but its clock stopped) would play nothing: use the iPad's voice
  if (!ctx || ctx.state !== 'running' || !audioIsHealthy()) return false
  const c = ctx
  const dest = getOutput() ?? c.destination
  return new Promise((resolve) => {
    const src = c.createBufferSource()
    src.buffer = buf
    const r = rate ?? CLIP_RATE[currentRate]
    src.playbackRate.value = r
    if (level < 1) {
      const g = c.createGain()
      g.gain.value = level
      src.connect(g).connect(dest)
    } else src.connect(dest)
    let done = false
    duckMusic(true)
    const finish = () => {
      if (done) return
      done = true
      duckMusic(false)
      if (currentSource === src) currentSource = null
      resolve(true)
    }
    src.onended = finish
    // if iOS pauses the engine mid-word, "ended" never comes: never leave the next line waiting
    window.setTimeout(finish, (buf.duration / r) * 1000 + 1500)
    currentSource = src
    onStart?.()
    src.start()
  })
}

/** A line recorded by the family (Settings › Giọng Việt), decoded once and kept. */
const viBuffers = new Map<string, AudioBuffer | null>()
async function familyClip(text: string): Promise<AudioBuffer | null> {
  const key = slugify(text)
  if (viBuffers.has(key)) return viBuffers.get(key)!
  let buf: AudioBuffer | null = null
  try {
    const blob = await getVi(text)
    const ctx = getAudioContext()
    if (blob && ctx) {
      const data = await blob.arrayBuffer()
      buf = await new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(data, res, rej))
    }
  } catch {
    buf = null
  }
  viBuffers.set(key, buf)
  return buf
}
/** Forget cached recordings (after the parent records or deletes a line). */
export function forgetFamilyClip(text: string) {
  viBuffers.delete(slugify(text))
}
/** Play any audio blob right now (the recorder previews a take with this). */
export async function playBlob(blob: Blob) {
  const ctx = getAudioContext()
  if (!ctx) return
  await ensureAudio()
  try {
    const data = await blob.arrayBuffer()
    const buf = await new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(data, res, rej))
    stopSpeaking()
    await playBuffer(buf, 1)
  } catch {
    /* unreadable take – ignore */
  }
}

// ---------------------------------------------------------------- Web Speech fallback
function pickVoices() {
  if (!synth) return
  const voices = synth.getVoices()
  if (!voices.length) return
  const norm = (l: string) => l.replace('_', '-').toLowerCase()
  // the downloadable "Enhanced" / "Premium" versions of a voice sound far more natural: take those first
  const better = (v: SpeechSynthesisVoice) => /premium|enhanced|neural|natural/i.test(v.name + ' ' + v.voiceURI)
  const byName = (names: string[], lang: string) => {
    for (const n of names) {
      const found = voices.filter((x) => x.name.startsWith(n) && norm(x.lang).startsWith(lang))
      const v = found.find(better) ?? found[0]
      if (v) return v
    }
    return null
  }
  const anyOf = (lang: string, exact: boolean) => {
    const found = voices.filter((x) => (exact ? norm(x.lang) === lang : norm(x.lang).startsWith(lang)))
    return found.find(better) ?? found[0] ?? null
  }
  enVoice = byName(PREFERRED_EN, 'en-us') ?? anyOf('en-us', true) ?? byName(PREFERRED_EN, 'en') ?? anyOf('en', false)
  viVoice = byName(PREFERRED_VI, 'vi') ?? anyOf('vi', false)
}

/** iOS fills the voice list late; wait for it (max ~1.5 s) so we never fall back to the system voice. */
async function ensureVoices() {
  if (!synth) return
  for (let i = 0; i < 15 && !synth.getVoices().length; i++) await new Promise((r) => setTimeout(r, 100))
  pickVoices()
}

if (synth) {
  pickVoices()
  synth.addEventListener?.('voiceschanged', pickVoices)
}

function speakWithSynth(text: string, lang: 'en' | 'vi'): Promise<void> {
  return new Promise((resolve) => {
    if (!synth) return resolve()
    const u = new SpeechSynthesisUtterance(lang === 'en' ? text.charAt(0) + text.slice(1).toLowerCase() : text)
    const voice = lang === 'en' ? enVoice : viVoice
    if (voice) u.voice = voice
    u.lang = voice?.lang ?? (lang === 'en' ? 'en-US' : 'vi-VN')
    u.rate = lang === 'en' ? RATE[currentRate] : VI_RATE
    u.pitch = 1
    u.volume = getOutputVolume() * (lang === 'vi' ? VI_LEVEL : 1)
    let done = false
    duckMusic(true)
    const finish = () => {
      if (!done) {
        done = true
        duckMusic(false)
        resolve()
      }
    }
    u.onend = finish
    u.onerror = finish
    setTimeout(finish, 1500 + text.length * 180)
    // sound switched off by a parent: say nothing (and do not wake the iPad's voice)
    if (getOutputVolume() === 0) return finish()
    // iOS leaves the voice "paused" after the app was in the background: it would stay silent
    if (synth.paused) synth.resume()
    synth.speak(u)
  })
}

// ---------------------------------------------------------------- public API
export function setSpeechRate(rate: SpeechRate) {
  currentRate = rate
}

export function hasVietnameseVoice() {
  pickVoices()
  return !!viVoice
}

/** Must be called inside a user gesture (iOS Safari policy). */
export function unlockSpeech() {
  void loadManifest()
  if (!synth) return
  pickVoices()
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    synth.speak(u)
  } catch {
    /* ignore */
  }
}

export function stopSpeaking() {
  generation++
  synth?.cancel()
  if (currentSource) {
    try {
      currentSource.stop()
    } catch {
      /* already stopped */
    }
    currentSource = null
  }
}

/** Play a clip; false if the sound engine could not be woken (the caller uses the iPad's voice). */
async function playClip(text: string, buf: AudioBuffer, rate?: number, level = 1) {
  return playBuffer(buf, rate, () => log(text, 'clip'), level)
}

/** Speak an English word or short phrase (or Vietnamese with lang 'vi'). */
export async function speak(text: string, opts: { lang?: 'en' | 'vi'; interrupt?: boolean } = {}) {
  const lang = opts.lang ?? 'en'
  const synthBusy = !!(synth?.speaking || synth?.pending)
  if (opts.interrupt !== false) stopSpeaking()
  const myGeneration = generation

  if (lang === 'en') {
    await loadManifest()
    const buf = await loadClip(slugify(text))
    if (myGeneration !== generation) return
    if (buf && (await playClip(text, buf))) return
    if (myGeneration !== generation) return
    await ensureVoices()
  } else {
    const fam = await familyClip(text)
    if (myGeneration !== generation) return
    if (fam && (await playClip(text, fam, 1))) return // the family's own voice: as recorded
    if (myGeneration !== generation) return
    await loadManifest('vi')
    const shipped = await loadClip(slugify(text), 'vi')
    if (myGeneration !== generation) return
    if (shipped && (await playClip(text, shipped, undefined, VI_LEVEL))) return
    if (myGeneration !== generation) return
    await ensureVoices()
    // no Vietnamese voice on this device: say nothing rather than read Vietnamese with an English
    // voice (the subtitle is on screen anyway)
    if (!viVoice) return
  }
  // iOS Safari drops an utterance queued right after cancel(): give it a breath.
  if (synthBusy) await new Promise((r) => setTimeout(r, 90))
  if (myGeneration !== generation) return
  log(text, 'synth')
  return speakWithSynth(text, lang)
}

/** English first, then (on by default) the Vietnamese meaning, a little quieter. */
export async function speakBilingual(en: string, vi: string | undefined, withVietnamese: boolean) {
  const first = speak(en)
  const myGeneration = generation
  await first
  if (!withVietnamese || !vi || myGeneration !== generation) return
  await new Promise((r) => setTimeout(r, VI_GAP_MS))
  if (myGeneration !== generation) return
  await speak(vi, { lang: 'vi', interrupt: false })
}

/** Say a list of English words one after another, `gap` seconds apart (PLANETS counting). */
export async function speakSequence(words: string[], gap: number) {
  stopSpeaking()
  const myGeneration = generation
  // Load every clip first: otherwise a clip that decodes faster could jump the queue
  // and the planets would be counted out of order.
  await loadManifest()
  await Promise.all(words.map((w) => loadClip(slugify(w))))
  if (myGeneration !== generation) return
  const start = performance.now()
  for (let i = 0; i < words.length; i++) {
    const wait = start + i * gap * 1000 - performance.now()
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    if (myGeneration !== generation) return
    void speak(words[i], { interrupt: false })
  }
}
