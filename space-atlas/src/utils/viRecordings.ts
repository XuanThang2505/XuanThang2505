/**
 * Vietnamese voice recorded by the family (stored on the device in IndexedDB).
 * A parent's voice has correct tones and the child loves it; lines without a recording fall back
 * to the system Vietnamese voice.
 */
import { missionTexts } from '../data/missionsData'
import { skyTexts } from '../data/skyData'
import { homeTexts } from '../data/homeData'
import { FACTS, GAME_LINES, PLANETS, PUZZLE_LINES, QUIZ, STICKERS, SYSTEM_LESSON } from '../data/planetsData'
import { OCEAN_WORDS, ROCKET_COLORS, ROCKET_LINES, SPLASH_LINES, STATION_LINES, STORY, WISH_LINES } from '../data/storyData'
import { CREATURES, DIVE_LINES, DOLPHIN_LEVEL_LINES, FLY_LINES, WORKSHOP_LINES, ZONES } from '../data/moreData'
import { worldTexts } from '../data/worldsData'
import { JOURNEY_LINES } from '../data/journey'
import { PLAYTIME_LINES } from '../parents/playtime'
import { ME_LINES } from '../data/meData'
import { slugify } from './slug'

const DB = 'space-atlas-vi'
const STORE = 'clips'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((res, rej) => {
        const req = fn(db.transaction(STORE, mode).objectStore(STORE))
        req.onsuccess = () => res(req.result)
        req.onerror = () => rej(req.error)
      }),
  )
}

export const viKey = (text: string) => slugify(text)
export const saveVi = (text: string, blob: Blob) => tx('readwrite', (s) => s.put(blob, viKey(text))).then(() => undefined)
export const getVi = (text: string) => tx<Blob | undefined>('readonly', (s) => s.get(viKey(text))).catch(() => undefined)
export const deleteVi = (text: string) => tx('readwrite', (s) => s.delete(viKey(text))).then(() => undefined)
export const listVi = () => tx<IDBValidKey[]>('readonly', (s) => s.getAllKeys()).then((k) => new Set(k.map(String))).catch(() => new Set<string>())

/** A recording as text, so it fits in a JSON file. */
export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
export function base64ToBlob(data: string, mime: string): Blob {
  const bin = atob(data)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

/** All recordings on this device by key (backup), and putting them back (restore). */
export async function readAllVi(): Promise<{ key: string; blob: Blob }[]> {
  const out: { key: string; blob: Blob }[] = []
  for (const key of await listVi()) {
    const blob = await tx<Blob | undefined>('readonly', (s) => s.get(key)).catch(() => undefined)
    if (blob) out.push({ key, blob })
  }
  return out
}
export async function writeAllVi(clips: { key: string; blob: Blob }[]) {
  await tx('readwrite', (s) => s.clear())
  for (const c of clips) await tx('readwrite', (s) => s.put(c.blob, c.key))
}

/** Every Vietnamese line of the app, most important first (names, then phrases, facts, games, story). */
export function allViLines(): string[] {
  const out: string[] = []
  PLANETS.forEach((p) => out.push(p.vietnameseName))
  out.push(SYSTEM_LESSON.vietnameseName)
  PLANETS.forEach((p) => p.vocabWords.forEach((w) => out.push(w.vi)))
  STICKERS.forEach((s) => out.push(s.vi))
  Object.values(GAME_LINES).forEach((l) => out.push(l.vi))
  ;[PUZZLE_LINES.start, PUZZLE_LINES.tryAgain, PUZZLE_LINES.done, ...PUZZLE_LINES.praise].forEach((l) => out.push(l.vi))
  ;[STORY.hello, STORY.tapWord, STORY.finale, ...Object.values(STORY.intro), ...STORY.crystal, ...Object.values(WISH_LINES), STATION_LINES.title].forEach((l) => out.push(l.vi))
  ;[...Object.values(SPLASH_LINES), ROCKET_LINES.build, ...ROCKET_LINES.count, ...ROCKET_LINES.trips, ...OCEAN_WORDS, ...ROCKET_COLORS].forEach((l) => out.push(l.vi))
  ;[...Object.values(DIVE_LINES), ...Object.values(WORKSHOP_LINES), ...Object.values(DOLPHIN_LEVEL_LINES), ...Object.values(FLY_LINES), ...ZONES, ...CREATURES].forEach((l) => out.push(l.vi))
  out.push(...Object.values(JOURNEY_LINES).map((l) => l.vi), PLAYTIME_LINES.timeUp.vi)
  out.push(...missionTexts().vi)
  out.push(...skyTexts().vi, ...homeTexts().vi)
  out.push(...worldTexts().vi, ...Object.values(ME_LINES).map((l) => l.vi))
  PLANETS.forEach((p) => out.push(p.vietnameseSub, p.compare.vi))
  out.push(SYSTEM_LESSON.vietnameseSub)
  Object.values(FACTS).forEach((list) => list.forEach((f) => out.push(f[2])))
  QUIZ.forEach((q) => out.push(q[2]))
  const seen = new Set<string>()
  return out.filter((t) => {
    const k = viKey(t)
    if (!t || seen.has(k)) return false
    seen.add(k)
    return true
  })
}

/**
 * All family recordings in one file a parent can save (Files app) and send to us, so the voice can
 * ship with the app for every child: scripts/import_vi.py turns it into /audio/vi clips.
 */
export async function exportViFile(): Promise<Blob> {
  const clips: { slug: string; text: string; mime: string; data: string }[] = []
  for (const text of allViLines()) {
    const blob = await getVi(text)
    if (!blob) continue
    clips.push({ slug: viKey(text), text, mime: blob.type, data: await blobToBase64(blob) })
  }
  return new Blob([JSON.stringify({ app: 'space-atlas', kind: 'vi-voice', version: 1, clips })], { type: 'application/json' })
}
