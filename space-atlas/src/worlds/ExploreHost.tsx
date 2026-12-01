/** Loads the explore screens on demand (one small chunk, only when the child opens one). */
import type { Say } from '../games/ui'
import type { WorldId } from '../data/worldsData'
import { SurfaceWorld } from './SurfaceWorld'
import { AgePanel, Passport, PlanetBuilder } from './ExplorePanels'
import { PlanetVS, WhyPanel } from './SolarExtras'
import type { PlanetId } from '../data/planetsData'

export type ExploreKind = 'age' | 'passport' | 'builder'
export type Explore = { kind: 'land'; id: WorldId } | { kind: ExploreKind } | { kind: 'why'; id: PlanetId } | { kind: 'vs'; id?: PlanetId }

export default function ExploreHost({ explore, stars, onClose, onStar, onSay }: { explore: Explore; stars: number; onClose: () => void; onStar: () => void; onSay: Say }) {
  const p = { stars, onBack: onClose, onStar, onSay }
  if (explore.kind === 'land') return <SurfaceWorld id={explore.id} onBack={onClose} onStar={onStar} onSay={onSay} />
  if (explore.kind === 'why') return <WhyPanel id={explore.id} {...p} />
  if (explore.kind === 'vs') return <PlanetVS first={explore.id} {...p} />
  if (explore.kind === 'age') return <AgePanel {...p} />
  if (explore.kind === 'passport') return <Passport {...p} />
  return <PlanetBuilder {...p} />
}
