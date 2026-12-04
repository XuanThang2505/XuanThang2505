/** Minutes played today, counted only while the app is open, awake and on screen. */
import { KEYS, savedStore } from '../utils/storage'

/** local date, YYYY-MM-DD */
export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const playtime = savedStore(KEYS.playtime, { day: '', seconds: 0, extraMinutes: 0 })

/** Seconds played today (a new day starts from zero, and any extra time a parent gave ends). */
export function secondsToday() {
  const p = playtime.get()
  return p.day === today() ? p.seconds : 0
}
export function extraToday() {
  const p = playtime.get()
  return p.day === today() ? p.extraMinutes : 0
}
export function addPlaySeconds(n: number) {
  const p = playtime.get()
  playtime.set(p.day === today() ? { seconds: p.seconds + n } : { day: today(), seconds: n, extraMinutes: 0 })
}
export function giveExtraMinutes(n: number) {
  const p = playtime.get()
  playtime.set(p.day === today() ? { extraMinutes: p.extraMinutes + n } : { day: today(), seconds: 0, extraMinutes: n })
}
/** True when a daily limit is set and today's time (plus any extra a parent gave) is used up. */
export function timeIsUp(limitMinutes: number) {
  return limitMinutes > 0 && secondsToday() >= (limitMinutes + extraToday()) * 60
}

export const PLAYTIME_LINES = {
  timeUp: { en: 'Time to rest! See you tomorrow!', vi: 'Đến giờ nghỉ rồi! Hẹn gặp con ngày mai nhé!' },
}
export const LIMIT_CHOICES = [0, 15, 20, 30, 45] as const
