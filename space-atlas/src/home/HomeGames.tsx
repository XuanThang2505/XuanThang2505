/**
 * Everything the 🎮 button opens on the Solar System screen, loaded only when first used.
 * The 3D scene stays live behind the games that need it (Find it!, Fast and slow).
 */
import type { Say } from '../games/ui'
import { FindIt, type FindTap } from './FindIt'
import { GamePicker } from './GamePicker'
import { PlanetsHome } from '../games/PlanetsHome'
import { SpeedDial } from './SpeedDial'
import { DayNight } from './DayNight'
import type { HomeMode } from './modes'

export default function HomeGames({
  picker,
  mode,
  findTap,
  onPick,
  onClosePicker,
  onExit,
  onSay,
  onStar,
  timeScale,
  onTimeScale,
}: {
  picker: boolean
  mode: HomeMode
  findTap: FindTap | null
  onPick: (m: HomeMode) => void
  onClosePicker: () => void
  onExit: () => void
  onSay: Say
  onStar: () => void
  timeScale: number
  onTimeScale: (t: number) => void
}) {
  return (
    <>
      {mode === 'find' && <FindIt tap={findTap} onSay={onSay} onStar={onStar} onExit={onExit} />}
      {mode === 'build' && <PlanetsHome onExit={onExit} onSay={onSay} onWin={onStar} />}
      {mode === 'speed' && <SpeedDial timeScale={timeScale} onTimeScale={onTimeScale} onSay={onSay} onExit={onExit} />}
      {mode === 'daynight' && <DayNight onSay={onSay} onExit={onExit} onStar={onStar} />}
      {picker && <GamePicker onPick={onPick} onClose={onClosePicker} onSay={onSay} />}
    </>
  )
}
