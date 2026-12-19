import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
// The 3D engine is the biggest part of the app: load it in the background while the welcome
// screen is already on screen, so opening the app feels instant.
const SolarScene = lazy(() => import('./components/SolarScene').then((m) => ({ default: m.SolarScene })))
import { IPadHUD } from './components/IPadHUD'
import { WelcomeScreen } from './components/WelcomeScreen'
import { ScreenGuard } from './components/ScreenGuard'
import { HomeScreen, type Door } from './components/HomeScreen'
import { ParentAccess } from './parents/ParentCorner'
import { ParentIntro } from './parents/ParentIntro'
import { TimeUp } from './parents/TimeUp'
import { addPlaySeconds, timeIsUp } from './parents/playtime'
import { addUsageSeconds, setBasePlace } from './parents/usage'
const SkyHub = lazy(() => import('./sky/SkyHub'))
import { loadStars, saveStars } from './games/stars'
const GamesHub = lazy(() => import('./games/GamesHub').then((m) => ({ default: m.GamesHub })))
import type { ActiveEffect } from './components/PlanetMesh'
import { COUNT_STEP, effectDuration, lessonFor, PLANET_MAP, PLANET_ORDER, type ViewId, type VocabWord } from './data/planetsData'
import {
  hasVietnameseVoice,
  preloadVoiceClips,
  setSpeechRate,
  speakBilingual,
  speakSequence,
  stopSpeaking,
  unlockSpeech,
  type SpeechRate,
} from './utils/speech'
import { AmbientStars } from './story/AmbientStars'
import { ExploreBar } from './worlds/ExploreBar'
import { useLayout } from './utils/useLayout'
import type { Explore, ExploreKind } from './worlds/ExploreHost'
import { BEDTIME, OVERVIEW_LINES, type PlanetWorldId, type WorldId } from './data/worldsData'
import { myPlanet } from './worlds/stores'
import { JOURNEY_LINES, journey, markVisit, markWord, onPlanetDone } from './data/journey'
const ExploreHost = lazy(() => import('./worlds/ExploreHost'))
const MissionsHost = lazy(() => import('./missions/MissionsHost'))
const HomeGames = lazy(() => import('./home/HomeGames'))
import { FULL_SCREEN_MODES, type HomeMode } from './home/modes'
import type { FindTap } from './home/FindIt'
import { setOutputVolume, setAudioSleeping, ensureAudio, playArrive, playBoing, playPop, playSparkle, playWhoosh, setAudioRebuiltHandler, startMusic, stopMusic, unlockAudio } from './utils/soundEffects'
import { KEYS, readObject, writeJSON } from './utils/storage'

export interface Settings {
  rate: SpeechRate
  autoRotate: boolean
  music: boolean
  /** All sound on/off (on by default) and its volume 0–100, set in the parents' corner */
  sound: boolean
  volume: number
  vietnameseVoice: boolean
  /** Battery saver: lower resolution, no glow effect, 24 fps, no background sparkles */
  saver: boolean
  /** Extras that are not about space (Splash's ocean, Captain Star): off unless a parent turns them on */
  extras: boolean
  /** Daily play time in minutes; 0 = no limit */
  dailyMinutes: number
  /** The parent saw the first-start introduction */
  onboarded: boolean
}

const DEFAULT_SETTINGS: Settings = { rate: 'normal', autoRotate: true, music: true, sound: true, volume: 100, vietnameseVoice: false, saver: false, extras: false, dailyMinutes: 0, onboarded: false }
/** Nobody touched the screen for this long → the app goes to sleep (nothing is drawn or played). */
const SLEEP_AFTER_MS = 2 * 60_000

function loadSettings(): Settings {
  return readObject(KEYS.settings, DEFAULT_SETTINGS)
}

export default function App() {
  const [started, setStarted] = useState(false)
  const [welcomeGone, setWelcomeGone] = useState(false)
  useEffect(() => {
    if (!started) return
    const t = window.setTimeout(() => setWelcomeGone(true), 900)
    return () => window.clearTimeout(t)
  }, [started])
  const [planetId, setPlanetId] = useState<ViewId>('system')
  const [flying, setFlying] = useState(true)
  const [effect, setEffect] = useState<ActiveEffect | null>(null)
  const [activeWord, setActiveWord] = useState<string | null>(null)
  const [compareOn, setCompareOn] = useState(false)
  // home → four doors; the 3D scene only exists while the child is in SPACE
  const [door, setDoor] = useState<Door | 'home'>('home')
  const gamesOpen = door === 'play' || door === 'me'
  const [explore, setExplore] = useState<Explore | null>(null)
  // 🚀 MISSIONS: launch, pilot, galaxy ride, inside the Earth (their own full screens)
  const [missions, setMissions] = useState(false)
  // the 🎮 games of the Solar System screen: picker open?, which game, the last planet tapped
  const [pickerOpen, setPickerOpen] = useState(false)
  const [homeMode, setHomeMode] = useState<HomeMode>('free')
  const [findTap, setFindTap] = useState<FindTap | null>(null)
  const homeModeRef = useRef(homeMode)
  homeModeRef.current = homeMode
  const layout = useLayout()
  const [timeScale, setTimeScale] = useState(1)
  const [bedtime, setBedtime] = useState(false)
  const [stars, setStars] = useState(loadStars)
  const addStar = useCallback(() => setStars((n) => n + 1), [])
  useEffect(() => saveStars(stars), [stars])
  // a planet's three passport steps are all done: celebrate (wherever the last step happened)
  useEffect(
    () =>
      onPlanetDone((done) => {
        playSparkle()
        setStars((n) => n + 1)
        const line = done === 8 ? JOURNEY_LINES.allDone : JOURNEY_LINES.planetDone
        setTimeout(() => speakBilingual(line.en, line.vi, settingsRef.current.vietnameseVoice), 1200)
      }),
    [],
  )
  const [bounce, setBounce] = useState(0)
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [viVoice, setViVoice] = useState(false)
  const wordTimer = useRef<number | null>(null)
  const planet = lessonFor(planetId)
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  useEffect(() => {
    writeJSON(KEYS.settings, settings)
    setSpeechRate(settings.rate)
    setOutputVolume(settings.sound ? settings.volume / 100 : 0)
  }, [settings])

  // ---- sleep: after 2 minutes without a touch the 3D scene, music and animations all stop
  const [sleeping, setSleeping] = useState(false)
  useEffect(() => {
    if (!started) return
    let timer = 0
    const arm = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setSleeping(true), SLEEP_AFTER_MS)
    }
    arm()
    // a touch, and also letting go of a held button (BOOST / GO in the missions), counts as playing
    window.addEventListener('pointerdown', arm, { passive: true })
    window.addEventListener('pointerup', arm, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('pointerup', arm)
    }
  }, [started])
  useEffect(() => {
    document.documentElement.classList.toggle('app-sleeping', sleeping)
    setAudioSleeping(sleeping)
  }, [sleeping])

  // ---- what the child uses (counted on this iPad only, shown to parents)
  useEffect(() => {
    if (!started) return
    setBasePlace(door !== 'space' ? door : explore ? `explore:${explore.kind}` : missions ? 'space:missions' : bedtime ? 'space:bedtime' : homeMode !== 'free' ? `space:${homeMode}` : 'space')
  }, [started, door, explore, missions, bedtime, homeMode])

  // ---- daily play time (a parent setting): counted while awake and on screen
  const [timeUp, setTimeUp] = useState(false)
  useEffect(() => {
    if (!started || sleeping || timeUp) return
    if (timeIsUp(settings.dailyMinutes)) {
      setTimeUp(true)
      return
    }
    const STEP = 15
    const iv = window.setInterval(() => {
      if (document.hidden) return
      addPlaySeconds(STEP)
      addUsageSeconds(STEP)
      if (timeIsUp(settingsRef.current.dailyMinutes)) setTimeUp(true)
    }, STEP * 1000)
    return () => window.clearInterval(iv)
  }, [started, sleeping, timeUp, settings.dailyMinutes])

  const wantMusic = started && settings.music && settings.sound && !sleeping && !timeUp
  const wantMusicRef = useRef(wantMusic)
  wantMusicRef.current = wantMusic
  useEffect(() => {
    if (wantMusic && !document.hidden) startMusic()
    else stopMusic()
  }, [wantMusic])

  // Battery + iOS: no music while the app is in the background; wake the sound engine on return;
  // if iOS killed the engine (call, lock screen) it is rebuilt and the music restarts.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) stopMusic()
      else {
        void ensureAudio().then(() => wantMusicRef.current && startMusic())
      }
    }
    document.addEventListener('visibilitychange', onVis)
    setAudioRebuiltHandler(() => wantMusicRef.current && startMusic())
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      setAudioRebuiltHandler(null)
    }
  }, [])

  const say = useCallback((en: string, vi?: string) => speakBilingual(en, vi, settingsRef.current.vietnameseVoice), [])

  const handleStart = useCallback(() => {
    // Everything here runs inside the tap → iOS unlocks audio + speech.
    void unlockAudio()
    unlockSpeech()
    playWhoosh()
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
    try {
      if (el.requestFullscreen) void el.requestFullscreen().catch(() => {})
      else el.webkitRequestFullscreen?.()
    } catch {
      /* not supported – fine */
    }
    setStarted(true)
    // load the 3D engine and the games quietly in the background so the doors open at once
    setTimeout(() => void import('./components/SolarScene'), 1500)
    setTimeout(() => void import('./games/GamesHub'), 6000)
    // only the first words a child hears, a few seconds after the intro flight
    setTimeout(() => void preloadVoiceClips(['SOLAR SYSTEM!', ...PLANET_ORDER.map((id) => PLANET_MAP[id].englishName + '!'), 'SUN!']), 4000)
    setTimeout(() => setViVoice(hasVietnameseVoice()), 800)
  }, [])

  const handleArrive = useCallback(
    (id: ViewId) => {
      setFlying(false)
      playArrive()
      setBounce((b) => b + 1)
      markVisit(id)
      const p = lessonFor(id)
      setTimeout(() => say(p.englishName + '!', p.vietnameseName), 150)
      // the very first time: Cosmo shows where to tap (Earth glows in the scene and in the dock)
      if (id === 'system' && journey.get().visited.length === 0) {
        setTimeout(() => {
          if (journey.get().visited.length) return
          say(JOURNEY_LINES.firstTap.en, JOURNEY_LINES.firstTap.vi)
          document.documentElement.classList.add('first-tap-hint')
        }, 2600)
        setTimeout(() => document.documentElement.classList.remove('first-tap-hint'), 20_000)
      } else if (id !== 'system') {
        document.documentElement.classList.remove('first-tap-hint')
      }
    },
    [say],
  )

  // where the child has been, so BACK can fly to the previous planet
  const [trail, setTrail] = useState<ViewId[]>([])
  const fromBack = useRef(false)
  const handleSelectPlanet = useCallback(
    (id: ViewId) => {
      // Find it!: a tap on a planet answers the question instead of flying there
      if (homeModeRef.current === 'find') {
        if (id !== 'system') setFindTap({ id, key: Date.now() })
        return
      }
      if (id === planetId) {
        playPop()
        setBounce((b) => b + 1)
        say(planet.englishName + '!', planet.vietnameseName)
        return
      }
      stopSpeaking()
      if (!fromBack.current) setTrail((t) => [...t, planetId].slice(-20))
      fromBack.current = false
      playWhoosh()
      setFlying(true)
      setEffect(null)
      setActiveWord(null)
      setCompareOn(false)
      setPlanetId(id)
    },
    [planetId, planet, say],
  )

  const handleBack = useCallback(() => {
    if (flying || !trail.length) return
    const prev = trail[trail.length - 1]
    setTrail((t) => t.slice(0, -1))
    fromBack.current = true
    handleSelectPlanet(prev)
  }, [flying, trail, handleSelectPlanet])

  const handleSpeakName = useCallback(() => {
    setBounce((b) => b + 1)
    say(planet.englishName + '!', planet.vietnameseName)
  }, [planet, say])

  const handleSpeakPhrase = useCallback(() => {
    say(planet.englishPhrase, planet.vietnameseSub)
  }, [planet, say])

  const handlePlanetTap = useCallback(() => {
    if (flying) return
    playBoing()
    handleSpeakName()
  }, [flying, handleSpeakName])

  const handleVocab = useCallback(
    (w: VocabWord) => {
      if (flying) return
      playSparkle()
      setEffect({ name: w.effect, key: Date.now() })
      setActiveWord(w.word)
      markWord(planetId, w.word)
      if (w.effect === 'countPlanets') {
        // "Mercury, Venus, Earth…" in step with the planets lighting up
        void speakSequence(
          PLANET_ORDER.map((id) => PLANET_MAP[id].englishName + '!'),
          COUNT_STEP,
        )
      } else {
        say(w.word + '!', w.vi)
      }
      if (wordTimer.current) window.clearTimeout(wordTimer.current)
      wordTimer.current = window.setTimeout(() => setActiveWord(null), effectDuration(w.effect) * 1000)
    },
    [flying, say, planetId],
  )

  const handleToggleCompare = useCallback(() => {
    if (flying || !('compare' in planet)) return
    playPop()
    if (!compareOn) say(planet.compare.en, planet.compare.vi)
    setCompareOn(!compareOn)
  }, [flying, compareOn, planet, say])

  const goHome = useCallback(() => {
    playPop()
    stopSpeaking()
    setEffect(null)
    setActiveWord(null)
    setCompareOn(false)
    setBedtime(false)
    setTimeScale(1)
    setPickerOpen(false)
    setHomeMode('free')
    setDoor('home')
  }, [])
  const openPicker = useCallback(() => {
    stopSpeaking()
    setPickerOpen(true)
  }, [])
  const startMode = useCallback((m: HomeMode) => {
    stopSpeaking()
    setPickerOpen(false)
    setEffect(null)
    setActiveWord(null)
    setCompareOn(false)
    setTimeScale(1)
    setFindTap(null)
    setHomeMode(m)
  }, [])
  const exitMode = useCallback(() => {
    stopSpeaking()
    setTimeScale(1)
    setHomeMode('free')
  }, [])
  const openDoor = useCallback((d: Door) => {
    stopSpeaking()
    if (d === 'space') {
      // every trip to SPACE starts with the intro flight to the whole Solar System
      setPlanetId('system')
      setTrail([])
      setFlying(true)
    }
    setDoor(d)
  }, [])

  const closeGames = useCallback(
    (to3D: boolean) => {
      playPop()
      stopSpeaking()
      if (to3D) openDoor('space')
      else setDoor('home')
    },
    [openDoor],
  )

  // ---- explore: land on planets, my age, my planet, tonight's sky, passport
  const openExplore = useCallback((e: Explore) => {
    playPop()
    stopSpeaking()
    setEffect(null)
    setActiveWord(null)
    setCompareOn(false)
    setExplore(e)
  }, [])
  const closeExplore = useCallback(() => {
    stopSpeaking()
    setExplore(null)
  }, [])
  const openMissions = useCallback(() => {
    playPop()
    stopSpeaking()
    setEffect(null)
    setActiveWord(null)
    setCompareOn(false)
    setMissions(true)
  }, [])
  const closeMissions = useCallback(() => {
    stopSpeaking()
    setMissions(false)
  }, [])
  const cycleTime = useCallback(() => {
    setTimeScale((t) => {
      const n = t === 1 ? 5 : t === 5 ? 25 : 1
      if (n > 1) say(OVERVIEW_LINES.time.en, OVERVIEW_LINES.time.vi)
      return n
    })
  }, [say])
  const onExtra = useCallback(
    (what: 'comet' | 'myplanet') => {
      playSparkle()
      if (what === 'comet') say(OVERVIEW_LINES.comet.en, OVERVIEW_LINES.comet.vi)
      else say(OVERVIEW_LINES.myPlanet.en, myPlanet.get().name)
    },
    [say],
  )
  const openAR = useCallback(() => {
    if (planetId === 'system' || planetId === 'sun') return
    playSparkle()
    void import('./worlds/ar').then((m) => m.openAR(planetId as PlanetWorldId)).catch(() => {})
  }, [planetId])

  // ---- bedtime planetarium: a calm guided trip, then the app goes to sleep
  const selectRef = useRef(handleSelectPlanet)
  selectRef.current = handleSelectPlanet
  const viewRef = useRef(planetId)
  viewRef.current = planetId
  useEffect(() => {
    if (!bedtime) return
    let stop = false
    stopMusic()
    void (async () => {
      for (const step of BEDTIME) {
        if (stop) return
        if (step.id !== viewRef.current) {
          selectRef.current(step.id)
          await new Promise((r) => setTimeout(r, 3400))
        } else await new Promise((r) => setTimeout(r, 600))
        if (stop) return
        await say(step.line.en, step.line.vi)
        await new Promise((r) => setTimeout(r, 1800))
      }
      if (stop) return
      setBedtime(false)
      setSleeping(true)
    })()
    return () => {
      stop = true
      stopSpeaking()
    }
  }, [bedtime, say])

  const exploreBar = (
    <ExploreBar
      view={planetId}
      flying={flying}
      timeScale={timeScale}
      L={layout}
      onTime={cycleTime}
      onOpen={(k: ExploreKind) => openExplore({ kind: k })}
      onLand={() => planetId !== 'system' && planetId !== 'sun' && openExplore({ kind: 'land', id: planetId as WorldId })}
      onMoon={() => openExplore({ kind: 'land', id: 'moon' })}
      onBedtime={() => {
        setTimeScale(1)
        setBedtime(true)
      }}
      onAR={openAR}
      onWhy={() => planetId !== 'system' && openExplore({ kind: 'why', id: planetId })}
      onVS={() => openExplore({ kind: 'vs', id: planetId === 'system' || planetId === 'sun' ? undefined : planetId })}
      onGames={openPicker}
      onMissions={openMissions}
    />
  )

  return (
    <div className="relative h-[100dvh] w-screen touch-none select-none overflow-hidden bg-space-night font-nunito">
      {started && door === 'space' && (
      <ScreenGuard name="space" onLeave={goHome}>
      <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center text-6xl"><span className="animate-float">🚀</span></div>}>
      <SolarScene
        viewId={planetId}
        started={started}
        effect={effect}
        compareOn={compareOn}
        autoRotate={settings.autoRotate}
        onArrive={handleArrive}
        onPlanetTap={handlePlanetTap}
        onSelectPlanet={handleSelectPlanet}
        paused={gamesOpen || sleeping || timeUp || !!explore || missions || FULL_SCREEN_MODES.includes(homeMode)}
        hidden={missions || FULL_SCREEN_MODES.includes(homeMode)}
        timeScale={timeScale}
        onExtra={onExtra}
        saver={settings.saver}
      />
      </Suspense>
      </ScreenGuard>
      )}

      <AmbientStars on={started && door === 'space' && !sleeping && !settings.saver} />

      {started && door === 'home' && (
        <HomeScreen
          stars={stars}
          onOpen={openDoor}
          onSay={say}
          muted={!settings.sound || settings.volume === 0}
          corner={<ParentAccess settings={settings} hasViVoice={viVoice} stars={stars} onSettingsChange={setSettings} />}
        />
      )}

      {started && gamesOpen && (
        <Suspense fallback={<div className="absolute inset-0 z-30 flex items-center justify-center bg-space-deep text-6xl"><span className="animate-float">🚀</span></div>}>
          <ScreenGuard name={`games-${door}`} onLeave={() => closeGames(false)}>
            <GamesHub key={door} section={door as 'play' | 'me'} extras={settings.extras} stars={stars} onStar={addStar} onClose={closeGames} onSay={say} />
          </ScreenGuard>
        </Suspense>
      )}

      {started && door === 'stars' && (
        <Suspense fallback={<div className="absolute inset-0 z-30 flex items-center justify-center bg-space-deep text-6xl"><span className="animate-float">✨</span></div>}>
          <ScreenGuard name="stars" onLeave={goHome}>
            <SkyHub stars={stars} onStar={addStar} onBack={goHome} onSay={say} />
          </ScreenGuard>
        </Suspense>
      )}

      {started && door === 'space' && explore && (
        <Suspense fallback={<div className="absolute inset-0 z-30 flex items-center justify-center bg-space-deep text-6xl"><span className="animate-float">🚀</span></div>}>
          <ScreenGuard name={`explore-${explore.kind}`} onLeave={closeExplore}>
            <ExploreHost explore={explore} stars={stars} onClose={closeExplore} onStar={addStar} onSay={say} />
          </ScreenGuard>
        </Suspense>
      )}

      {started && door === 'space' && missions && !explore && (
        <Suspense fallback={<div className="absolute inset-0 z-30 flex items-center justify-center bg-space-deep text-6xl"><span className="animate-float">🚀</span></div>}>
          <ScreenGuard name="missions" onLeave={closeMissions}>
            <MissionsHost
              stars={stars}
              onClose={closeMissions}
              onStar={addStar}
              onSay={say}
              onLand={(id) => {
                // the ship arrived: land on that world (BACK from the surface returns to the 3D view)
                setMissions(false)
                openExplore({ kind: 'land', id })
              }}
            />
          </ScreenGuard>
        </Suspense>
      )}

      {started && door === 'space' && bedtime && (
        <div className="pointer-events-none absolute inset-0 z-20 bg-space-dusk/40 font-nunito">
          <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-slate-900/80 px-4 py-1 text-lg font-black text-sky-100">🌙 Bedtime · Giờ đi ngủ</div>
          <button
            data-testid="bedtime-stop"
            onClick={() => setBedtime(false)}
            className="pointer-events-auto absolute right-4 top-4 rounded-full bg-slate-800/90 px-4 py-2 text-lg font-black text-white"
            style={{ minHeight: 44 }}
          >
            ✕ STOP
          </button>
        </div>
      )}

      {started && door === 'space' && (pickerOpen || homeMode !== 'free') && (
        <ScreenGuard name={`solar-${homeMode}`} onLeave={exitMode}>
        <Suspense fallback={null}>
          <HomeGames
            picker={pickerOpen}
            mode={homeMode}
            findTap={findTap}
            onPick={startMode}
            onClosePicker={() => setPickerOpen(false)}
            onExit={exitMode}
            onSay={say}
            onStar={addStar}
            timeScale={timeScale}
            onTimeScale={setTimeScale}
          />
        </Suspense>
        </ScreenGuard>
      )}

      {started && door === 'space' && !explore && !missions && !bedtime && homeMode === 'free' && (
        <IPadHUD
          planet={planet}
          currentId={planetId}
          flying={flying}
          nameBounceKey={bounce}
          activeWord={activeWord}
          compareOn={compareOn}
          settings={settings}
          hasViVoice={viVoice}
          onSpeakName={handleSpeakName}
          onSpeakPhrase={handleSpeakPhrase}
          onVocab={handleVocab}
          onToggleCompare={handleToggleCompare}
          onSelectPlanet={handleSelectPlanet}
          onBack={trail.length ? handleBack : undefined}
          onOpenGames={goHome}
          explore={exploreBar}
          stars={stars}
          onFact={say}
          onSettingsChange={setSettings}
        />
      )}

      {/* the welcome screen fades out, then is removed: its waves and characters would keep
          animating (and using the battery) behind everything for the whole session */}
      {!welcomeGone && <WelcomeScreen onStart={handleStart} leaving={started} />}

      {!settings.onboarded && <ParentIntro settings={settings} onDone={setSettings} />}

      {started && timeUp && (
        <TimeUp
          onSay={say}
          onMore={() => {
            playSparkle()
            setTimeUp(false)
          }}
        />
      )}

      {sleeping && (
        <button
          data-testid="sleep-overlay"
          aria-label="Wake up"
          onClick={() => {
            setSleeping(false)
            void ensureAudio()
          }}
          className="absolute inset-0 z-[70] flex flex-col items-center justify-center gap-3 bg-space-black font-nunito text-white"
        >
          <span className="text-7xl">😴</span>
          <span className="text-3xl font-black">Cosmo is sleeping…</span>
          <span className="text-lg font-bold text-sky-200">Chạm để đánh thức · Tap to wake up</span>
        </button>
      )}
    </div>
  )
}
