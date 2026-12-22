/**
 * MISSIONS (from the 🚀 button on the Solar System screen), loaded on demand as one chunk:
 * a picker with five big cards, then Blast off / Fly my ship / Land on the Moon / Galaxy ride /
 * Inside the Earth.
 */
import { useEffect, useState } from 'react'
import { MISSION_CARDS, MISSION_LINES, type MissionId, type TripId } from '../data/missionsData'
import { CardGrid, type CardItem } from '../games/CardGrid'
import { Screen, TopBar, type Say } from '../games/ui'
import { setSubPlace } from '../parents/usage'
import { stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'
import { Galaxy } from './Galaxy'
import { InsideEarth } from './InsideEarth'
import { Launch } from './Launch'
import { MoonLanding } from './MoonLanding'
import { Pilot } from './Pilot'

export type MissionScreen = 'pick' | MissionId

const CLS: Record<MissionId, string> = {
  launch: 'from-rose-500 via-orange-500 to-amber-600',
  pilot: 'from-cyan-400 via-sky-600 to-indigo-900',
  moon: 'from-slate-300 via-indigo-600 to-slate-950',
  galaxy: 'from-indigo-400 via-violet-700 to-slate-950',
  inside: 'from-amber-400 via-orange-600 to-emerald-800',
}

export default function MissionsHost({ stars, onClose, onStar, onSay, onLand }: { stars: number; onClose: () => void; onStar: () => void; onSay: Say; onLand: (id: TripId) => void }) {
  const [screen, setScreen] = useState<MissionScreen>('pick')
  useEffect(() => setSubPlace(screen === 'pick' ? '' : screen), [screen])
  useEffect(() => () => setSubPlace(''), [])
  const back = () => {
    stopSpeaking()
    setScreen('pick')
  }
  const p = { stars, onBack: back, onStar, onSay }
  if (screen === 'launch') return <Launch {...p} onPilot={() => setScreen('pilot')} />
  if (screen === 'pilot') return <Pilot {...p} onLand={onLand} />
  if (screen === 'moon') return <MoonLanding {...p} onWalk={() => onLand('moon')} />
  if (screen === 'galaxy') return <Galaxy {...p} />
  if (screen === 'inside') return <InsideEarth {...p} />
  return <Picker stars={stars} onClose={onClose} onPick={setScreen} onSay={onSay} />
}

function Picker({ stars, onClose, onPick, onSay }: { stars: number; onClose: () => void; onPick: (m: MissionId) => void; onSay: Say }) {
  const c = useLayout().compact
  useEffect(() => {
    const t = setTimeout(() => void onSay(MISSION_LINES.pick.en, MISSION_LINES.pick.vi), 300)
    return () => clearTimeout(t)
  }, [onSay])
  const items: CardItem[] = MISSION_CARDS.map((m) => ({
    id: m.id,
    art: <span className={`inline-block ${m.id === 'launch' ? 'animate-float' : ''} ${c ? 'text-5xl' : 'text-8xl'}`}>{m.icon}</span>,
    en: m.name.en.replace('!', ''),
    vi: m.name.vi,
    tag: m.age,
    cls: CLS[m.id],
  }))
  return (
    <Screen>
      <TopBar onBack={onClose} stars={stars} middle={<div className={`font-black ${c ? 'text-xl' : 'text-4xl'}`}>Missions 🚀</div>} />
      <div className="flex flex-1 items-center justify-center overflow-y-auto p-3">
        <CardGrid items={items} onPick={(id) => onPick(id as MissionId)} testPrefix="mission-" />
      </div>
    </Screen>
  )
}
