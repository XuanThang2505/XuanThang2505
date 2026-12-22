/**
 * Tiny Web Audio sound kit – every sound is synthesised, no files needed.
 * Volumes are deliberately soft for little ears.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
/** Everything the app plays (effects, music, voice clips) goes through this one node: the volume a parent chose. */
let out: GainNode | null = null
let userVolume = 1
let musicGain: GainNode | null = null
/** Turns the music down while a voice is speaking (see duckMusic). */
let musicDuck: GainNode | null = null
let speaking = 0
let musicTimer: number | null = null
let musicNodes: AudioNode[] = []

/** Called when the audio engine had to be rebuilt (iOS can leave it dead after a call / lock). */
let onRebuilt: (() => void) | null = null
export function setAudioRebuiltHandler(fn: (() => void) | null) {
  onRebuilt = fn
}

function ac(): AudioContext | null {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    out = ctx.createGain()
    out.gain.value = userVolume
    out.connect(ctx.destination)
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(out)
    clockSeen = -1
    frozenChecks = 0
    stale = false
  }
  return ctx
}

/** Shared AudioContext (created on first use). Voice clips play through it too. */
export function getAudioContext() {
  return ac()
}

/** Where voice clips connect: through the parent's volume, like every other sound. */
export function getOutput(): AudioNode | null {
  const c = ac()
  return c ? out : null
}

/** 0 = silent, 1 = full. Set from the parents' corner (Âm thanh / Âm lượng). */
export function setOutputVolume(v: number) {
  userVolume = Math.max(0, Math.min(1, v))
  if (ctx && out) out.gain.setTargetAtTime(userVolume, ctx.currentTime, 0.05)
}
export function getOutputVolume() {
  return userVolume
}

/**
 * iOS sometimes leaves the engine in a "ghost" state after a call, Siri, a timer alarm or another
 * app taking the sound: it says "running" but its clock has stopped and nothing comes out. That
 * was the "sometimes there is no sound at all" bug. A cheap check every 2 s notices the frozen
 * clock; the next tap rebuilds the engine (iOS only allows that inside a tap) and, until then,
 * words are spoken with the iPad's own voice instead of silence.
 */
/**
 * The ghost engine is an iPhone / iPad (WebKit) bug, and the cure – nudging or rebuilding the
 * engine – is only for there. On other machines a stopped clock usually means a broken sound
 * device, where rebuilding the engine can freeze the page (seen on the test servers).
 * Tests switch it on with window.__ghostRecovery = true.
 */
function ghostRecovery() {
  if (typeof navigator === 'undefined') return false
  if ((window as unknown as { __ghostRecovery?: boolean }).__ghostRecovery) return true
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}
let clockSeen = -1
let frozenChecks = 0
/** The clock has moved at least once: only an engine that worked and then froze is a ghost
 *  (a device with no sound output at all never starts its clock, and must not be rebuilt). */
let everTicked = false
/** A ghost is first nudged (suspend + resume inside the tap); only if that fails is it rebuilt. */
let nudged = false
let stale = false
/** At most one rebuild every 20 s: a device with no working speaker would otherwise rebuild on every tap. */
let lastRebuild = -Infinity
const REBUILD_GAP_MS = 20_000
export function audioIsHealthy() {
  return !!ctx && ctx.state === 'running' && !stale
}
if (typeof window !== 'undefined') {
  window.setInterval(() => {
    if (!ctx || audioSleeping || document.hidden || (ctx.state as string) !== 'running') {
      clockSeen = -1
      return
    }
    const t = ctx.currentTime
    // frozen across two checks in a row (4 s): one late tick of the clock is not a ghost
    if (clockSeen >= 0 && t !== clockSeen) {
      everTicked = true
      nudged = false
    }
    frozenChecks = clockSeen >= 0 && t === clockSeen ? frozenChecks + 1 : 0
    stale = ghostRecovery() && everTicked && frozenChecks >= 2
    clockSeen = t
  }, 2000)
}

// A looping silent <audio> tag moves iOS Safari into the "playback" audio session, so Web Audio
// keeps playing even when the ring/silent switch is on (the child's iPad is usually muted).
// It must be real silence with a length: a WAV with no samples, played in a loop, restarts
// without pause and kept the browser busy ~90% of the time (battery, heat, a sluggish app).
// One second of 8 kHz silence loops once a second: nothing to notice.
let silentUrl: string | null = null
function silentWav() {
  if (silentUrl) return silentUrl
  const rate = 8000
  const n = rate // 1 s, 8-bit mono
  const buf = new ArrayBuffer(44 + n)
  const v = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + n, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, rate, true)
  v.setUint32(28, rate, true) // bytes per second
  v.setUint16(32, 1, true)
  v.setUint16(34, 8, true)
  str(36, 'data')
  v.setUint32(40, n, true)
  new Uint8Array(buf, 44).fill(128) // 8-bit silence
  silentUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
  return silentUrl
}
/** only iPhone / iPad need the trick (it is about the silent switch) */
function isIOS() {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}
let keepAlive: HTMLAudioElement | null = null

function setPlaybackSession() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'playback'
  } catch {
    /* not supported */
  }
}

let audioSleeping = false
/** While the app sleeps the silent keep-alive tag is stopped too (it keeps the audio hardware on). */
export function setAudioSleeping(on: boolean) {
  audioSleeping = on
  if (on) {
    stopKeepAlive()
    void ctx?.suspend().catch(() => {})
  } else startKeepAlive()
}

function startKeepAlive() {
  // iOS 17+ has navigator.audioSession, which already plays through the silent switch:
  // no need to keep a silent track running (it costs battery)
  if ((navigator as Navigator & { audioSession?: unknown }).audioSession || !isIOS() || audioSleeping || document.hidden) return
  try {
    if (!keepAlive) {
      keepAlive = new Audio(silentWav())
      keepAlive.loop = true
      keepAlive.setAttribute('playsinline', '')
    }
    void keepAlive.play().catch(() => {})
  } catch {
    /* ignore */
  }
}

function stopKeepAlive() {
  try {
    keepAlive?.pause()
  } catch {
    /* ignore */
  }
}

/**
 * Make sure sound will come out. Safe to call often (every tap, when the app comes back).
 * Handles iOS "suspended" AND "interrupted" (after a lock / call / app switch). If the context
 * will not wake up, it is rebuilt – recorded clips survive because AudioBuffers are not tied to it.
 */
let ensuring: Promise<boolean> | null = null
export function ensureAudio(): Promise<boolean> {
  if (!ensuring) ensuring = ensureAudioNow().finally(() => (ensuring = null))
  return ensuring
}
async function ensureAudioNow(): Promise<boolean> {
  setPlaybackSession()
  let c = ac()
  if (!c) return false
  if ((c.state as string) === 'running') return true
  try {
    await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 1500))])
  } catch {
    /* fall through */
  }
  // Rebuild only when iOS really killed the engine (after a call / lock screen). A context that is
  // merely "suspended" just waits for the next tap – rebuilding it would restart music and stutter.
  const st = c.state as string
  if (st === 'interrupted' || st === 'closed') {
    try {
      await c.close()
    } catch {
      /* ignore */
    }
    resetContext()
    c = ac()
    if (!c) return false
    try {
      await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 1500))])
    } catch {
      /* ignore */
    }
    onRebuilt?.()
  }
  return c.state === 'running'
}

/**
 * iOS lets a sleeping sound engine wake up only inside a tap. The engine falls asleep on its own
 * (app switch, lock screen, a call, Siri, the iPad's audio being taken by another app), and a
 * resume() tried later, outside a tap (when a voice clip is ready), is refused: the recorded
 * English clips then stayed silent until the app was restarted, while the iPad's own voice
 * (Vietnamese) still spoke. So every tap gives the engine a chance to wake up.
 */
let wakeInstalled = false
function wakeOnEveryTap() {
  if (wakeInstalled || typeof window === 'undefined') return
  wakeInstalled = true
  const wake = () => {
    if (audioSleeping || !ctx) return
    if (stale) {
      if (!nudged) {
        // first try: wake the same engine (cheap, keeps the music)
        nudged = true
        frozenChecks = 0
        stale = false
        const c = ctx
        void c.suspend().then(() => c.resume()).catch(() => {})
        return
      }
      // still frozen after the nudge: replace it right here, inside the tap (not again within 20 s)
      if (performance.now() - lastRebuild > REBUILD_GAP_MS) rebuildNow()
      return
    }
    if ((ctx.state as string) === 'running') return
    // called right here, inside the tap: resume() + one silent sample, then the rebuild check
    void unlockAudio()
    void ensureAudio()
  }
  // WebKit only counts touchend / click / pointerup / keydown as a user gesture for audio
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true })
}

/** Close a broken engine and start a fresh one (must run inside a tap on iOS). */
function rebuildNow() {
  lastRebuild = performance.now()
  const old = ctx
  resetContext()
  void old?.close().catch(() => {})
  void unlockAudio()
  onRebuilt?.()
}

/** Forget a dead engine; the next ac() builds a new one. */
function resetContext() {
  ctx = null
  master = null
  out = null
  stale = false
  clockSeen = -1
  frozenChecks = 0
  everTicked = false
  nudged = false
  musicGain = null
  musicDuck = null
  musicNodes = []
  if (musicTimer) window.clearInterval(musicTimer)
  musicTimer = null
}

/** Call inside the first user gesture (iOS Safari policy). */
export async function unlockAudio() {
  wakeOnEveryTap()
  setPlaybackSession()
  startKeepAlive()
  if (ctx && (ctx.state as string) === 'closed') resetContext()
  const c = ac()
  if (!c) return
  if (c.state !== 'running') await c.resume().catch(() => {})
  // Play one silent sample – this is what really unlocks iOS.
  const buf = c.createBuffer(1, 1, 22050)
  const src = c.createBufferSource()
  src.buffer = buf
  src.connect(c.destination)
  src.start(0)
}

function tone(
  freq: number,
  dur: number,
  opts: { type?: OscillatorType; vol?: number; delay?: number; slideTo?: number; attack?: number } = {},
) {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime + (opts.delay ?? 0)
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = opts.type ?? 'sine'
  osc.frequency.setValueAtTime(freq, t)
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t + dur)
  const vol = opts.vol ?? 0.25
  const attack = opts.attack ?? 0.01
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return buf
}

/** Rocket "whoosh" for flying between planets. */
export function playWhoosh() {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c, 1.6)
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 1.2
  bp.frequency.setValueAtTime(250, t)
  bp.frequency.exponentialRampToValueAtTime(2400, t + 0.7)
  bp.frequency.exponentialRampToValueAtTime(300, t + 1.5)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.35)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.55)
  src.connect(bp).connect(g).connect(master)
  src.start(t)
  src.stop(t + 1.6)
  tone(180, 1.2, { type: 'triangle', vol: 0.08, slideTo: 520 })
}

/** Filtered noise burst: water splash (low) or rocket rumble (long). */
function noiseHit(dur: number, f0: number, f1: number, vol: number, q = 0.8) {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c, dur)
  const bp = c.createBiquadFilter()
  bp.type = 'lowpass'
  bp.Q.value = q
  bp.frequency.setValueAtTime(f0, t)
  bp.frequency.exponentialRampToValueAtTime(f1, t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur / 4))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(bp).connect(g).connect(master)
  src.start(t)
  src.stop(t + dur)
}

/** Dolphin lands in the water. */
export function playSplash() {
  noiseHit(0.6, 2200, 300, 0.4)
  tone(320, 0.18, { type: 'sine', vol: 0.08, slideTo: 140, delay: 0.02 })
}

/** Little bubble "bloop" (catching something). */
export function playBubble() {
  tone(420, 0.16, { type: 'sine', vol: 0.18, slideTo: 1100 })
  tone(700, 0.12, { type: 'sine', vol: 0.08, slideTo: 1500, delay: 0.08 })
}

/** Countdown beep (high on "blast off"). */
export function playBeep(high = false) {
  tone(high ? 1320 : 880, high ? 0.5 : 0.22, { type: 'square', vol: 0.06 })
}

/** Rocket engine rumble for the launch. */
export function playRumble() {
  noiseHit(3.2, 900, 120, 0.45, 0.5)
  tone(70, 2.8, { type: 'sawtooth', vol: 0.05, slideTo: 140, attack: 0.4 })
}

/** Comic "POW!" impact. */
export function playPow() {
  noiseHit(0.35, 3000, 200, 0.45, 1)
  tone(140, 0.25, { type: 'square', vol: 0.08, slideTo: 60 })
}

/** Soft "pop" for button taps. */
export function playPop() {
  tone(660, 0.12, { type: 'sine', vol: 0.22, slideTo: 990 })
}

/** Bouncy "boing" when tapping the planet. */
export function playBoing() {
  tone(220, 0.35, { type: 'triangle', vol: 0.2, slideTo: 440 })
  tone(440, 0.25, { type: 'sine', vol: 0.1, delay: 0.05, slideTo: 660 })
}

/** Magic sparkle when a vocab card fires an effect. */
export function playSparkle() {
  const notes = [1046.5, 1318.5, 1568, 2093]
  notes.forEach((f, i) => tone(f, 0.45, { type: 'sine', vol: 0.12, delay: i * 0.07 }))
}

/** Little fanfare when arriving at a planet. */
export function playArrive() {
  ;[523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.1, delay: i * 0.09 }))
}

/** Music level while a voice speaks: low enough that every word is clear. */
const DUCKED = 0.3

/** A voice line starts (true) or ends (false): the music dips under it and comes back after. */
export function duckMusic(on: boolean) {
  speaking = Math.max(0, speaking + (on ? 1 : -1))
  if (!ctx || !musicDuck) return
  musicDuck.gain.setTargetAtTime(speaking > 0 ? DUCKED : 1, ctx.currentTime, on ? 0.08 : 0.4)
}

/** Gentle ambient space pad (generated). */
export function startMusic() {
  const c = ac()
  if (!c || !master || musicGain) return
  musicGain = c.createGain()
  musicGain.gain.setValueAtTime(0.0001, c.currentTime)
  musicGain.gain.exponentialRampToValueAtTime(0.12, c.currentTime + 3)
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 900
  musicDuck = c.createGain()
  musicDuck.gain.value = speaking > 0 ? DUCKED : 1
  musicGain.connect(musicDuck).connect(lp).connect(master)
  musicNodes = [musicDuck, lp]

  // Calm chord loop: Cmaj7 – Am7 – Fmaj7 – G6
  const chords = [
    [130.81, 196.0, 246.94, 329.63],
    [110.0, 164.81, 196.0, 261.63],
    [87.31, 130.81, 174.61, 220.0],
    [98.0, 146.83, 196.0, 246.94],
  ]
  let i = 0
  const playChord = () => {
    if (!musicGain || !ctx) return
    const t = ctx.currentTime
    for (const f of chords[i % chords.length]) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f
      o.detune.value = (Math.random() - 0.5) * 8
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.25, t + 2.5)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 8.5)
      o.connect(g).connect(musicGain)
      o.start(t)
      o.stop(t + 9)
    }
    // A twinkle on top
    const tw = ctx.createOscillator()
    const tg = ctx.createGain()
    tw.frequency.value = chords[i % chords.length][3] * 4
    tg.gain.setValueAtTime(0.0001, t + 1)
    tg.gain.exponentialRampToValueAtTime(0.05, t + 1.05)
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 3)
    tw.connect(tg).connect(musicGain)
    tw.start(t + 1)
    tw.stop(t + 3.2)
    i++
  }
  playChord()
  musicTimer = window.setInterval(playChord, 7000)
}

export function stopMusic() {
  if (musicTimer) window.clearInterval(musicTimer)
  musicTimer = null
  if (musicGain && ctx) {
    const g = musicGain
    g.gain.cancelScheduledValues(ctx.currentTime)
    g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1)
    const nodes = musicNodes
    window.setTimeout(() => {
      g.disconnect()
      nodes.forEach((n) => n.disconnect())
    }, 1200)
  }
  musicGain = null
  musicDuck = null
  musicNodes = []
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopKeepAlive()
      void ctx?.suspend().catch(() => {})
    } else {
      startKeepAlive()
      void ensureAudio()
    }
  })
  // coming back from the back-forward cache (Safari): check the engine again
  window.addEventListener('pageshow', () => void ensureAudio())
  // any touch re-checks the engine (cheap when it is already running)
  window.addEventListener(
    'pointerdown',
    () => {
      if (ctx && (ctx.state as string) !== 'running') void ensureAudio()
    },
    { capture: true, passive: true },
  )
}
