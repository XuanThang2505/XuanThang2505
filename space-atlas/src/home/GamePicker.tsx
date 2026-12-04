/** The 🎮 button's menu on the Solar System screen: four big picture cards, no reading needed. */
import { useEffect } from 'react'
import { PlanetBall2D } from '../games/PlanetBall2D'
import type { Say } from '../games/ui'
import { playPop } from '../utils/soundEffects'
import { useLayout } from '../utils/useLayout'
import { HOME_LINES } from './homeLines'
import { READY_MODES, type HomeMode } from './modes'

type Game = Exclude<HomeMode, 'free'>

export function GamePicker({ onPick, onClose, onSay }: { onPick: (m: Game) => void; onClose: () => void; onSay: Say }) {
  const L = useLayout()
  const c = L.compact
  useEffect(() => {
    void onSay(HOME_LINES.pick.en, HOME_LINES.pick.vi)
  }, [onSay])
  const art = c ? 56 : 110
  const cards: { id: Game; art: React.ReactNode; line: { en: string; vi: string }; cls: string; age: string }[] = [
    { id: 'find', art: <span style={{ fontSize: art * 0.8 }}>🔍</span>, line: HOME_LINES.find.name, cls: 'from-amber-400 via-orange-500 to-rose-700', age: '3+' },
    { id: 'build', art: <span style={{ fontSize: art * 0.8 }}>🧩</span>, line: HOME_LINES.build.name, cls: 'from-fuchsia-500 via-violet-600 to-indigo-800', age: '3+' },
    { id: 'speed', art: <span style={{ fontSize: art * 0.7 }}>🐢🐇</span>, line: HOME_LINES.speed.name, cls: 'from-emerald-400 via-teal-600 to-cyan-900', age: '4+' },
    { id: 'daynight', art: <PlanetBall2D id="earth" size={art} />, line: HOME_LINES.dayNight.name, cls: 'from-sky-400 via-indigo-600 to-slate-900', age: '3+' },
  ]
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-space-night/80 font-nunito text-white" data-testid="game-picker" onClick={onClose}>
      <div className={`grid ${L.portrait ? 'grid-cols-2' : READY_MODES.length >= 4 ? 'grid-cols-4' : 'grid-flow-col'} ${c ? 'gap-2 p-2' : 'gap-5 p-6'}`} onClick={(e) => e.stopPropagation()}>
        {cards.filter((g) => READY_MODES.includes(g.id)).map((g) => (
          <button
            key={g.id}
            data-testid={`pick-${g.id}`}
            onClick={() => {
              playPop()
              onPick(g.id)
            }}
            className={`relative flex flex-col items-center justify-center rounded-card border border-white/20 bg-gradient-to-br ${g.cls} shadow-2xl active:scale-95 ${
              c ? 'h-36 w-40 gap-1 p-2' : 'h-64 w-56 gap-3 p-4'
            }`}
          >
            <span className={`absolute right-3 top-3 rounded-full bg-white/90 font-black text-slate-900 ${c ? 'px-1.5 text-caption' : 'px-2 text-sm'}`}>{g.age}</span>
            <span className="flex items-center justify-center">{g.art}</span>
            <b className={`text-center font-black leading-tight ${c ? 'text-base' : 'text-2xl'}`}>{g.line.en}</b>
            <small className={`text-center font-semibold text-white/85 ${c ? 'text-caption' : 'text-base'}`}>{g.line.vi}</small>
          </button>
        ))}
      </div>
      <button
        data-testid="picker-close"
        onClick={onClose}
        aria-label="Close"
        className={`absolute rounded-full border-2 border-white/30 bg-slate-800/90 font-black active:scale-90 ${c ? 'h-12 w-12 text-xl' : 'h-16 w-16 text-3xl'}`}
        style={{ right: 'max(12px, env(safe-area-inset-right))', top: 'max(12px, env(safe-area-inset-top))' }}
      >
        ✕
      </button>
    </div>
  )
}
