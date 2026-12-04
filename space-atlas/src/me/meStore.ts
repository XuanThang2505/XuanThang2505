/**
 * "Me" – the child's own astronaut. The photo is cropped to a small square and kept ONLY on this
 * device (localStorage); nothing is uploaded anywhere.
 */
import { KEYS, savedStore } from '../utils/storage'

export type SuitId = 'eva' | 'launch' | 'hero'
export interface Me {
  photo: string | null // small JPEG data URL (~384 px)
  suit: SuitId
  patch: string
  flag: boolean
  visor: 'clear' | 'gold'
  name: string
}
const DEFAULT: Me = { photo: null, suit: 'eva', patch: '🚀', flag: true, visor: 'clear', name: '' }
export const meStore = savedStore(KEYS.me, DEFAULT)
