/**
 * What the child uses, counted on this iPad only (never sent anywhere), so a parent can see which
 * parts are loved and which are never opened – and the app can be made smaller.
 *
 * A "place" is the screen the child is on, e.g. "space", "explore:why", "play:rocket",
 * "stars:view". App sets the first part, a hub (PLAY / ME / STARS) adds the second part.
 * The play-time ticker adds seconds to the current place.
 */
import { KEYS, savedStore } from '../utils/storage'
import { today } from './playtime'

export interface UsageItem {
  opens: number
  seconds: number
  last: string
}
export const usage = savedStore(KEYS.usage, { since: '', items: {} as Record<string, UsageItem> })

let base = 'home'
let sub = ''
let current = ''
let pending = false

function commit() {
  pending = false
  const place = sub ? `${base}:${sub}` : base
  if (place === current) return
  current = place
  const u = usage.get()
  const it = u.items[place] ?? { opens: 0, seconds: 0, last: '' }
  usage.set({ since: u.since || today(), items: { ...u.items, [place]: { ...it, opens: it.opens + 1, last: today() } } })
}
function schedule() {
  if (pending) return
  pending = true
  // parent and child effects run in the same tick: count the place once both have spoken
  queueMicrotask(commit)
}

/** App: the door / 3D mode / explore screen the child is on. */
export function setBasePlace(p: string) {
  base = p
  schedule()
}
/** A hub (PLAY, ME, STARS): the game or screen inside it; '' for its menu. */
export function setSubPlace(p: string) {
  sub = p === 'menu' || p === 'hub' ? '' : p
  schedule()
}
/** Called by the play-time ticker (every 15 s while awake and on screen). */
export function addUsageSeconds(n: number) {
  if (!current) return
  const u = usage.get()
  const it = u.items[current] ?? { opens: 0, seconds: 0, last: today() }
  usage.set({ items: { ...u.items, [current]: { ...it, seconds: it.seconds + n, last: today() } } })
}
export function resetUsage() {
  usage.set({ since: today(), items: {} })
  current = ''
  schedule()
}

/** Names a parent understands, and the full list (so "never opened" can be shown too). */
export const PLACE_NAMES: Record<string, string> = {
  home: 'Trang nhà',
  space: 'Hệ Mặt Trời 3D (bay, xem hành tinh)',
  'space:find': '3D · Tìm hành tinh',
  'space:build': '3D · Xếp Hệ Mặt Trời',
  'space:speed': '3D · Ai nhanh hơn',
  'space:daynight': '3D · Ngày và đêm',
  'space:bedtime': '3D · Giờ đi ngủ',
  'space:missions:launch': 'Nhiệm vụ · Phóng tên lửa',
  'space:missions:pilot': 'Nhiệm vụ · Lái tàu tới hành tinh',
  'space:missions:galaxy': 'Nhiệm vụ · Bay trong Ngân Hà',
  'space:missions:inside': 'Nhiệm vụ · Bên trong Trái Đất',
  'explore:land': 'Đáp xuống hành tinh',
  'explore:why': 'WHY? (Cosmo trả lời)',
  'explore:vs': 'VS (so hai hành tinh)',
  'explore:age': 'Tuổi của con trên hành tinh',
  'explore:builder': 'Hành tinh của con',
  'explore:passport': 'Hộ chiếu vũ trụ',
  'stars:pictures': 'Nối sao',
  'stars:view': 'Bầu trời thật (Sky view)',
  'stars:family': 'Gia đình Mặt Trời',
  'stars:wish': 'Sao băng',
  'stars:story': 'Truyện sao',
  'play:story': "Cosmo's mission",
  'play:rocket': 'Rocket lab',
  'play:dolphin': 'Cá heo',
  'play:sea': 'Lặn biển sâu',
  'play:home': 'Kéo hành tinh về nhà',
  'play:quiz': 'Which planet?',
  'play:order': 'Line up!',
  'play:jigsaw': 'Ghép ảnh',
  'play:memory': 'Lật thẻ',
  'play:station': 'Trạm vũ trụ',
  'me:me': 'Me in space (ảnh của bé)',
  'me:hero': 'Captain Star',
  'me:stickers': 'Hình dán',
  'me:station': 'Trạm vũ trụ',
  'me:workshop': 'Robot shop',
}
/** Menus are not features: they are left out of the report. */
export function isMenu(place: string) {
  return place === 'home' || place === 'space:missions' || place.endsWith(':ocean') || place.endsWith(':planets') || place === 'play' || place === 'me' || place === 'stars'
}
