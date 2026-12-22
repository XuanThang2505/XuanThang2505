/**
 * BLAST OFF: the child's own rocket (Rocket lab design, their photo at the window) launches from
 * a pad in Vietnam. Red button → countdown 10…1 → lift-off. Hold BOOST to climb faster (it never
 * stops: a child who lets go still gets to space). On the way: clouds, an airplane, the booster
 * falling away, the sky turning black at 100 km, the round Earth, and orbit next to a space station
 * with Vietnam below.
 *
 * Drawn with plain DOM + CSS transforms, moved by one rAF loop (no React render per frame).
 */
import { useEffect, useRef, useState } from 'react'
import { COUNTDOWN, LAUNCH_STEPS, MISSION_LINES } from '../data/missionsData'
import { loadRocket } from '../data/storyData'
import { RocketArt } from '../story/Rocket'
import { TopBar, wait, type Say } from '../games/ui'
import { playBeep, playPop, playRumble, playSparkle } from '../utils/soundEffects'
import { speak, stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'

const TOP_KM = 400
type Phase = 'pad' | 'count' | 'fly' | 'orbit'

/** sky colour for a height: blue → deep blue → black */
function skyAt(km: number) {
  const t = Math.min(1, km / 100)
  const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
  const top = t < 0.5 ? mix([56, 152, 236], [24, 52, 140], t * 2) : mix([24, 52, 140], [2, 4, 16], (t - 0.5) * 2)
  const bottom = t < 0.5 ? mix([186, 230, 253], [56, 120, 220], t * 2) : mix([56, 120, 220], [8, 14, 40], (t - 0.5) * 2)
  return `linear-gradient(to bottom, rgb(${top}), rgb(${bottom}))`
}

export function Launch({ stars, onBack, onStar, onSay, onPilot }: { stars: number; onBack: () => void; onStar: () => void; onSay: Say; onPilot: () => void }) {
  const L = useLayout()
  const c = L.compact
  const [phase, setPhase] = useState<Phase>('pad')
  const [count, setCount] = useState<number | null>(null)
  const [km, setKm] = useState(0)
  const kmRef = useRef(0)
  const boost = useRef(false)
  const said = useRef(new Set<string>())
  const alive = useRef(true)
  // milestone lines wait for each other: at BOOST speed two milestones come within a second.
  // A line whose moment has passed (a newer one is already waiting) is skipped, so the voice
  // never talks about the airplane once the rocket is in space; the key lines are always said.
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const waiting = useRef(0)
  const sayInTurn = (l: { en: string; vi: string }, always = false) => {
    waiting.current++
    queue.current = queue.current.then(() => {
      waiting.current--
      if (!alive.current || (!always && waiting.current > 0)) return
      return onSay(l.en, l.vi)
    })
  }
  const design = useRef(loadRocket()).current
  const sky = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)

  const introTimer = useRef(0)
  useEffect(() => {
    alive.current = true
    introTimer.current = window.setTimeout(() => void onSay(MISSION_LINES.pad.en, MISSION_LINES.pad.vi), 400)
    return () => {
      alive.current = false
      window.clearTimeout(introTimer.current)
      stopSpeaking()
    }
  }, [onSay])

  const launch = async () => {
    if (phase !== 'pad') return
    playPop()
    window.clearTimeout(introTimer.current) // a quick tap: the welcome line must not cut the countdown
    setPhase('count')
    for (let i = 0; i < COUNTDOWN.length && alive.current; i++) {
      setCount(10 - i)
      playBeep(false)
      void speak(COUNTDOWN[i])
      await wait(900)
    }
    if (!alive.current) return
    setCount(null)
    playBeep(true)
    playRumble()
    setPhase('fly')
    await onSay(MISSION_LINES.blast.en, MISSION_LINES.blast.vi)
    if (alive.current) sayInTurn(MISSION_LINES.boost)
  }

  // the climb: one loop, writes straight into the DOM; React only hears about the height 5×/s
  useEffect(() => {
    if (phase !== 'fly') return
    let raf = 0
    let last = performance.now()
    let shown = 0
    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const k = kmRef.current
      // slow near the ground (so the clouds and the plane can be seen), faster higher up
      const base = k < 20 ? 1.4 : k < 100 ? 6 : 14
      kmRef.current = Math.min(TOP_KM, k + base * (boost.current ? 3 : 1) * dt)
      const h = kmRef.current
      if (sky.current) sky.current.style.background = skyAt(h)
      if (world.current) world.current.style.setProperty('--km', String(h))
      if (now - shown > 200) {
        shown = now
        setKm(h)
      }
      for (const s of LAUNCH_STEPS) {
        if (h >= s.km && !said.current.has(s.line)) {
          said.current.add(s.line)
          if (s.line === 'stage') playRumble()
          sayInTurn(MISSION_LINES[s.line], s.line === 'space')
        }
      }
      if (h >= TOP_KM) {
        cancelAnimationFrame(raf)
        setKm(TOP_KM)
        setPhase('orbit')
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [phase, onSay])

  useEffect(() => {
    if (phase !== 'orbit') return
    playSparkle()
    onStar()
    onStar()
    onStar()
    sayInTurn(MISSION_LINES.vietnam, true)
  }, [phase, onStar])

  const rocketSize = c ? 120 : 200
  const flying = phase === 'fly' || phase === 'orbit'
  const held = (on: boolean) => () => {
    boost.current = on
  }
  // how far the ground has dropped below the rocket, in px (the first 3 km)
  const groundDrop = Math.min(1, km / 3) * L.h * 1.2

  return (
    <div className="absolute inset-0 z-40 overflow-hidden font-nunito text-white" data-testid="launch">
      <div ref={sky} className="absolute inset-0" style={{ background: skyAt(0) }} />
      {/* stars fade in above 60 km */}
      <div className="pointer-events-none absolute inset-0" style={{ opacity: Math.max(0, Math.min(1, (km - 60) / 40)) }}>
        {Array.from({ length: 80 }, (_, i) => (
          <span key={i} className="absolute rounded-full bg-white" style={{ left: `${(i * 37.7) % 100}%`, top: `${(i * 53.3) % 100}%`, width: i % 9 ? 2 : 3, height: i % 9 ? 2 : 3, opacity: 0.4 + ((i * 7) % 60) / 100 }} />
        ))}
      </div>

      <div ref={world} className="absolute inset-0" style={{ ['--km' as string]: 0 }}>
        {/* the round Earth rises into view above 90 km, Vietnam marked */}
        {(() => {
          // the Earth: a huge disc rising from the bottom; its map is placed so Vietnam (108°E, 16°N)
          // sits near the top of the disc, where the child sees it
          const E = L.w * 2.2
          const rise = Math.max(0, Math.min(1, (km - 90) / 200)) * L.h * 0.42
          const vnY = E * 0.08
          // the huge map is drawn only once it can be seen (painting it costs a lot on the way up)
          if (km < 85) return null
          return (
            <>
              <div
                data-testid="launch-earth"
                className="pointer-events-none absolute left-1/2 rounded-full"
                style={{
                  width: E,
                  height: E,
                  top: L.h - rise,
                  transform: 'translateX(-50%)',
                  backgroundImage: "url('./textures/md/earth_atmos_2048.jpg')",
                  backgroundSize: `${E * 1.6}px ${E * 1.4}px`,
                  backgroundRepeat: 'repeat-x',
                  backgroundPosition: `${E * 0.5 - 0.8 * E * 1.6}px ${vnY - 0.41 * E * 1.4}px`,
                  boxShadow: '0 0 60px 18px rgba(125,211,252,0.55)',
                  opacity: km > 85 ? 1 : 0,
                  transition: 'opacity 1.5s',
                }}
              />
              {phase === 'orbit' && (
                <div data-testid="launch-vietnam" className="pointer-events-none absolute left-1/2 animate-word-pop text-center" style={{ top: L.h - rise + vnY - (c ? 62 : 92), transform: 'translateX(-50%)' }}>
                  <div className={`mb-1 rounded-full bg-rose-600/90 px-3 font-black shadow-lg ${c ? 'text-sm' : 'text-xl'}`}>Việt Nam 🇻🇳</div>
                  <span className={`block leading-none ${c ? 'text-3xl' : 'text-5xl'}`}>📍</span>
                </div>
              )}
            </>
          )
        })()}
        {/* space station appears at the top */}
        <div className="pointer-events-none absolute transition-all duration-[2500ms]" style={{ right: '12%', top: km >= 330 ? '14%' : '-30%', fontSize: c ? 64 : 110 }}>
          🛰️
        </div>

        {/* things that pass by: they move down as the rocket climbs */}
        {[
          { at: 0.6, x: '12%', e: '🐦', s: 0.6 },
          { at: 1.2, x: '70%', e: '🐦', s: 0.5 },
          { at: 2, x: '5%', e: '☁️', s: 2.4 },
          { at: 2.4, x: '60%', e: '☁️', s: 3 },
          { at: 3.2, x: '25%', e: '☁️', s: 2.2 },
          { at: 11, x: '68%', e: '✈️', s: 1.3 },
          { at: 35, x: '15%', e: '🎈', s: 1 },
          { at: 80, x: '72%', e: '🌠', s: 1.2 },
        ].map((o, i) => {
          // screen position: the thing is at height o.at; the rocket sits at 55% of the screen
          const rel = km - o.at // km above it
          const span = o.at < 5 ? 3 : o.at < 20 ? 12 : 40
          const y = 0.55 + rel / span
          if (y < -0.3 || y > 1.3) return null
          return (
            <span key={i} className="pointer-events-none absolute" style={{ left: o.x, top: `${y * 100}%`, fontSize: (c ? 36 : 60) * o.s }}>
              {o.e}
            </span>
          )
        })}

        {/* the ground: launch tower and a Vietnamese flag, it drops away during the first 3 km */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: L.h * 0.22, transform: `translateY(${groundDrop}px)` }}>
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-600 to-emerald-900" />
          <div className="absolute bottom-full left-1/2 h-3 w-[42%] -translate-x-1/2 rounded-t-lg bg-slate-500" />
          <div className="absolute bottom-full" style={{ left: '58%', height: L.h * 0.36, width: c ? 14 : 22, background: 'repeating-linear-gradient(45deg,#64748b 0 6px,#334155 6px 12px)' }} />
          <span className="absolute" style={{ left: '62%', bottom: `calc(100% + ${L.h * 0.33}px)`, fontSize: c ? 30 : 48 }}>
            🇻🇳
          </span>
        </div>

        {/* booster falling away after 65 km */}
        {km > 65 && km < 140 && (
          <div className="pointer-events-none absolute left-[46%] text-5xl" style={{ top: `${55 + (km - 65) * 1.2}%`, transform: `rotate(${(km - 65) * 6}deg)` }}>
            🔩
          </div>
        )}

        {/* the rocket stays in the middle; smoke trail below while climbing */}
        <div
          className="absolute left-1/2"
          style={{
            top: phase === 'pad' || phase === 'count' ? `calc(78% - ${rocketSize}px)` : `calc(55% - ${rocketSize / 2}px)`,
            transform: `translateX(-50%) ${phase === 'count' ? 'translateY(1px)' : ''}`,
            transition: 'top 2.5s cubic-bezier(.4,0,.2,1)',
          }}
        >
          <div className={phase === 'count' ? 'animate-shake' : flying && boost.current ? 'animate-shake' : ''}>
            <RocketArt design={design} size={rocketSize} flame={flying ? (phase === 'orbit' ? 0.2 : 1) : phase === 'count' ? 0.3 : 0} />
          </div>
          {phase === 'fly' && km < 30 && (
            <div className="pointer-events-none absolute left-1/2 top-full -translate-x-1/2">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="absolute -translate-x-1/2 animate-smoke text-6xl opacity-70" style={{ left: (i - 1.5) * 26, animationDelay: `${i * 0.18}s`, animationIterationCount: 'infinite' }}>
                  ☁️
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* top bar + altitude */}
      <div className="relative z-10">
        <TopBar onBack={onBack} stars={stars} middle={<div className={`font-black drop-shadow ${c ? 'text-lg' : 'text-4xl'}`}>Blast off! 🛫</div>} />
      </div>
      <AltitudeMeter km={km} compact={c} />

      {count !== null && (
        <div data-testid="countdown" key={count} className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <span className="animate-word-pop font-black text-white drop-shadow-[0_0_30px_rgba(251,191,36,0.9)]" style={{ fontSize: c ? 120 : 220 }}>
            {count}
          </span>
        </div>
      )}

      {/* controls */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-center gap-4 p-4" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
        {phase === 'pad' && (
          <button
            data-testid="launch-go"
            onClick={() => void launch()}
            className={`animate-glow-ring rounded-full border-4 border-white/70 bg-gradient-to-b from-rose-500 to-red-700 font-black shadow-2xl active:scale-90 ${c ? 'h-24 w-24 text-lg' : 'h-36 w-36 text-3xl'}`}
          >
            🔴
            <br />
            LAUNCH
          </button>
        )}
        {phase === 'fly' && (
          <button
            data-testid="launch-boost"
            onPointerDown={held(true)}
            onPointerUp={held(false)}
            onPointerLeave={held(false)}
            onPointerCancel={held(false)}
            onContextMenu={(e) => e.preventDefault()}
            className={`select-none rounded-full border-4 border-amber-200 bg-gradient-to-b from-amber-400 to-orange-600 font-black shadow-[0_0_40px_rgba(251,191,36,0.7)] active:scale-95 ${c ? 'h-24 w-24 text-lg' : 'h-32 w-32 text-2xl'}`}
          >
            🔥
            <br />
            BOOST
          </button>
        )}
        {phase === 'orbit' && (
          <div data-testid="launch-done" className="flex animate-word-pop flex-wrap items-center justify-center gap-3 rounded-3xl bg-slate-900/85 p-3 text-center shadow-2xl">
            <div className={`font-black ${c ? 'text-base' : 'text-2xl'}`}>
              ⭐⭐⭐ {MISSION_LINES.orbit.en}
              <small className="block font-semibold text-sky-200">{MISSION_LINES.orbit.vi}</small>
            </div>
            <button data-testid="launch-pilot" onClick={() => (playPop(), onPilot())} className={`rounded-full bg-gradient-to-r from-emerald-400 to-sky-500 font-black shadow-xl active:scale-95 ${c ? 'px-4 py-2 text-sm' : 'px-6 py-3 text-xl'}`}>
              🚀 FLY TO A PLANET
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Height on the right: a tall bar with the milestones, the rocket climbing it. */
function AltitudeMeter({ km, compact }: { km: number; compact: boolean }) {
  const pos = (k: number) => Math.min(1, Math.sqrt(k / TOP_KM))
  return (
    <div className="pointer-events-none absolute right-2 z-10 flex flex-col items-center" style={{ top: compact ? 70 : 110, bottom: compact ? 120 : 170 }}>
      <div data-testid="launch-km" className={`mb-1 rounded-full bg-slate-900/80 font-black ${compact ? 'px-2 text-xs' : 'px-3 text-lg'}`}>
        {km < 10 ? km.toFixed(1) : Math.round(km)} km
      </div>
      <div className="relative w-3 flex-1 rounded-full bg-white/20">
        <div className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-amber-300 to-sky-300" style={{ height: `${pos(km) * 100}%` }} />
        {LAUNCH_STEPS.map((s) => (
          <span key={s.km} className={`absolute right-4 flex items-center gap-1 whitespace-nowrap font-bold ${compact ? 'text-[10px]' : 'text-sm'} ${km >= s.km ? 'text-amber-200' : 'text-white/50'}`} style={{ bottom: `calc(${pos(s.km) * 100}% - 10px)` }}>
            {s.label.en} {s.icon}
          </span>
        ))}
      </div>
    </div>
  )
}
