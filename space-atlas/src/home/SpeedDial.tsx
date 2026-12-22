/**
 * Fast and slow (4+): a big slider from 🐢 to 🐇 speeds up the live 3D Solar System. The child sees
 * that the planets near the Sun race round while the far ones crawl. At top speed the voice
 * points out Mercury (fastest) and then Neptune (slowest). A counter shows how many years
 * went by (1 year = Earth went once around the Sun).
 */
import { useEffect, useRef, useState } from 'react'
import type { Say } from '../games/ui'
import { playPop, playSparkle } from '../utils/soundEffects'
import { useLayout } from '../utils/useLayout'
import { ExitButton } from './ExitButton'
import { HOME_LINES } from './homeLines'
import { OVERVIEW_LINES } from '../data/worldsData'
import { sim } from '../worlds/stores'

/** Speeds of the five stops, slowest first (1 = the normal overview speed). */
export const SPEED_STOPS = [1, 3, 6, 12, 25] as const

export function SpeedDial({ timeScale, onTimeScale, onSay, onExit }: { timeScale: number; onTimeScale: (t: number) => void; onSay: Say; onExit: () => void }) {
  const { compact, w } = useLayout()
  const track = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const toldTop = useRef(false)
  const stop = Math.max(0, SPEED_STOPS.findIndex((s) => s >= timeScale))
  // years since the game opened: Earth's laps around the Sun
  const base = useRef(sim.earthYears)
  const [years, setYears] = useState(0)
  const toldYear = useRef(false)
  useEffect(() => {
    const t = window.setInterval(() => setYears(Math.floor(sim.earthYears - base.current)), 400)
    return () => window.clearInterval(t)
  }, [])
  useEffect(() => {
    if (years >= 1 && !toldYear.current) {
      toldYear.current = true
      void onSay(OVERVIEW_LINES.oneYear.en, OVERVIEW_LINES.oneYear.vi)
    }
  }, [years, onSay])

  useEffect(() => {
    const t = setTimeout(() => void onSay(HOME_LINES.speed.start.en, HOME_LINES.speed.start.vi), 400)
    return () => clearTimeout(t)
  }, [onSay])

  const setStop = (i: number) => {
    if (SPEED_STOPS[i] === timeScale) return
    playPop()
    onTimeScale(SPEED_STOPS[i])
    if (i === 0) void onSay(HOME_LINES.speed.slow.en, HOME_LINES.speed.slow.vi)
    else if (i === SPEED_STOPS.length - 1) {
      playSparkle()
      if (!toldTop.current) {
        toldTop.current = true
        void (async () => {
          await onSay(HOME_LINES.speed.fast.en, HOME_LINES.speed.fast.vi)
          await onSay(HOME_LINES.speed.mercury.en, HOME_LINES.speed.mercury.vi)
          await onSay(HOME_LINES.speed.neptune.en, HOME_LINES.speed.neptune.vi)
        })()
      } else void onSay(HOME_LINES.speed.fast.en, HOME_LINES.speed.fast.vi)
    }
  }
  const stopAt = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width))
    setStop(Math.round(f * (SPEED_STOPS.length - 1)))
  }

  const width = Math.min(w * 0.8, 760)
  const knob = compact ? 64 : 96
  return (
    <div className="pointer-events-none absolute inset-0 z-20 font-nunito text-white" data-testid="speed-dial" data-speed={timeScale}>
      <ExitButton onExit={onExit} />
      <div
        data-testid="year-counter"
        className={`absolute left-1/2 -translate-x-1/2 rounded-full border border-sky-200/40 bg-sky-700/90 text-center font-black shadow-xl ${compact ? 'px-3 py-1 text-base' : 'px-6 py-2 text-3xl'}`}
        style={{ top: 'max(14px, env(safe-area-inset-top))' }}
      >
        🌍 {years} {years === 1 ? 'year' : 'years'}
        <div className={`font-semibold text-sky-100 ${compact ? 'text-caption' : 'text-sm'}`}>Trái Đất đi {years} vòng quanh Mặt Trời</div>
      </div>
      <div
        className={`pointer-events-auto absolute left-1/2 flex -translate-x-1/2 items-center rounded-[2.5rem] border border-white/15 bg-slate-900/85 shadow-2xl ${compact ? 'gap-2 px-3 py-2' : 'gap-5 px-6 py-4'}`}
        style={{ bottom: 'max(20px, env(safe-area-inset-bottom))', width }}
      >
        <button data-testid="speed-slow" onClick={() => setStop(0)} className={`shrink-0 active:scale-90 ${compact ? 'text-4xl' : 'text-6xl'}`} aria-label="Slow">
          🐢
        </button>
        <div
          ref={track}
          data-testid="speed-track"
          className="relative flex-1 touch-none"
          style={{ height: knob }}
          onPointerDown={(e) => {
            dragging.current = true
            ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
            stopAt(e.clientX)
          }}
          onPointerMove={(e) => dragging.current && stopAt(e.clientX)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        >
          <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500" />
          {SPEED_STOPS.map((_, i) => (
            <span
              key={i}
              className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80 bg-slate-900"
              style={{ left: `${(i / (SPEED_STOPS.length - 1)) * 100}%` }}
            />
          ))}
          <span
            className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-gradient-to-b from-amber-300 to-orange-600 shadow-[0_0_30px_rgba(251,191,36,0.7)] transition-[left] duration-200"
            style={{ left: `${(stop / (SPEED_STOPS.length - 1)) * 100}%`, width: knob, height: knob, fontSize: knob * 0.45 }}
          >
            {stop === 0 ? '🐢' : stop === SPEED_STOPS.length - 1 ? '🐇' : '🚀'}
          </span>
        </div>
        <button data-testid="speed-fast" onClick={() => setStop(SPEED_STOPS.length - 1)} className={`shrink-0 active:scale-90 ${compact ? 'text-4xl' : 'text-6xl'}`} aria-label="Fast">
          🐇
        </button>
      </div>
    </div>
  )
}
