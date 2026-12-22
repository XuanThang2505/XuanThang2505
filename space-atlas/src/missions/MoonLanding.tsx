/**
 * LAND ON THE MOON: the child's own rocket (Rocket lab design) comes down over a landing pad.
 * Moon gravity pulls it down (1.62 m/s², real); holding THRUST fires the engine and slows it.
 * Touch the pad slowly → touchdown, the astronaut (the child) steps out and plants a Vietnamese
 * flag, then can walk on the Moon (the Moon landing world, with its real low-gravity jump).
 *
 * Kid rules: no crash and no losing. Too fast → the rocket bounces up ("Bump!") and tries again;
 * after two bumps the engine quietly helps, so the third landing is always soft.
 *
 * Plain DOM + CSS, moved by one rAF loop that writes straight into the DOM; React only hears
 * about the height and speed 8×/s.
 */
import { useEffect, useRef, useState } from 'react'
import { MOON_LINES } from '../data/missionsData'
import { loadRocket } from '../data/storyData'
import { RocketArt } from '../story/Rocket'
import { MeAstronaut } from '../me/MeAstronaut'
import { PlanetBall2D } from '../games/PlanetBall2D'
import { TopBar, type Say } from '../games/ui'
import { playBoing, playPop, playSparkle, playWhoosh } from '../utils/soundEffects'
import { stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'

/** Moon gravity and the engine, in m/s² (the engine wins: holding it slows the rocket and lifts it). */
export const MOON_G = 1.62
const THRUST = 3.4
const START_ALT = 150
const START_V = -5
/** A touchdown at or below this speed (m/s) is soft. */
export const SAFE_SPEED = 3
const MAX_ALT = 190

type Phase = 'ready' | 'fly' | 'landed' | 'flag'

export function MoonLanding({ stars, onBack, onStar, onSay, onWalk }: { stars: number; onBack: () => void; onStar: () => void; onSay: Say; onWalk: () => void }) {
  const L = useLayout()
  const c = L.compact
  const [phase, setPhase] = useState<Phase>('ready')
  const [thrust, setThrust] = useState(false)
  const [hud, setHud] = useState({ alt: START_ALT, v: START_V })
  const thrustRef = useRef(false)
  const alive = useRef(true)
  const rocket = useRef<HTMLDivElement>(null)
  const sim = useRef({ alt: START_ALT, v: START_V, bumps: 0, warned: false, praised: false })
  const design = useRef(loadRocket()).current
  // lines said one after another; a newer chain (the child did something) replaces the older one
  const chain = useRef(0)
  const sayChain = (...lines: { en: string; vi: string }[]) => {
    const id = ++chain.current
    void (async () => {
      for (const l of lines) {
        if (!alive.current || chain.current !== id) return
        await onSay(l.en, l.vi)
      }
    })()
  }
  const introTimer = useRef(0)

  useEffect(() => {
    alive.current = true
    introTimer.current = window.setTimeout(() => sayChain(MOON_LINES.intro), 400)
    return () => {
      alive.current = false
      window.clearTimeout(introTimer.current)
      stopSpeaking()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSay])

  const rocketSize = c ? 110 : 180
  // the top of the landing pad, in px from the top of the screen (on a wide iPad a bit higher, so
  // the end panel fits under the astronaut's feet)
  const groundY = L.h * (c || L.portrait ? 0.8 : 0.75)
  const topY = L.h * 0.2 + rocketSize
  const pxPerM = (groundY - topY) / START_ALT
  /** where the rocket's bottom is drawn for a height */
  const yFor = (alt: number) => groundY - Math.min(alt, START_ALT + 20) * pxPerM - rocketSize

  const start = () => {
    if (phase !== 'ready' && phase !== 'flag') return
    playPop()
    window.clearTimeout(introTimer.current) // a quick tap: the welcome line must not cut this one
    sim.current = { alt: START_ALT, v: START_V, bumps: 0, warned: false, praised: false }
    setHud({ alt: START_ALT, v: START_V })
    setPhase('fly')
    sayChain(MOON_LINES.hold)
  }

  // the descent: one loop
  useEffect(() => {
    if (phase !== 'fly') return
    let raf = 0
    let last = performance.now()
    let shown = 0
    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = sim.current
      // after two bumps the engine helps by itself, so the next landing is always soft
      const assist = s.bumps >= 2 && s.v < -(SAFE_SPEED - 0.8)
      const firing = thrustRef.current || assist
      s.v += ((firing ? THRUST : 0) - MOON_G) * dt
      s.alt += s.v * dt
      if (s.alt > MAX_ALT) {
        s.alt = MAX_ALT
        s.v = Math.min(0, s.v)
      }
      if (!s.warned && s.alt < 70 && s.v < -7) {
        s.warned = true
        sayChain(MOON_LINES.slow)
      }
      if (!s.praised && firing && !assist && s.alt < 45 && s.v > -SAFE_SPEED && s.v < 0) {
        s.praised = true
        sayChain(MOON_LINES.good)
      }
      if (s.alt <= 0) {
        const speed = -s.v
        s.alt = 0
        if (speed <= SAFE_SPEED) {
          s.v = 0
          cancelAnimationFrame(raf)
          if (rocket.current) rocket.current.style.transform = `translate(-50%, ${yFor(0)}px)`
          setHud({ alt: 0, v: -speed })
          setPhase('landed')
          return
        }
        // too fast: bounce back up (never a crash) and try again
        s.bumps++
        s.v = Math.min(7, speed * 0.45)
        s.warned = false
        playBoing()
        sayChain(MOON_LINES.bump)
      }
      if (rocket.current) rocket.current.style.transform = `translate(-50%, ${yFor(s.alt)}px)`
      if (now - shown > 125) {
        shown = now
        setHud({ alt: s.alt, v: s.v })
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // yFor only depends on the screen size, so the loop restarts when the iPad is turned
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, onSay, L.w, L.h])

  // touchdown: stars, the astronaut steps out, then the flag
  useEffect(() => {
    if (phase !== 'landed') return
    playSparkle()
    onStar()
    onStar()
    onStar()
    sayChain(MOON_LINES.touchdown, MOON_LINES.tapFlag)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, onStar])

  const plantFlag = () => {
    if (phase !== 'landed') return
    playSparkle()
    setPhase('flag')
    sayChain(MOON_LINES.flag, MOON_LINES.jump)
  }

  const held = (on: boolean) => () => {
    if (thrustRef.current === on) return
    thrustRef.current = on
    setThrust(on)
    if (on) playWhoosh()
  }
  useEffect(() => {
    if (phase !== 'fly') {
      thrustRef.current = false
      setThrust(false)
    }
  }, [phase])

  const speed = Math.abs(hud.v)
  const falling = hud.v < 0
  const gauge = !falling || speed <= SAFE_SPEED ? { e: '🐢', t: 'SLOW', cls: 'bg-emerald-500' } : speed <= 7 ? { e: '🐇', t: 'FAST', cls: 'bg-amber-500' } : { e: '🔥', t: 'TOO FAST', cls: 'bg-rose-600' }
  const padW = rocketSize * 1.3
  const landed = phase === 'landed' || phase === 'flag'
  const flying = phase === 'fly'
  const dust = flying && thrust && hud.alt < 25

  return (
    <div className="absolute inset-0 z-40 overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#1e1b4b_0%,#020617_65%)] font-nunito text-white" data-testid="moon-landing" data-phase={phase}>
      {/* stars and the Earth far away */}
      <div className="pointer-events-none absolute inset-0">
        {Array.from({ length: 70 }, (_, i) => (
          <span key={i} className="absolute rounded-full bg-white" style={{ left: `${(i * 37.7) % 100}%`, top: `${(i * 53.3) % 72}%`, width: i % 9 ? 2 : 3, height: i % 9 ? 2 : 3, opacity: 0.35 + ((i * 7) % 60) / 100 }} />
        ))}
      </div>
      <div className="pointer-events-none absolute" style={{ left: '9%', top: c ? '22%' : '20%' }}>
        <PlanetBall2D id="earth" size={c ? 48 : 90} />
        <small className={`mt-1 block text-center font-bold text-sky-200 ${c ? 'text-[10px]' : 'text-sm'}`}>Earth · Trái Đất</small>
      </div>

      {/* the Moon's ground, craters and the landing pad */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0" style={{ top: groundY }}>
        <div className="absolute inset-0 bg-gradient-to-b from-stone-400 via-stone-500 to-stone-700" style={{ borderTopLeftRadius: '50% 18%', borderTopRightRadius: '50% 18%', top: 6 }} />
        {[
          [8, 30, 90],
          [26, 55, 50],
          [70, 25, 110],
          [86, 60, 60],
          [45, 70, 70],
        ].map(([x, y, w], i) => (
          <span key={i} className="absolute rounded-[50%] bg-stone-600/80 shadow-[inset_0_6px_8px_rgba(0,0,0,0.35)]" style={{ left: `${x}%`, top: `${y}%`, width: (w * (c ? 0.6 : 1)), height: (w * (c ? 0.6 : 1)) * 0.35 }} />
        ))}
      </div>
      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ top: groundY - 4, width: padW }}>
        <div className="h-3 rounded-sm border-2 border-slate-900" style={{ background: 'repeating-linear-gradient(90deg,#facc15 0 14px,#0f172a 14px 28px)' }} />
        <span className="absolute -top-2 left-0 h-3 w-3 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
        <span className="absolute -top-2 right-0 h-3 w-3 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
      </div>
      {/* the flag next to the pad */}
      {phase === 'flag' && (
        <div data-testid="moon-flag-up" className="pointer-events-none absolute animate-word-pop" style={{ left: `calc(50% + ${padW * 0.75}px)`, top: groundY - (c ? 70 : 110) }}>
          <div className="relative" style={{ height: c ? 70 : 110, width: c ? 50 : 80 }}>
            <span className="absolute bottom-0 left-0 w-1 rounded bg-slate-200" style={{ height: '100%' }} />
            <span className="absolute left-1" style={{ top: 0, fontSize: c ? 34 : 56, lineHeight: 1 }}>
              🇻🇳
            </span>
          </div>
        </div>
      )}
      {/* the astronaut steps out after touchdown */}
      {landed && (
        <div className="pointer-events-none absolute animate-word-pop" style={{ left: `calc(50% - ${padW * 0.75 + (c ? 50 : 80)}px)`, top: groundY - (c ? 88 : 140) }}>
          <MeAstronaut size={c ? 90 : 140} float={false} cheer={phase === 'flag'} />
        </div>
      )}
      {landed && (
        <div className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 gap-6 text-xl opacity-70" style={{ top: groundY + 30 }}>
          <span>👣</span>
          <span>👣</span>
        </div>
      )}

      {/* the rocket (moved by the loop) */}
      <div ref={rocket} className="absolute left-1/2 top-0 will-change-transform" style={{ transform: `translate(-50%, ${yFor(landed ? 0 : START_ALT)}px)` }} data-testid="moon-rocket">
        <RocketArt design={design} size={rocketSize} flame={flying ? (thrust ? 1 : 0.15) : 0} />
        {dust && (
          <div className="pointer-events-none absolute left-1/2 top-full -translate-x-1/2">
            {[-1, 1].map((d) => (
              <span key={d} className="absolute animate-smoke text-5xl opacity-60" style={{ left: d * 60 - 24, top: Math.max(0, hud.alt) * pxPerM - 20, animationIterationCount: 'infinite' }}>
                💨
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="relative z-10">
        <TopBar onBack={onBack} stars={stars} middle={<div className={`font-black drop-shadow ${c ? 'text-lg' : 'text-4xl'}`}>Land on the Moon! 🌙</div>} />
      </div>

      {/* height and speed */}
      {(flying || landed) && (
        <div className={`pointer-events-none absolute right-2 z-10 flex flex-col items-end gap-2 ${c ? 'top-16' : 'top-28'}`}>
          <div data-testid="moon-alt" className={`rounded-2xl bg-slate-900/85 font-black shadow-lg ${c ? 'px-2 py-1 text-sm' : 'px-4 py-2 text-2xl'}`}>
            📏 {Math.max(0, Math.round(hud.alt))} m
          </div>
          <div data-testid="moon-speed" data-speed={speed.toFixed(1)} className={`rounded-2xl font-black shadow-lg ${gauge.cls} ${c ? 'px-2 py-1 text-sm' : 'px-4 py-2 text-2xl'}`}>
            {gauge.e} {gauge.t}
          </div>
        </div>
      )}

      {/* controls */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-center gap-4 p-4" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
        {phase === 'ready' && (
          <button
            data-testid="moon-go"
            onClick={start}
            className={`animate-glow-ring rounded-full border-4 border-white/70 bg-gradient-to-b from-sky-400 to-indigo-700 font-black shadow-2xl active:scale-90 ${c ? 'h-24 w-24 text-lg' : 'h-36 w-36 text-3xl'}`}
          >
            🌙
            <br />
            LAND!
          </button>
        )}
        {flying && (
          <button
            data-testid="moon-thrust"
            onPointerDown={held(true)}
            onPointerUp={held(false)}
            onPointerLeave={held(false)}
            onPointerCancel={held(false)}
            onContextMenu={(e) => e.preventDefault()}
            className={`ml-auto select-none rounded-full border-4 border-amber-200 bg-gradient-to-b from-amber-400 to-orange-600 font-black shadow-[0_0_40px_rgba(251,191,36,0.7)] active:scale-95 ${c ? 'h-24 w-24 text-base' : 'h-36 w-36 text-2xl'} ${thrust ? 'scale-95 brightness-110' : ''}`}
          >
            🔥
            <br />
            THRUST
          </button>
        )}
        {phase === 'landed' && (
          <button data-testid="moon-flag" onClick={plantFlag} className={`animate-glow-ring rounded-full border-4 border-white/70 bg-gradient-to-b from-rose-500 to-red-700 font-black shadow-2xl active:scale-90 ${c ? 'px-5 py-3 text-base' : 'px-8 py-5 text-2xl'}`}>
            🇻🇳 PLANT THE FLAG
          </button>
        )}
        {phase === 'flag' && (
          <div data-testid="moon-done" className="flex animate-word-pop flex-wrap items-center justify-center gap-3 rounded-3xl bg-slate-900/85 p-3 text-center shadow-2xl">
            <div className={`font-black ${c ? 'text-base' : 'text-2xl'}`}>
              ⭐⭐⭐ {MOON_LINES.touchdown.en}
              <small className="block font-semibold text-sky-200">{MOON_LINES.touchdown.vi}</small>
            </div>
            <button data-testid="moon-walk" onClick={() => (playPop(), onWalk())} className={`rounded-full bg-gradient-to-r from-amber-400 to-orange-600 font-black shadow-xl active:scale-95 ${c ? 'px-4 py-2 text-sm' : 'px-6 py-3 text-xl'}`}>
              👣 WALK ON THE MOON
            </button>
            <button data-testid="moon-again" onClick={start} className={`rounded-full bg-white/15 font-black shadow-xl active:scale-95 ${c ? 'px-4 py-2 text-sm' : 'px-6 py-3 text-xl'}`}>
              🔁 LAND AGAIN
            </button>
          </div>
        )}
      </div>
      {phase === 'ready' && (
        <div className={`pointer-events-none absolute inset-x-0 text-center font-bold text-sky-100 ${c ? 'bottom-32 text-sm' : 'bottom-48 text-xl'}`}>
          {MOON_LINES.hold.vi}
        </div>
      )}
    </div>
  )
}
