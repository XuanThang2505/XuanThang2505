/**
 * Errors are written to a short list on the iPad (never sent anywhere). A parent can copy the
 * list from the parent settings and send it to us when something went wrong.
 */
import { KEYS, readJSON, writeJSON } from './storage'

export interface LoggedError {
  /** ISO time */
  t: string
  where: string
  message: string
}
const MAX = 20

export function readErrors(): LoggedError[] {
  const v = readJSON<unknown>(KEYS.errors, [])
  return Array.isArray(v) ? (v as LoggedError[]) : []
}
export function logError(where: string, error: unknown) {
  const message = (error instanceof Error ? `${error.name}: ${error.message}` : String(error)).slice(0, 300)
  writeJSON(KEYS.errors, [...readErrors(), { t: new Date().toISOString(), where, message }].slice(-MAX))
}
export function clearErrors() {
  writeJSON(KEYS.errors, [])
}

/** Also keep errors that happen outside React (timers, promises, sound). */
export function watchGlobalErrors() {
  window.addEventListener('error', (e) => logError('window', e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => logError('promise', e.reason))
}
