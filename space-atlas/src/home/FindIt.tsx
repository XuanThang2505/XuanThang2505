/**
 * Find it! (3+): a voice says "Find Mars!" and the child taps that planet in the live 3D Solar
 * System. Five questions a round. The first round asks only big, colourful planets; later rounds
 * ask all eight. A wrong tap is never punished: the planet's name is said and the question repeats.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { PLANET_MAP, PLANET_ORDER, type PlanetId } from '../data/planetsData'
import { PlanetBall2D } from '../games/PlanetBall2D'
import { Done, type Say } from '../games/ui'
import { playBoing, playSparkle } from '../utils/soundEffects'
import { useLayout } from '../utils/useLayout'
import { HOME_LINES } from './homeLines'
import { EASY_PLANETS } from './modes'
import { ExitButton } from './ExitButton'

export const QUESTIONS = 5

/** `n` targets from `pool`, never the same planet twice in a row. */
export function pickTargets(pool: readonly PlanetId[], n: number, rand = Math.random): PlanetId[] {
  const out: PlanetId[] = []
  while (out.length < n) {
    const choices = pool.filter((p) => p !== out[out.length - 1])
    out.push(choices[Math.floor(rand() * choices.length)])
  }
  return out
}

export interface FindTap {
  id: PlanetId
  key: number
}

export function FindIt({ tap, onSay, onStar, onExit }: { tap: FindTap | null; onSay: Say; onStar: () => void; onExit: () => void }) {
  const { compact } = useLayout()
  const [round, setRound] = useState(0)
  const targets = useMemo(() => pickTargets(round === 0 ? EASY_PLANETS : PLANET_ORDER, QUESTIONS), [round])
  const [step, setStep] = useState(0)
  const [wiggle, setWiggle] = useState(0)
  const handled = useRef<number | null>(null)
  const target = targets[step] as PlanetId | undefined
  const done = step >= QUESTIONS

  const ask = (id: PlanetId) => {
    const l = HOME_LINES.find.ask(PLANET_MAP[id].englishName)
    void onSay(l.en, HOME_LINES.find.ask(PLANET_MAP[id].vietnameseName).vi)
  }

  // a new question
  useEffect(() => {
    if (!target) return
    const t = setTimeout(() => ask(target), step === 0 ? 400 : 1400)
    return () => clearTimeout(t)
  }, [target, step]) // eslint-disable-line react-hooks/exhaustive-deps

  // the child tapped a planet in the 3D scene
  useEffect(() => {
    if (!tap || !target || handled.current === tap.key) return
    handled.current = tap.key
    if (tap.id === target) {
      playSparkle()
      const yes = HOME_LINES.find.yes[step % HOME_LINES.find.yes.length]
      void onSay(`${PLANET_MAP[target].englishName}! ${yes.en}`, yes.vi)
      if (step + 1 >= QUESTIONS) {
        onStar()
        setTimeout(() => void onSay(HOME_LINES.find.done.en, HOME_LINES.find.done.vi), 1600)
      }
      setStep((s) => s + 1)
    } else {
      playBoing()
      setWiggle((w) => w + 1)
      const l = HOME_LINES.find.no(PLANET_MAP[tap.id].englishName, PLANET_MAP[target].englishName)
      void onSay(l.en, HOME_LINES.find.no(PLANET_MAP[tap.id].vietnameseName, PLANET_MAP[target].vietnameseName).vi)
    }
  }, [tap, target, step, onSay, onStar])

  const again = () => {
    setRound((r) => r + 1)
    setStep(0)
  }

  const ball = compact ? 56 : 96
  return (
    <div className="pointer-events-none absolute inset-0 z-20 font-nunito text-white" data-testid="find-it" data-target={target ?? ''}>
      <ExitButton onExit={onExit} />
      {!done && target && (
        <button
          onClick={() => ask(target)}
          className={`pointer-events-auto absolute left-1/2 flex -translate-x-1/2 items-center rounded-[2rem] border-2 border-amber-300/70 bg-slate-900/85 shadow-2xl active:scale-95 ${
            compact ? 'gap-2 px-3 py-1.5' : 'gap-4 px-6 py-3'
          }`}
          style={{ top: 'max(12px, env(safe-area-inset-top))' }}
          data-testid="find-question"
        >
          <span key={wiggle} className={wiggle ? 'animate-wiggle' : ''}>
            <PlanetBall2D id={target} size={ball} />
          </span>
          <span className="text-left leading-tight">
            <b className={`block font-black ${compact ? 'text-2xl' : 'text-5xl'}`}>Find {PLANET_MAP[target].englishName}!</b>
            <small className={`block font-semibold text-sky-200 ${compact ? 'text-xs' : 'text-lg'}`}>Tìm {PLANET_MAP[target].vietnameseName}</small>
          </span>
          <span className={`flex items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 ${compact ? 'h-10 w-10 text-lg' : 'h-14 w-14 text-2xl'}`}>🔊</span>
        </button>
      )}
      {/* progress: one dot per question */}
      {!done && (
        <div className="absolute inset-x-0 flex justify-center gap-3" style={{ bottom: 'max(24px, env(safe-area-inset-bottom))' }} data-testid="find-progress">
          {Array.from({ length: QUESTIONS }, (_, i) => (
            <span key={i} className={`rounded-full border-2 border-white/60 ${compact ? 'h-4 w-4' : 'h-7 w-7'} ${i < step ? 'bg-amber-400' : 'bg-slate-900/70'}`} />
          ))}
        </div>
      )}
      {done && (
        <div className="pointer-events-auto absolute inset-0 flex bg-[#050818]/75" data-testid="find-done">
          <Done title="You found them all!" sub="Giỏi quá! Con tìm được hết rồi" stars={1} onAgain={again} onBack={onExit} />
        </div>
      )}
    </div>
  )
}
