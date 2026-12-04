/**
 * The child's learning journey: 8 planets, 3 steps each, shown in the space passport.
 *   1. visit   – fly to the planet and hear its name
 *   2. words   – tap its 3 word cards (ORBIT, HOT, RING…)
 *   3. land    – land on it (🚀 LAND, the passport stamp)
 * All of it stays on the iPad. The parent page reads the same data.
 */
import { PLANET_MAP, PLANET_ORDER, type PlanetId } from './planetsData'
import { passport } from '../worlds/stores'
import { KEYS, savedStore } from '../utils/storage'

export type JourneyPlanet = Exclude<PlanetId, 'sun'>
export const JOURNEY_PLANETS = PLANET_ORDER.filter((id): id is JourneyPlanet => id !== 'sun')

interface Journey {
  /** planets the child flew to */
  visited: JourneyPlanet[]
  /** word cards tapped, as "mars:RED" */
  words: string[]
}
export const journey = savedStore<Journey>(KEYS.journey, { visited: [], words: [] })

export function markVisit(id: PlanetId | 'system') {
  if (id === 'system' || id === 'sun') return
  const j = journey.get()
  if (!j.visited.includes(id)) journey.set({ visited: [...j.visited, id] })
}
export function markWord(id: PlanetId | 'system', word: string) {
  if (id === 'system' || id === 'sun') return
  const key = `${id}:${word}`
  const j = journey.get()
  if (!j.words.includes(key)) journey.set({ words: [...j.words, key] })
}

export interface PlanetProgress {
  id: JourneyPlanet
  visited: boolean
  /** word cards tapped, 0..total */
  words: number
  totalWords: number
  landed: boolean
  done: boolean
}
export function progressOf(id: JourneyPlanet, j: Journey = journey.get(), stamps: string[] = passport.get().stamps): PlanetProgress {
  const all = PLANET_MAP[id].vocabWords.map((w) => w.word)
  const words = all.filter((w) => j.words.includes(`${id}:${w}`)).length
  const visited = j.visited.includes(id)
  const landed = stamps.includes(id)
  return { id, visited, words, totalWords: all.length, landed, done: visited && words === all.length && landed }
}
export function journeySummary(j: Journey = journey.get(), stamps: string[] = passport.get().stamps) {
  const planets = JOURNEY_PLANETS.map((id) => progressOf(id, j, stamps))
  return {
    planets,
    done: planets.filter((p) => p.done).length,
    /** English words the child has heard by tapping: planet names visited + word cards */
    words: planets.reduce((n, p) => n + (p.visited ? 1 : 0) + p.words, 0),
    totalWords: planets.reduce((n, p) => n + 1 + p.totalWords, 0),
  }
}

/** Calls `fn` with the number of finished planets whenever it goes up. */
export function onPlanetDone(fn: (done: number) => void) {
  let last = journeySummary().done
  const check = () => {
    const now = journeySummary().done
    if (now > last) fn(now)
    last = now
  }
  const a = journey.subscribe(check)
  const b = passport.subscribe(check)
  return () => {
    a()
    b()
  }
}

export const JOURNEY_LINES = {
  firstTap: { en: 'Tap a planet to fly there!', vi: 'Chạm vào một hành tinh để bay tới đó nhé!' },
  planetDone: { en: 'Planet complete! Great job!', vi: 'Xong một hành tinh rồi! Con giỏi quá!' },
  allDone: { en: 'You explored all eight planets! You are a space explorer!', vi: 'Con đã khám phá cả tám hành tinh! Con là nhà thám hiểm vũ trụ!' },
  passport: { en: 'Visit, tap the words, and land!', vi: 'Bay tới, chạm các từ, rồi hạ cánh nhé!' },
}
export function journeyTexts() {
  return Object.values(JOURNEY_LINES).map((l) => l.en)
}
