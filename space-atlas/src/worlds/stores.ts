/** Small saved stores for the explore features (passport stamps, my planet) + the overview clock. */
import { KEYS, savedStore } from '../utils/storage'
import type { SurfaceId, WorldId } from '../data/worldsData'

export const passport = savedStore<{ stamps: WorldId[] }>(KEYS.passport, { stamps: [] })

export interface MyPlanet {
  made: boolean
  name: string
  surface: SurfaceId
  size: 1 | 2 | 3
  rings: boolean
  moons: 0 | 1 | 2 | 3
}
export const myPlanet = savedStore<MyPlanet>(KEYS.myPlanet, { made: false, name: 'My planet', surface: 'ocean', size: 2, rings: true, moons: 1 })

/** Overview clock, written by the 3D scene, read by the HUD a few times a second (no re-render per frame). */
export const sim = { earthYears: 0, timeScale: 1 }
