/**
 * Home: four doors, nothing else. SPACE (the 3D Solar System) is the big one.
 * Pure 2D + CSS: the 3D engine is only started when the child opens SPACE.
 */
import { useEffect } from 'react'
import { Cosmo } from '../story/Cosmo'
import { MeAstronaut } from '../me/MeAstronaut'
import { meStore } from '../me/meStore'
import { playPop } from '../utils/soundEffects'
import { useLayout } from '../utils/useLayout'
import type { Say } from '../games/ui'
import { HOME_LINES } from '../data/homeData'

export type Door = 'space' | 'stars' | 'play' | 'me'

const ORBITS = [
  { r: 0.2, s: 0.035, c: '#a8a29e', t: 6 },
  { r: 0.28, s: 0.05, c: '#fcd34d', t: 10 },
  { r: 0.37, s: 0.055, c: '#3b82f6', t: 14 },
  { r: 0.45, s: 0.042, c: '#f97316', t: 19 },
  { r: 0.6, s: 0.11, c: '#d6a46b', t: 30 },
  { r: 0.75, s: 0.09, c: '#eab308', t: 42, ring: true },
]

/** A small living Solar System drawn with CSS: each planet turns on its own GPU layer. */
function MiniSystem({ size }: { size: number }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      {ORBITS.map((o, i) => {
        const d = o.r * size
        return (
          <div key={'o' + i}>
            <div className="absolute rounded-full border-2 border-sky-200/25" style={{ left: (size - d) / 2, top: (size - d) / 2, width: d, height: d }} />
            <div className="animate-spin-slow absolute left-1/2 top-1/2" style={{ width: 0, height: 0, animationDuration: `${o.t}s`, animationDelay: `${-i * 3.1}s` }}>
              <span
                className="absolute rounded-full"
                style={{
                  left: d / 2 - (o.s * size) / 2,
                  top: -(o.s * size) / 2,
                  width: o.s * size,
                  height: o.s * size,
                  background: `radial-gradient(circle at 35% 35%, #fff 0%, ${o.c} 30%, #0f172a 100%)`,
                  boxShadow: o.ring ? `0 0 0 ${size * 0.012}px rgba(232,211,160,0.7)` : undefined,
                }}
              />
            </div>
          </div>
        )
      })}
      <span
        className="absolute rounded-full"
        style={{
          left: size * 0.43,
          top: size * 0.43,
          width: size * 0.14,
          height: size * 0.14,
          background: 'radial-gradient(circle, #fffbeb 0%, #fde047 45%, #f97316 100%)',
          boxShadow: `0 0 ${size * 0.12}px ${size * 0.04}px rgba(253,224,71,0.55)`,
        }}
      />
    </div>
  )
}

export function HomeScreen({ stars, onOpen, onSay, corner, muted = false }: { stars: number; onOpen: (d: Door) => void; onSay: Say; corner: React.ReactNode; muted?: boolean }) {
  const L = useLayout()
  const c = L.compact
  const me = meStore.use()
  useEffect(() => {
    const t = setTimeout(() => void onSay(HOME_LINES.where.en, HOME_LINES.where.vi), 500)
    return () => clearTimeout(t)
  }, [onSay])
  const go = (d: Door) => {
    playPop()
    onOpen(d)
  }
  const land = !L.portrait
  const pad = c ? 10 : 22
  const topH = c ? 56 : 84
  const W = L.w - pad * 2
  const H = L.h - topH - pad * 2
  const bigW = land ? Math.round(W * 0.56) : W
  const bigH = land ? H : Math.round(H * 0.5)
  const sideW = land ? W - bigW - pad : W
  const sideH = land ? Math.floor((H - pad * 2) / 3) : H - bigH - pad
  const small = land ? { w: sideW, h: sideH } : { w: Math.floor((W - pad * 2) / 3), h: sideH }

  const door = (id: Exclude<Door, 'space'>, art: React.ReactNode, en: string, vi: string, cls: string) => (
    <button
      data-testid={`door-${id}`}
      onClick={() => go(id)}
      style={{ width: small.w, height: small.h }}
      className={`relative flex items-center overflow-hidden rounded-[28px] border border-white/20 bg-gradient-to-br ${cls} text-left shadow-[0_18px_50px_-14px_rgba(14,165,233,0.5)] active:scale-[0.97] ${
        land ? (c ? 'gap-2 px-3' : 'gap-5 px-6') : 'flex-col justify-center gap-1 px-1 text-center'
      }`}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
      <span className="relative flex shrink-0 items-center justify-center">{art}</span>
      <span className="relative min-w-0">
        <b className={`block font-black leading-none drop-shadow ${c ? 'text-lg' : 'text-4xl'}`}>{en}</b>
        <small className={`mt-1 block font-semibold text-white/85 ${c ? 'text-caption leading-tight' : 'text-base'}`}>{vi}</small>
      </span>
    </button>
  )
  const artSize = Math.min(small.h * 0.62, c ? 64 : 120)

  return (
    <div data-testid="home" className="absolute inset-0 z-30 overflow-hidden bg-[radial-gradient(ellipse_at_25%_20%,#1e3a8a_0%,#0b1033_45%,#03040f_100%)] font-nunito text-white" style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {/* top line: hello + stars + parents */}
      <div className="flex items-center justify-between" style={{ height: topH, padding: `max(${c ? 6 : 12}px, env(safe-area-inset-top)) ${pad}px 0` }}>
        <div className="flex items-center gap-2">
          <Cosmo size={c ? 40 : 64} still />
          <div className="leading-tight">
            <div className={`font-black ${c ? 'text-lg' : 'text-3xl'}`}>{me.name ? `Hi, ${me.name}!` : 'Space Atlas'}</div>
            <div className={`font-semibold text-sky-200 ${c ? 'text-caption' : 'text-sm'}`}>{HOME_LINES.where.en} · {HOME_LINES.where.vi}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* so a parent sees at once why the app is quiet */}
          {muted && (
            <span data-testid="muted-chip" className={`rounded-full bg-slate-800/90 font-black text-white shadow-lg ${c ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-base'}`}>
              🔇 Tắt tiếng
            </span>
          )}
          <span className={`rounded-full bg-amber-400 font-black text-slate-900 shadow-lg ${c ? 'px-3 py-1 text-sm' : 'px-4 py-1.5 text-xl'}`}>⭐ {stars}</span>
          {corner}
        </div>
      </div>
      <div className={`flex ${land ? 'flex-row' : 'flex-col'}`} style={{ gap: pad, padding: pad }}>
        {/* SPACE: the big door */}
        <button
          data-testid="door-space"
          onClick={() => go('space')}
          style={{ width: bigW, height: bigH }}
          className="relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-[32px] border border-white/25 bg-[radial-gradient(circle_at_50%_45%,#1d4ed8_0%,#0f1f5c_45%,#050818_100%)] shadow-[0_24px_70px_-16px_rgba(56,189,248,0.6)] active:scale-[0.98]"
        >
          <span className="pointer-events-none absolute inset-0 opacity-70" style={{ backgroundImage: 'radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 70% 20%, #fff, transparent), radial-gradient(1.5px 1.5px at 85% 70%, #fff, transparent), radial-gradient(1px 1px at 35% 80%, #fff, transparent), radial-gradient(1px 1px at 55% 55%, #fff, transparent)' }} />
          <MiniSystem size={Math.min(bigW * 0.8, bigH * (c ? 0.62 : 0.7))} />
          <span className={`absolute rounded-full bg-white/90 font-black text-slate-900 ${c ? 'left-3 top-3 px-2 text-caption' : 'left-6 top-6 px-3 py-1 text-sm'}`}>3D</span>
          <b className={`relative font-black tracking-wide drop-shadow-[0_0_20px_rgba(56,189,248,0.9)] ${c ? 'text-2xl' : 'text-6xl'}`}>🚀 SPACE</b>
          <small className={`relative font-semibold text-sky-100 ${c ? 'text-xs' : 'text-xl'}`}>Bay quanh Hệ Mặt Trời · Fly to the planets</small>
        </button>
        <div className={`flex ${land ? 'flex-col' : 'flex-row'}`} style={{ gap: pad }}>
          {door('stars', <span className={`animate-float inline-block`} style={{ fontSize: artSize }}>✨</span>, 'STARS', 'Chòm sao, bầu trời thật', 'from-indigo-500 via-violet-700 to-slate-900')}
          {door('play', <Cosmo size={artSize} />, 'PLAY', 'Phiêu lưu và trò chơi', 'from-cyan-400 via-sky-600 to-blue-900')}
          {door('me', <MeAstronaut size={artSize * 1.05} float={false} />, 'ME', 'Con là phi hành gia', 'from-amber-400 via-rose-500 to-fuchsia-800')}
        </div>
      </div>
    </div>
  )
}
