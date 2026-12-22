/**
 * The one place the app saves things on the iPad (localStorage). Nothing is ever uploaded.
 *
 * Every saved key is listed in KEYS, and the data carries a version number. When a later version
 * of the app changes the shape of what it saves, add a step to MIGRATIONS: the step runs once, on
 * the first start of the new version, so an update never loses the child's stars, stickers or story.
 */

import { useSyncExternalStore } from 'react'

/** Every key the app saves, so nothing is saved outside this list. */
export const KEYS = {
  settings: 'space-atlas-settings',
  stars: 'space-atlas-stars',
  story: 'space-atlas-story',
  rocket: 'space-atlas-rocket',
  station: 'space-atlas-station',
  cosmo: 'space-atlas-cosmo',
  me: 'space-atlas-me',
  sky: 'space-atlas-sky',
  seaDex: 'space-atlas-seadex',
  passport: 'space-atlas-passport',
  myPlanet: 'space-atlas-myplanet',
  journey: 'space-atlas-journey',
  playtime: 'space-atlas-playtime',
  usage: 'space-atlas-usage',
  errors: 'space-atlas-errors',
} as const
export type StorageKey = (typeof KEYS)[keyof typeof KEYS]

const VERSION_KEY = 'space-atlas-version'
/** Bump together with a new step in MIGRATIONS. */
export const STORAGE_VERSION = 2

/**
 * MIGRATIONS[n] upgrades saved data from version n to n + 1.
 * Version 0 = everything saved before this file existed: same shapes, so nothing to change.
 */
const MIGRATIONS: Array<() => void> = [
  () => {
    /* 0 → 1: the data is already in the version-1 shape */
  },
  () => {
    // 1 → 2: the Vietnamese meaning is now said after the English by default (parents can turn it
    // off again); Captain Star's corner was removed, so its saved progress and suit are dropped.
    const raw = rawGet('space-atlas-settings')
    if (raw) {
      const s = JSON.parse(raw)
      if (s && typeof s === 'object') rawSet('space-atlas-settings', JSON.stringify({ ...s, vietnameseVoice: true }))
    }
    rawRemove('space-atlas-hero')
    rawRemove('space-atlas-herostyle')
  },
]

function rawGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null // private mode or storage switched off
  }
}
function rawRemove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* storage switched off */
  }
}
function rawSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode or full: the app keeps working, it just does not remember */
  }
}

/** Runs once at start-up, before anything is read. Safe to call again. */
export function migrateStorage() {
  const from = parseInt(rawGet(VERSION_KEY) ?? '0', 10) || 0
  if (from >= STORAGE_VERSION) return
  for (let v = from; v < STORAGE_VERSION; v++) {
    try {
      MIGRATIONS[v]?.()
    } catch {
      /* a failed step keeps the old data as it was, never deletes it */
    }
  }
  rawSet(VERSION_KEY, String(STORAGE_VERSION))
}

/** Saved JSON, or `fallback` when nothing (or something unreadable) is saved. */
export function readJSON<T>(key: StorageKey, fallback: T): T {
  const raw = rawGet(key)
  if (raw == null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** Saved object merged over `defaults`, so a field added in a later version gets its default. */
export function readObject<T extends object>(key: StorageKey, defaults: T): T {
  const v = readJSON<Partial<T> | null>(key, null)
  return v && typeof v === 'object' && !Array.isArray(v) ? { ...defaults, ...v } : defaults
}

export function writeJSON(key: StorageKey, value: unknown) {
  rawSet(key, JSON.stringify(value))
}

/**
 * A saved object that screens can watch: `get()`, `set(partial)`, and the hook `use()`.
 * Every screen showing it redraws when it changes.
 */
export function savedStore<T extends object>(key: StorageKey, defaults: T) {
  let value: T = readObject(key, defaults)
  const listeners = new Set<() => void>()
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }
  return {
    get: () => value,
    set(v: Partial<T>) {
      value = { ...value, ...v }
      writeJSON(key, value)
      listeners.forEach((l) => l())
    },
    subscribe,
    use(): T {
      return useSyncExternalStore(subscribe, () => value)
    },
  }
}

// Every saved store imports this file first, so the data is upgraded before anything reads it.
migrateStorage()
