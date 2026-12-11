/**
 * STAR SKY: star pictures (connect the dots), sky view (real sky, move the iPad),
 * Sun family (who goes around whom), shooting stars and star stories (bedtime).
 * Loaded on demand as its own small chunk.
 */
import { setSubPlace } from '../parents/usage'
import { useEffect, useState } from 'react'
import { CONSTELLATIONS, SKY_LINES, skyStore } from '../data/skyData'
import { Screen, TopBar, type Say } from '../games/ui'
import { stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'
import { FaintStars } from './ConstellationArt'
import { CardGrid, Pic, type CardItem } from '../games/CardGrid'
import { ShootingWish } from '../story/ShootingWish'
import { isGeminids } from '../data/storyData'
import { SkyView } from './SkyView'
import { StarPictures } from './StarPictures'
import { StarStory } from './StarStory'
import { SunFamily } from './SunFamily'

export type SkyScreen = 'hub' | 'pictures' | 'view' | 'family' | 'story' | 'wish'

export default function SkyHub({ stars, onBack, onStar, onSay, start = 'hub' }: { stars: number; onBack: () => void; onStar: () => void; onSay: Say; start?: SkyScreen }) {
  const [screen, setScreen] = useState<SkyScreen>(start)
  useEffect(() => setSubPlace(screen), [screen])
  useEffect(() => () => setSubPlace(''), [])
  const back = () => (start === 'hub' ? setScreen('hub') : onBack())
  if (screen === 'pictures') return <StarPictures stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  if (screen === 'view') return <SkyView stars={stars} onBack={back} onSay={onSay} />
  if (screen === 'family') return <SunFamily stars={stars} onBack={back} onSay={onSay} />
  if (screen === 'wish') return <ShootingWish stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  if (screen === 'story') return <StarStory stars={stars} onBack={back} onSay={onSay} />
  return <Hub stars={stars} onBack={onBack} onPick={setScreen} onSay={onSay} />
}

function Hub({ stars, onBack, onPick, onSay }: { stars: number; onBack: () => void; onPick: (s: SkyScreen) => void; onSay: Say }) {
  const c0 = useLayout().compact
  const done = skyStore.use()
  useEffect(() => {
    const t = setTimeout(() => void onSay(SKY_LINES.hub.en, SKY_LINES.hub.vi), 400)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
  }, [onSay])
  const items: CardItem[] = [
    { id: 'pictures', art: <Pic e="🐬" float />, en: 'Star pictures', vi: `Nối sao thành hình · ${done.length}/${CONSTELLATIONS.length} ⭐`, tag: 'PLAY', cls: 'from-sky-400 via-blue-700 to-indigo-950' },
    { id: 'view', art: <Pic e="🔭" />, en: 'Sky view', vi: 'Bầu trời thật đêm nay', tag: 'REAL SKY', cls: 'from-indigo-400 via-violet-700 to-slate-950' },
    { id: 'family', art: <Pic e="☀️" />, en: 'Sun family', vi: 'Ai đi vòng quanh ai?', cls: 'from-amber-300 via-orange-600 to-rose-900' },
    { id: 'wish', art: <Pic e="🌠" />, en: isGeminids() ? 'Geminids!' : 'Shooting stars', vi: 'Bắt sao băng, ước một điều', cls: 'from-yellow-400 via-rose-500 to-indigo-900' },
    { id: 'story', art: <Pic e="🌙" />, en: 'Star stories', vi: 'Truyện sao trước giờ ngủ', tag: 'BEDTIME', cls: 'from-indigo-300 via-indigo-800 to-slate-950' },
  ]
  return (
    <Screen>
      <TopBar onBack={onBack} backLabel="HOME" stars={stars} middle={<div className={`font-black ${c0 ? 'text-xl' : 'text-4xl'}`}>Stars ✨</div>} />
      <div className="relative flex flex-1 items-center justify-center overflow-y-auto p-3">
        <FaintStars />
        <div className="relative">
          <CardGrid items={items} onPick={(id) => onPick(id as SkyScreen)} testPrefix="sky-" />
        </div>
      </div>
    </Screen>
  )
}
