/**
 * PLAY menu and the voice-led games. Stars earned are saved on the device.
 *
 *  - Which planet? (4+): hear a question, tap one of 3 planets
 *  - Jigsaw (4+) and Memory (5+), in their own files
 *  (Build the Solar System lives on the Solar System screen, under 🎮 PLAY.)
 *
 * Kid rules everywhere: no losing, no timer, everything is spoken, a wrong tap just
 * says "Try again!" and (after two misses) the right answer starts to glow.
 */
import { setSubPlace } from '../parents/usage'
import { useEffect, useMemo, useRef, useState } from 'react'
import { HOME_LINES } from '../data/homeData'
import { CardGrid, Pic, type CardItem } from './CardGrid'
import { GAME_LINES, PLANET_MAP, PLANET_ORDER, PUZZLE_LINES, QUIZ, type PlanetId } from '../data/planetsData'
import { playBoing, playSparkle } from '../utils/soundEffects'
import { speak, stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'
import { PlanetBall2D } from './PlanetBall2D'
import { MemoryPairs } from './MemoryPairs'
import { PlanetJigsaw } from './PlanetJigsaw'
import { NewStickerPopup, StickerBook, stickersUnlocked } from './StickerBook'
import { StoryMode } from '../story/StoryMode'
import { Station } from '../story/Station'
import { ShootingWish } from '../story/ShootingWish'
import { loadRocket, loadStory } from '../data/storyData'
import { RocketLab } from '../story/RocketLab'
import { DeepSea } from '../story/DeepSea'
import { MeScreen } from '../me/MeScreen'
import { MeAstronaut } from '../me/MeAstronaut'
import { RobotWorkshop } from '../story/RobotWorkshop'
import { DolphinGame } from '../story/DolphinGame'
import { RocketArt } from '../story/Rocket'
import { Cosmo, Splash } from '../story/Cosmo'
import { Done, QuestionButton, Screen, shuffle, TopBar, wait } from './ui'

import type { Say } from './ui'
type Game = 'menu' | 'ocean' | 'planets' | 'quiz' | 'jigsaw' | 'memory' | 'stickers' | 'story' | 'station' | 'wish' | 'rocket' | 'dolphin' | 'sea' | 'workshop' | 'me' | 'sky'
/** Games with their own big celebrations: a new-sticker popup waits until the child is back in the menu. */
const CALM: Game[] = ['story', 'station', 'wish', 'rocket', 'dolphin', 'sea', 'workshop', 'me', 'sky']

import { loadStars, saveStars } from './stars'
export { loadStars, saveStars }

// ---------------------------------------------------------------- menus
/** PLAY and ME, and the two small groups inside PLAY. At most 5 big cards per screen. */
type MenuId = 'play' | 'me' | 'ocean' | 'planets'
function Menu({ id, extras, stars, onPick, onClose, onSay }: { id: MenuId; extras: boolean; stars: number; onPick: (g: Game) => void; onClose: () => void; onSay: Say }) {
  const L = useLayout()
  const c0 = L.compact
  const line = id === 'me' ? HOME_LINES.me : id === 'ocean' ? HOME_LINES.ocean : id === 'planets' ? HOME_LINES.planets : HOME_LINES.play
  useEffect(() => {
    const t = setTimeout(() => onSay(line.en, line.vi), 400)
    return () => clearTimeout(t)
  }, [onSay, line])
  const art = (n: number) => (c0 ? n * 0.55 : n)
  const story = loadStory()
  const items: CardItem[] =
    id === 'play'
      ? [
          // space only; the ocean games (not about space) appear at the end when a parent turns on the extras
          { id: 'planets', art: <PlanetBall2D id="saturn" size={art(96)} />, en: 'Planet games', vi: 'Đoán, ghép ảnh, lật thẻ', tag: '3 GAMES', cls: 'from-fuchsia-500 via-violet-600 to-indigo-900' },
          { id: 'story', art: <Cosmo size={art(110)} />, en: "Cosmo's mission", vi: story.finished ? 'Đã xong! Chơi lại nhé' : `Tìm pha lê · ${story.done}/8 💎`, tag: 'STORY', cls: 'from-sky-400 via-blue-600 to-indigo-900' },
          { id: 'rocket', art: <RocketArt design={loadRocket()} size={art(130)} flame={0.6} />, en: 'Rocket lab', vi: 'Làm tên lửa và phóng!', cls: 'from-cyan-400 via-sky-600 to-blue-900' },
          ...(extras ? [{ id: 'ocean', art: <Splash size={art(130)} />, en: "Splash's ocean", vi: 'Cá heo và lặn biển sâu', tag: 'BONUS', cls: 'from-teal-300 via-cyan-600 to-blue-900' }] : []),
        ]
      : id === 'me'
        ? [
            { id: 'me', art: <MeAstronaut size={art(130)} float={false} />, en: 'Me in space', vi: 'Ảnh và bộ đồ của con', cls: 'from-slate-300 via-sky-600 to-indigo-900' },
            { id: 'stickers', art: <Pic e="🌟" />, en: 'My stickers', vi: `${stickersUnlocked(stars)}/12 hình dán`, cls: 'from-amber-300 via-orange-500 to-rose-700' },
            { id: 'station', art: <Pic e="🛰️" />, en: 'My station', vi: 'Trang trí trạm vũ trụ', cls: 'from-violet-500 via-indigo-700 to-slate-900' },
            { id: 'workshop', art: <Pic e="🔧" />, en: 'Robot shop', vi: 'Trang trí Cosmo', cls: 'from-cyan-500 via-teal-700 to-slate-900' },
          ]
        : id === 'ocean'
          ? [
              { id: 'dolphin', art: <Splash size={art(140)} />, en: 'Dolphin games', vi: '3 cấp độ: bắt, nghe, đếm', tag: '3 LEVELS', cls: 'from-teal-300 via-cyan-600 to-blue-800' },
              { id: 'sea', art: <Pic e="🤿" />, en: 'Deep sea dive', vi: 'Lặn tìm 14 con vật biển', cls: 'from-blue-400 via-indigo-700 to-slate-900' },
            ]
          : [
              { id: 'quiz', art: <Pic e="🎯" />, en: 'Which planet?', vi: 'Nghe và chọn', tag: '4+', cls: 'from-amber-400 to-orange-700' },
              { id: 'jigsaw', art: <Pic e="🖼️" />, en: 'Jigsaw', vi: 'Ghép ảnh hành tinh', tag: '4+', cls: 'from-sky-400 to-blue-800' },
              { id: 'memory', art: <Pic e="🃏" />, en: 'Memory', vi: 'Lật thẻ tìm cặp', tag: '5+', cls: 'from-rose-400 to-pink-800' },
            ]
  const title = id === 'me' ? 'Me 🧑‍🚀' : id === 'ocean' ? "Splash's ocean 🐬" : id === 'planets' ? 'Planet games 🪐' : "Let's play! 🎮"
  return (
    <Screen>
      <TopBar onBack={onClose} backLabel={id === 'play' || id === 'me' ? 'HOME' : 'BACK'} stars={stars} middle={<div className={`font-black ${c0 ? 'text-xl' : 'text-4xl'}`}>{title}</div>} />
      <div className="flex flex-1 items-center justify-center overflow-y-auto p-3">
        <CardGrid items={items} onPick={(g) => onPick(g as Game)} />
      </div>
    </Screen>
  )
}

// ---------------------------------------------------------------- quiz
function Quiz({ stars, onBack, onStar, onSay }: { stars: number; onBack: () => void; onStar: () => void; onSay: Say }) {
  const L = useLayout()
  const [round, setRound] = useState(0)
  const questions = useMemo(() => shuffle(QUIZ).slice(0, 5), [round])
  const [qi, setQi] = useState(0)
  const [wrong, setWrong] = useState<PlanetId[]>([])
  const [right, setRight] = useState<PlanetId | null>(null)
  const [earned, setEarned] = useState(0)
  const [done, setDone] = useState(false)
  const alive = useRef(true)
  const busy = useRef(false)
  const q = questions[qi]

  const options = useMemo(() => {
    const others = PLANET_ORDER.concat('sun' as PlanetId).filter((p) => p !== q[3])
    return shuffle([q[3], ...shuffle(others).slice(0, 2)])
  }, [q])

  useEffect(() => {
    alive.current = true
    busy.current = false
    setWrong([])
    setRight(null)
    const t = setTimeout(() => alive.current && onSay(q[1], q[2]), qi === 0 ? 700 : 300)
    return () => clearTimeout(t)
  }, [q, qi, onSay])
  useEffect(
    () => () => {
      alive.current = false
      stopSpeaking()
    },
    [],
  )

  const pick = async (p: PlanetId) => {
    if (busy.current || wrong.includes(p)) return
    if (p === q[3]) {
      busy.current = true
      setRight(p)
      playSparkle()
      if (wrong.length === 0) {
        setEarned((e) => e + 1)
        onStar()
      }
      await speak(PLANET_MAP[p].englishName + '!')
      if (!alive.current) return
      const praise = [...PUZZLE_LINES.praise, GAME_LINES.super][Math.floor(Math.random() * 4)]
      await speak(praise.en, { interrupt: false })
      if (!alive.current) return
      await wait(400)
      if (!alive.current) return
      if (qi + 1 < questions.length) setQi(qi + 1)
      else {
        setDone(true)
        playSparkle()
        onSay(GAME_LINES.youDidIt.en, GAME_LINES.youDidIt.vi)
      }
    } else {
      setWrong((w) => [...w, p])
      playBoing()
      await speak(PUZZLE_LINES.tryAgain.en)
      if (alive.current && !busy.current) void speak(q[1], { interrupt: false })
    }
  }

  const again = () => {
    stopSpeaking()
    setQi(0)
    setEarned(0)
    setDone(false)
    setRound((r) => r + 1)
  }

  return (
    <Screen>
      <TopBar
        onBack={onBack}
        stars={stars}
        middle={
          <div className="flex gap-2">
            {questions.map((_, i) => (
              <span key={i} className={`h-4 w-4 rounded-full ${done || i < qi ? 'bg-amber-400' : i === qi ? 'bg-white' : 'bg-white/25'}`} />
            ))}
          </div>
        }
      />
      {done ? (
        <Done title="You did it!" sub={`Giỏi quá! Con được ${earned} ngôi sao`} stars={earned} onAgain={again} onBack={onBack} />
      ) : (
        <div className={`flex flex-1 flex-col items-center justify-center px-3 ${L.compact ? 'gap-4 pb-2' : 'gap-8 pb-6'}`}>
          <QuestionButton icon={q[0]} en={q[1]} vi={q[2]} onSay={onSay} />
          <div className={`flex flex-wrap justify-center ${L.compact ? 'gap-3' : 'gap-6'}`}>
            {options.map((p) => {
              const bad = wrong.includes(p)
              const good = right === p
              // after two misses the answer glows, so nobody gets stuck
              const hint = wrong.length >= 2 && p === q[3] && !good
              return (
                <button
                  key={p + qi + round}
                  data-testid="quiz-option"
                  data-planet={p}
                  onClick={() => void pick(p)}
                  className={`relative flex flex-col items-center rounded-card border-4 bg-slate-900/60 shadow-xl transition active:scale-95 ${
                    L.compact ? (L.portrait ? 'w-[112px] gap-1 p-2' : 'w-[132px] gap-1 p-2') : 'w-52 gap-3 p-5 lg:w-60'
                  } ${
                    good ? 'scale-110 border-amber-300 bg-amber-400/25' : bad ? 'border-transparent opacity-40' : hint ? 'animate-pulse border-amber-300' : 'border-white/10'
                  } ${bad ? 'animate-wiggle' : ''}`}
                >
                  <PlanetBall2D id={p} size={L.compact ? (L.portrait ? 80 : 88) : 120} />
                  <span className={`font-extrabold tracking-wide ${L.compact ? 'text-[13px]' : 'text-xl'}`}>{PLANET_MAP[p].englishName}</span>
                  {good && <span className="animate-word-pop absolute -right-3 -top-3 text-5xl">⭐</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </Screen>
  )
}

// ---------------------------------------------------------------- hub
export function GamesHub({
  stars,
  onStar,
  onClose,
  onSay,
  section,
  extras = false,
}: {
  /** show the games that are not about space (Splash's ocean) – a parent setting */
  extras?: boolean
  stars: number
  onStar: () => void
  onClose: (to3D: boolean) => void
  onSay: Say
  /** which door opened the hub */
  section: 'play' | 'me'
}) {
  const [game, setGame] = useState<Game>('menu')
  useEffect(() => setSubPlace(game), [game])
  useEffect(() => () => setSubPlace(''), [])
  const [popup, setPopup] = useState<number | null>(null)
  const [pending, setPending] = useState<number | null>(null)
  const seen = useRef(stickersUnlocked(stars))
  // a new sticker earned while playing → celebrate it (after the game's own voice line)
  useEffect(() => {
    const now = stickersUnlocked(stars)
    if (now > seen.current) {
      const idx = now - 1
      seen.current = now
      setPending(idx)
    }
  }, [stars])
  // classic games: wait for the name + fun fact being said first; the big adventures: wait until
  // the child is back in the menu, so the popup never interrupts a story or a launch
  useEffect(() => {
    if (pending === null || CALM.includes(game)) return
    if (game === 'ocean' || game === 'planets') return
    const t = setTimeout(() => {
      setPopup(pending)
      setPending(null)
    }, game === 'menu' ? 700 : 5200)
    return () => clearTimeout(t)
  }, [pending, game])
  const go = (g: Game) => {
    stopSpeaking()
    setGame(g)
  }
  const OCEAN: Game[] = ['dolphin', 'sea']
  const PLANET_GAMES: Game[] = ['quiz', 'jigsaw', 'memory']
  // BACK goes one step up: game → its group → PLAY / ME → home
  const back = () => go(OCEAN.includes(game) ? 'ocean' : PLANET_GAMES.includes(game) ? 'planets' : 'menu')
  let screen: React.ReactNode
  if (game === 'quiz') screen = <Quiz stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'jigsaw') screen = <PlanetJigsaw stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'memory') screen = <MemoryPairs stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'stickers') screen = <StickerBook stars={stars} onBack={back} onSay={onSay} />
  else if (game === 'story') screen = <StoryMode stars={stars} onBack={back} onStar={onStar} onSay={onSay} onOpenStation={() => go('station')} />
  else if (game === 'station') screen = <Station stars={stars} onBack={back} onSay={onSay} />
  else if (game === 'rocket') screen = <RocketLab stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'dolphin') screen = <DolphinGame stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'me') screen = <MeScreen stars={stars} onBack={back} onSay={onSay} />
  else if (game === 'sea') screen = <DeepSea stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'workshop') screen = <RobotWorkshop stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'wish') screen = <ShootingWish stars={stars} onBack={back} onStar={onStar} onSay={onSay} />
  else if (game === 'ocean' || game === 'planets') screen = <Menu id={game} extras={extras} stars={stars} onPick={go} onClose={() => go('menu')} onSay={onSay} />
  else screen = <Menu id={section} extras={extras} stars={stars} onPick={go} onClose={() => onClose(false)} onSay={onSay} />
  return (
    <>
      {screen}
      {popup !== null && <NewStickerPopup index={popup} onClose={() => setPopup(null)} />}
    </>
  )
}
