/**
 * One card style for every menu (home doors, PLAY, ME, STAR SKY): big, calm, 4–6 per screen.
 * Glass highlight + soft gradient + a large picture, title in English, line in Vietnamese.
 */
import type React from 'react'
import { playPop } from '../utils/soundEffects'
import { useLayout } from '../utils/useLayout'

export interface CardItem {
  id: string
  art: React.ReactNode
  en: string
  vi: string
  /** tailwind gradient stops, e.g. "from-sky-400 to-indigo-800" */
  cls: string
  tag?: string
}

export function CardGrid({ items, onPick, testPrefix = 'game-' }: { items: CardItem[]; onPick: (id: string) => void; testPrefix?: string }) {
  const L = useLayout()
  const c = L.compact
  const n = items.length
  // landscape iPad: 2 or 3 → one row, 4 → 2×2 (bigger cards), 5–6 → 3 per row; phones: 2 per row
  const perRow = L.portrait || c ? 2 : n === 4 ? 2 : n <= 3 ? n : 3
  const gap = c ? 10 : 22
  const maxW = Math.min(L.w - 24, c ? 720 : n === 4 && !L.portrait ? 900 : 1100)
  const w = Math.floor((maxW - gap * (perRow - 1)) / perRow)
  const rows = Math.ceil(n / perRow)
  const h = Math.max(c ? 116 : 170, Math.min(Math.floor((L.h - (c ? 90 : 150) - gap * (rows - 1)) / rows), Math.round(w * 0.95), c ? 190 : 300))
  return (
    <div className="flex flex-wrap justify-center" style={{ gap, maxWidth: maxW }}>
      {items.map((it) => (
        <button
          key={it.id}
          data-testid={testPrefix + it.id}
          onClick={() => {
            playPop()
            onPick(it.id)
          }}
          style={{ width: w, height: h }}
          className={`group relative flex flex-col items-center justify-end overflow-hidden rounded-[28px] border border-white/20 bg-gradient-to-br ${it.cls} text-center shadow-[0_18px_50px_-12px_rgba(14,165,233,0.45)] transition-transform active:scale-[0.96] ${c ? 'p-2' : 'p-4'}`}
        >
          {/* glass highlight */}
          <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
          {it.tag && <span className={`absolute rounded-full bg-white/90 font-black text-slate-900 ${c ? 'left-2 top-2 px-2 text-caption' : 'left-4 top-4 px-2.5 py-0.5 text-xs'}`}>{it.tag}</span>}
          <span className="relative flex flex-1 items-center justify-center">{it.art}</span>
          <b className={`relative block font-black leading-tight drop-shadow ${c ? 'text-base' : 'text-2xl'}`}>{it.en}</b>
          <small className={`relative block font-semibold text-white/85 ${c ? 'text-caption leading-tight' : 'text-sm'}`}>{it.vi}</small>
        </button>
      ))}
    </div>
  )
}

/** Emoji picture sized for a card */
export function Pic({ e, float = false }: { e: string; float?: boolean }) {
  const c = useLayout().compact
  return <span className={`${float ? 'animate-float' : ''} inline-block ${c ? 'text-5xl' : 'text-7xl'}`}>{e}</span>
}
