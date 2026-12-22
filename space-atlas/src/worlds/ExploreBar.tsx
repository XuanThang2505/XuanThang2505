/**
 * Row of explore buttons under the word card.
 *  Solar System: 🚀 MISSIONS, 🎮 PLAY (the four Solar System games) and MORE, which opens the extras:
 *                VS, my planet, bedtime, passport (speeding up time is the "Fast and slow" game)
 *  A planet:     LAND!, see it in my room (AR, iPhone/iPad only), passport
 */
import { useState } from 'react'
import type { ViewId } from '../data/planetsData'
import type { Layout } from '../utils/useLayout'
import { playPop } from '../utils/soundEffects'
import { arSupported } from './arSupport'
import type { ExploreKind } from './ExploreHost'

export function ExploreBar({
  view,
  flying,
  L,
  onOpen,
  onLand,
  onBedtime,
  onAR,
  onMoon,
  onWhy,
  onVS,
  onGames,
  onMissions,
}: {
  view: ViewId
  flying: boolean
  L: Layout
  onOpen: (k: ExploreKind) => void
  onLand: () => void
  onBedtime: () => void
  onAR: () => void
  onMoon: () => void
  onWhy: () => void
  onVS: () => void
  /** the 🎮 games of the Solar System screen */
  onGames: () => void
  /** 🚀 MISSIONS: blast off, fly my ship, galaxy ride, inside the Earth */
  onMissions: () => void
}) {
  const c = L.compact
  // the Solar System screen shows the two big buttons; the four small extras wait behind MORE
  const [more, setMore] = useState(false)
  const system = view === 'system'
  if (flying) return null
  const btn = (testid: string, icon: string, label: string, on: () => void, hot = false) => (
    <button
      key={testid}
      data-testid={testid}
      onClick={() => {
        playPop()
        on()
      }}
      style={{ minHeight: 44, minWidth: 44 }}
      className={`pointer-events-auto flex shrink-0 flex-col items-center justify-center rounded-2xl border shadow-lg active:scale-90 ${
        hot ? 'border-amber-300 bg-gradient-to-b from-amber-400 to-orange-600 text-white' : 'border-white/10 bg-slate-900/90 text-white'
      } ${c ? 'px-1.5 py-0.5' : 'px-2.5 py-1'}`}
    >
      <span className={c ? 'text-lg leading-none' : 'text-2xl leading-none'}>{icon}</span>
      <span className={`font-extrabold leading-tight ${c ? 'text-caption' : 'text-caption'}`}>{label}</span>
    </button>
  )
  const games = (
    <button
      key="games"
      data-testid="ex-games"
      onClick={() => {
        playPop()
        setMore(false)
        onGames()
      }}
      style={{ minHeight: c ? 52 : 72 }}
      className={`pointer-events-auto flex shrink-0 items-center gap-2 rounded-3xl border-2 border-amber-200 bg-gradient-to-b from-amber-400 to-orange-600 font-black text-white shadow-[0_0_30px_rgba(251,191,36,0.55)] active:scale-90 ${
        c ? 'px-3 text-lg' : 'px-5 text-3xl'
      }`}
    >
      <span className={c ? 'text-2xl' : 'text-4xl'}>🎮</span>
      PLAY
    </button>
  )
  const missions = (
    <button
      key="missions"
      data-testid="ex-missions"
      onClick={() => {
        playPop()
        setMore(false)
        onMissions()
      }}
      style={{ minHeight: c ? 52 : 72 }}
      className={`pointer-events-auto flex shrink-0 items-center gap-2 rounded-3xl border-2 border-sky-200 bg-gradient-to-b from-sky-400 to-indigo-700 font-black text-white shadow-[0_0_30px_rgba(56,189,248,0.55)] active:scale-90 ${
        c ? 'px-3 text-lg' : 'px-5 text-3xl'
      }`}
    >
      <span className={c ? 'text-2xl' : 'text-4xl'}>🚀</span>
      MISSIONS
    </button>
  )
  const items = system
    ? [
        // MORE open: the two big buttons step aside, so every small extra fits on the screen
        ...(more ? [] : [missions, games]),
        btn('ex-more', more ? '✕' : '➕', more ? 'CLOSE' : 'MORE', () => setMore((m) => !m), more),
        ...(more ? extras() : []),
      ]
    : [
        ...(view !== 'sun' ? [btn('ex-land', '🚀', 'LAND!', onLand, true)] : []),
        ...(view === 'earth' ? [btn('ex-moon', '🌙', 'MOON!', onMoon, true)] : []),
        btn('ex-why', '❓', 'WHY?', onWhy, view === 'sun'),
        btn('ex-vs', '⚔️', 'VS', onVS),
        ...(view !== 'sun' && arSupported() ? [btn('ex-ar', '🥽', 'MY ROOM', onAR)] : []),
        btn('ex-passport', '🛂', 'PASSPORT', () => onOpen('passport')),
      ]
  function extras() {
    return [
      btn('ex-vs', '⚔️', 'VS', onVS, true),
      btn('ex-builder', '🛠️', 'MY PLANET', () => onOpen('builder')),
      btn('ex-bedtime', '🌙', 'BEDTIME', onBedtime),
      btn('ex-passport', '🛂', 'PASSPORT', () => onOpen('passport')),
    ]
  }
  return (
    <div className={`no-scrollbar mt-2 flex items-center overflow-x-auto ${c ? 'gap-1' : 'gap-2'}`} data-testid="explore-bar">
      {items}
    </div>
  )
}
