/** Stars earned in the games, saved on the device (kept apart so the 3D screen loads without the games). */
import { KEYS, readJSON, writeJSON } from '../utils/storage'

export function loadStars() {
  const n = Number(readJSON<unknown>(KEYS.stars, 0))
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}
export function saveStars(n: number) {
  writeJSON(KEYS.stars, n)
}
