/** The child's own hero suit (Hero suit screen). Shared by every Captain Star on screen, saved. */
import { KEYS, savedStore } from '../utils/storage'
import { ROCKET_COLORS } from '../data/storyData'
import type { EmblemId } from '../data/heroData'

export const HERO_COLORS = [...ROCKET_COLORS, { en: 'YELLOW', vi: 'Màu vàng', main: '#facc15', dark: '#a16207' }]

export interface HeroStyle {
  suit: number
  cape: number
  mask: number
  shield: number
  emblem: EmblemId
}
const DEFAULT: HeroStyle = { suit: 0, cape: 3, mask: 0, shield: 6, emblem: 'star' }
const store = savedStore(KEYS.heroStyle, DEFAULT)
export const setHeroStyle = (s: Partial<HeroStyle>) => store.set(s)
export const useHeroStyle = () => store.use()
