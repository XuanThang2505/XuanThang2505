/** How the child dressed Cosmo (robot workshop). Shared by every Cosmo on screen, saved on the device. */
import { KEYS, savedStore } from '../utils/storage'
import type { EyesId, HatId } from '../data/moreData'

export interface CosmoStyle {
  color: number
  eyes: EyesId
  hat: HatId
}
const DEFAULT: CosmoStyle = { color: 0, eyes: 'round', hat: 'none' }
const store = savedStore(KEYS.cosmo, DEFAULT)
export const setCosmoStyle = (s: Partial<CosmoStyle>) => store.set(s)
export const useCosmoStyle = () => store.use()
