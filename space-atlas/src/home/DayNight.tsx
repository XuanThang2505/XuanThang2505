/**
 * Day and night (3+): the Sun shines from the left on a big Earth seen from above the North Pole.
 * A little house sits on the Earth. The child spins the Earth with a finger (or the SPIN button);
 * when the house turns into the shadow its windows light up and the voice says "Good night!",
 * back in the sunlight it says "Good morning!".
 */
import { useEffect, useRef, useState } from 'react'
import { TEXTURE_2D } from '../games/PlanetBall2D'
import type { Say } from '../games/ui'
import { playPop, playSparkle } from '../utils/soundEffects'
import { useLayout } from '../utils/useLayout'
import { ExitButton } from './ExitButton'
import { HOME_LINES } from './homeLines'

/**
 * Is the house (at `deg`, 0 = right of the Earth's centre, growing clockwise on screen) on the
 * night side? The Sun is on the left, so the right half is dark. `wasNight` adds a small band so
 * the answer does not flicker while a finger rests on the line between day and night.
 */
export function isNight(deg: number, wasNight: boolean) {
  const c = Math.cos((deg * Math.PI) / 180)
  return wasNight ? c > -0.1 : c > 0.1
}

export function DayNight({ onSay, onExit, onStar }: { onSay: Say; onExit: () => void; onStar: () => void }) {
  const { w, h, compact, portrait } = useLayout()
  // the house starts at noon: facing the Sun on the left
  const [deg, setDeg] = useState(180)
  const [night, setNight] = useState(false)
  const lastSaid = useRef(0)
  const nights = useRef(0)
  const drag = useRef<{ pointerId: number; a: number; deg: number } | null>(null)
  const spin = useRef(0)

  const R = Math.min(portrait ? w * 0.36 : h * 0.3, 320)
  const cx = portrait ? w / 2 : w * 0.56
  const cy = portrait ? h * 0.5 : h * 0.52

  useEffect(() => {
    const t = setTimeout(() => void onSay(HOME_LINES.dayNight.start.en, HOME_LINES.dayNight.start.vi), 400)
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(spin.current)
    }
  }, [onSay])

  // day ↔ night: say it (not more often than every 2.5 s), a star after the first full day
  useEffect(() => {
    const n = isNight(deg, night)
    if (n === night) return
    setNight(n)
    const now = performance.now()
    if (now - lastSaid.current < 2500) return
    lastSaid.current = now
    if (n) {
      playPop()
      void onSay(HOME_LINES.dayNight.night.en, HOME_LINES.dayNight.night.vi)
      nights.current++
    } else {
      playSparkle()
      void onSay(HOME_LINES.dayNight.day.en, HOME_LINES.dayNight.day.vi)
      if (nights.current === 1) onStar()
    }
  }, [deg, night, onSay, onStar])

  const angleAt = (x: number, y: number) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI
  const onDown = (e: React.PointerEvent) => {
    cancelAnimationFrame(spin.current)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { pointerId: e.pointerId, a: angleAt(e.clientX, e.clientY), deg }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    let delta = angleAt(e.clientX, e.clientY) - d.a
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    d.a += delta
    d.deg += delta
    setDeg(d.deg)
  }
  const onUp = (e: React.PointerEvent) => {
    if (drag.current?.pointerId === e.pointerId) drag.current = null
  }
  /** One whole day in 6 seconds. */
  const spinOnce = () => {
    playPop()
    cancelAnimationFrame(spin.current)
    const from = deg
    const t0 = performance.now()
    const step = (t: number) => {
      const f = Math.min(1, (t - t0) / 6000)
      setDeg(from + 360 * f)
      if (f < 1) spin.current = requestAnimationFrame(step)
    }
    spin.current = requestAnimationFrame(step)
  }

  const rad = (deg * Math.PI) / 180
  const house = compact ? 34 : 56
  const hx = cx + Math.cos(rad) * (R + house * 0.35)
  const hy = cy + Math.sin(rad) * (R + house * 0.35)
  const btn = compact ? 'px-4 py-2 text-lg' : 'px-7 py-3 text-2xl'

  return (
    <div
      className="absolute inset-0 z-30 overflow-hidden bg-space-black font-nunito text-white"
      data-testid="day-night"
      data-night={night ? 'yes' : 'no'}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {/* the Sun, its light falling on the left half of the Earth */}
      <div
        className="pointer-events-none absolute rounded-full"
        style={{
          left: -R * 1.7,
          top: cy - R * 1.2,
          width: R * 2.4,
          height: R * 2.4,
          // the glow is part of the gradient (a blur filter here was slow to redraw)
          background: 'radial-gradient(circle at 50% 50%, #fff7c2 0%, #ffd34d 30%, #ff8a1f 58%, rgba(255,170,40,0.55) 61%, rgba(255,170,40,0.18) 80%, rgba(255,170,40,0) 100%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse ${cx}px ${R * 1.6}px at 0px ${cy}px, rgba(255,214,90,0.22), rgba(255,214,90,0) 100%)` }} />

      {/* stars only on the night side of the sky */}
      <div className="pointer-events-none absolute inset-y-0 right-0 opacity-80" style={{ left: cx, backgroundImage: 'radial-gradient(1.5px 1.5px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 90px 120px,#cde,transparent),radial-gradient(1.5px 1.5px at 160px 70px,#fff,transparent)', backgroundSize: '200px 200px' }} />

      {/* the Earth (spins), with its shadow on the right (does not spin) */}
      <div
        data-testid="earth"
        onPointerDown={onDown}
        className="absolute touch-none rounded-full"
        style={{
          left: cx - R,
          top: cy - R,
          width: R * 2,
          height: R * 2,
          backgroundImage: `url(${TEXTURE_2D.earth})`,
          backgroundSize: 'cover',
          transform: `rotate(${deg}deg)`,
          // its own layer: turning it moves a picture instead of redrawing the page
          willChange: 'transform',
          cursor: 'grab',
        }}
      />
      <div
        className="pointer-events-none absolute rounded-full"
        style={{ left: cx - R, top: cy - R, width: R * 2, height: R * 2, background: 'linear-gradient(90deg, rgba(255,240,200,0.12) 0%, rgba(0,0,0,0) 45%, rgba(2,6,23,0.88) 55%)', boxShadow: '0 0 40px rgba(96,165,250,0.5)' }}
      />

      {/* the house, always standing up on the Earth's edge */}
      <div
        className="pointer-events-none absolute flex items-center justify-center"
        style={{ left: hx - house / 2, top: hy - house / 2, width: house, height: house, fontSize: house * 0.9, transform: `rotate(${deg + 90}deg)`, willChange: 'transform' }}
      >
        <span style={{ textShadow: night ? '0 0 14px rgba(253,224,71,0.95)' : undefined }}>🏠</span>
      </div>
      <div className="pointer-events-none absolute" style={{ left: hx + house * 0.5, top: hy - house * 1.2, fontSize: house * 0.7 }}>
        {night ? '🌙' : '☀️'}
      </div>

      {/* what time is it at home? */}
      <div
        data-testid="day-night-label"
        className={`absolute left-1/2 -translate-x-1/2 rounded-full border-2 font-black shadow-xl ${night ? 'border-indigo-300 bg-indigo-900/90' : 'border-amber-200 bg-amber-500/90 text-slate-900'} ${compact ? 'px-4 py-1 text-xl' : 'px-8 py-2 text-4xl'}`}
        style={{ top: 'max(14px, env(safe-area-inset-top))' }}
      >
        {night ? '🌙 NIGHT · Ban đêm' : '☀️ DAY · Ban ngày'}
      </div>

      <div className="absolute inset-x-0 flex justify-center gap-3" style={{ bottom: 'max(20px, env(safe-area-inset-bottom))' }}>
        <button data-testid="spin" onClick={spinOnce} className={`rounded-full bg-gradient-to-r from-sky-400 to-indigo-600 font-black shadow-xl active:scale-95 ${btn}`}>
          🔄 SPIN
        </button>
        <button onClick={() => void onSay(HOME_LINES.dayNight.why.en, HOME_LINES.dayNight.why.vi)} className={`rounded-full bg-gradient-to-r from-amber-300 to-orange-500 font-black shadow-xl active:scale-95 ${btn}`}>
          🔊 WHY?
        </button>
      </div>
      <ExitButton onExit={onExit} />
    </div>
  )
}
