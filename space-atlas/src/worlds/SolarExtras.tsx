/**
 * Two Solar System extras, opened from the explore bar in SPACE:
 *  - WHY?  The child taps a big question bubble, Cosmo answers (pre-recorded voice).
 *  - VS    Two planets side by side: size (true scale), hot/cold, distance from the Sun, moons.
 * 2D only, light.
 */
import { useEffect, useState } from 'react'
import { VS_DATA, VS_LINES, WHY, WHY_LINES } from '../data/homeData'
import { PLANET_MAP, PLANET_ORDER, type PlanetId } from '../data/planetsData'
import { PlanetBall2D } from '../games/PlanetBall2D'
import { Screen, TopBar, type Say } from '../games/ui'
import { Cosmo } from '../story/Cosmo'
import { playPop, playSparkle } from '../utils/soundEffects'
import { speak, stopSpeaking } from '../utils/speech'
import { useLayout } from '../utils/useLayout'

type Pid = Exclude<PlanetId, 'sun'>

// ================================================================ WHY?
export function WhyPanel({ id, stars, onBack, onSay }: { id: PlanetId; stars: number; onBack: () => void; onSay: Say }) {
  const L = useLayout()
  const c = L.compact
  const list = [...(WHY[id] ?? []), ...(id === 'earth' ? WHY.moon ?? [] : [])]
  const [open, setOpen] = useState<number | null>(null)
  const [talking, setTalking] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => void onSay(WHY_LINES.ask.en, WHY_LINES.ask.vi), 400)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
  }, [onSay])
  const ask = async (i: number) => {
    playPop()
    setOpen(i)
    setTalking(true)
    await speak(list[i].q.en)
    await onSay(list[i].a.en, list[i].a.vi)
    setTalking(false)
  }
  const name = PLANET_MAP[id].englishName
  return (
    <Screen>
      <TopBar onBack={onBack} stars={stars} middle={<div className={`font-black ${c ? 'text-lg' : 'text-4xl'}`}>WHY? · {name}</div>} />
      <div className={`flex flex-1 items-center justify-center overflow-y-auto px-3 pb-3 ${L.portrait ? 'flex-col' : 'flex-row'} ${c ? 'gap-3' : 'gap-10'}`}>
        <div className="relative flex shrink-0 flex-col items-center">
          <PlanetBall2D id={id} size={c ? 90 : 200} />
          <div className={`absolute ${c ? '-bottom-4 -right-8' : '-bottom-6 -right-16'}`}>
            <Cosmo size={c ? 64 : 130} cheer={talking} />
          </div>
        </div>
        <div className={`flex w-full max-w-2xl flex-col ${c ? 'gap-2' : 'gap-4'}`}>
          {list.map((x, i) => (
            <button
              key={i}
              data-testid={`why-${i}`}
              onClick={() => void ask(i)}
              className={`rounded-[26px] border text-left shadow-xl transition-colors active:scale-[0.98] ${open === i ? 'border-amber-300/80 bg-gradient-to-br from-sky-500/90 to-indigo-700/90' : 'border-white/15 bg-slate-900/80'} ${c ? 'px-3 py-2' : 'px-6 py-4'}`}
            >
              <b className={`block font-black ${c ? 'text-base' : 'text-2xl'}`}>❓ {x.q.en}</b>
              <small className={`block font-semibold text-sky-200 ${c ? 'text-caption' : 'text-base'}`}>{x.q.vi}</small>
              {open === i && (
                <div data-testid="why-answer" className={`animate-word-pop mt-2 rounded-2xl bg-white/10 ${c ? 'p-2' : 'p-3'}`}>
                  <b className={`block font-extrabold text-amber-200 ${c ? 'text-sm' : 'text-xl'}`}>🤖 {x.a.en}</b>
                  <small className={`block font-semibold text-white/85 ${c ? 'text-caption' : 'text-base'}`}>{x.a.vi}</small>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </Screen>
  )
}

// ================================================================ VS
const IDS = PLANET_ORDER as Pid[]
const moonsLabel = (n: number) => (n > 50 ? `${Math.floor(n / 10) * 10}+` : String(n))

export function PlanetVS({ first, stars, onBack, onSay }: { first?: PlanetId; stars: number; onBack: () => void; onSay: Say }) {
  const L = useLayout()
  const c = L.compact
  const [a, setA] = useState<Pid>(first && first !== 'sun' ? (first as Pid) : 'earth')
  const [b, setB] = useState<Pid>(a === 'jupiter' ? 'earth' : 'jupiter')
  const [slot, setSlot] = useState<0 | 1>(1)
  const [grow, setGrow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => void onSay(VS_LINES.pick.en, VS_LINES.pick.vi), 400)
    return () => {
      clearTimeout(t)
      stopSpeaking()
    }
  }, [onSay])
  // bars grow again each time the pair changes
  useEffect(() => {
    setGrow(false)
    const t = setTimeout(() => setGrow(true), 60)
    return () => clearTimeout(t)
  }, [a, b])
  const pick = (id: Pid) => {
    playPop()
    if (slot === 0) {
      setA(id)
      setSlot(1)
    } else {
      setB(id)
      setSlot(0)
    }
    void speak(PLANET_MAP[id].englishName + '!')
  }
  const A = VS_DATA[a]
  const B = VS_DATA[b]
  const winner = (x: number, y: number) => (x === y ? null : x > y ? a : b)
  const rows: { key: keyof typeof VS_DATA['earth']; icon: string; line: (typeof VS_LINES)['bigger']; label: (v: number) => string; vi: string }[] = [
    { key: 'size', icon: '📏', line: VS_LINES.bigger, label: (v) => (v === 1 ? '1 Earth' : `${v} Earths`), vi: 'Kích thước (Trái Đất = 1)' },
    { key: 'temp', icon: '🌡️', line: VS_LINES.hotter, label: (v) => `${v} °C`, vi: 'Nóng hay lạnh' },
    { key: 'far', icon: '☀️', line: VS_LINES.farther, label: (v) => `${v}×`, vi: 'Xa Mặt Trời (Trái Đất = 1)' },
    { key: 'moons', icon: '🌙', line: VS_LINES.moons, label: moonsLabel, vi: 'Số mặt trăng' },
  ]
  const tell = async (r: (typeof rows)[number]) => {
    playSparkle()
    const w = winner(A[r.key], B[r.key])
    if (!w) return onSay(VS_LINES.same.en, VS_LINES.same.vi)
    await speak(PLANET_MAP[w].englishName + '!')
    await onSay(r.line.en, r.line.vi)
  }
  // true-scale balls: the bigger planet fills its box, the other is drawn to scale
  const box = c ? 96 : L.portrait ? 200 : 170
  const big = Math.max(A.size, B.size)
  const ball = (id: Pid, s: number, k: 0 | 1) => (
    <button data-testid={`vs-slot-${k}`} onClick={() => (playPop(), setSlot(k))} className={`flex flex-col items-center rounded-[28px] border-2 ${slot === k ? 'border-amber-300' : 'border-white/15'} bg-slate-900/70 ${c ? 'p-2' : 'p-4'}`}>
      <span className="flex items-center justify-center" style={{ width: box, height: box }}>
        <span className="transition-transform duration-700" style={{ transform: `scale(${grow ? 1 : 0.2})` }}>
          <PlanetBall2D id={id} size={Math.max(6, (box * s) / big)} />
        </span>
      </span>
      <b className={`font-black ${c ? 'text-sm' : 'text-2xl'}`}>{PLANET_MAP[id].englishName}</b>
      <small className={`font-semibold text-sky-200 ${c ? 'text-caption' : 'text-sm'}`}>{PLANET_MAP[id].vietnameseName}</small>
    </button>
  )
  return (
    <Screen>
      <TopBar onBack={onBack} stars={stars} middle={<div className={`font-black ${c ? 'text-lg' : 'text-4xl'}`}>Planet VS ⚔️</div>} />
      <div className={`flex flex-1 items-center overflow-y-auto px-3 pb-3 ${L.portrait || c ? 'flex-col' : 'flex-row flex-wrap justify-center content-center'} ${c ? 'gap-2' : 'gap-4'}`}>
        <div className={`flex items-center ${c ? 'gap-2' : 'gap-4'} ${L.portrait || c ? '' : 'flex-col'}`}>
          {ball(a, A.size, 0)}
          <span className={`font-black text-amber-300 ${c ? 'text-xl' : 'text-4xl'}`}>VS</span>
          {ball(b, B.size, 1)}
        </div>
        <div className={`flex flex-col items-center ${c ? 'gap-2' : 'gap-4'} ${L.portrait || c ? 'w-full' : 'w-[min(640px,62vw)]'}`}>
        <div className={`grid w-full max-w-3xl ${c ? 'gap-1.5' : 'gap-3'}`}>
          {rows.map((r) => {
            const va = A[r.key]
            const vb = B[r.key]
            // bar length: share of the larger value (temperature measured from -230 °C)
            const n = (v: number) => (r.key === 'temp' ? (v + 230) / 700 : v / Math.max(Math.abs(va), Math.abs(vb), 0.001))
            const w = winner(va, vb)
            return (
              <button key={r.key} data-testid={`vs-row-${r.key}`} onClick={() => void tell(r)} className={`rounded-3xl bg-slate-900/80 text-left shadow-lg active:scale-[0.99] ${c ? 'px-3 py-1.5' : 'px-5 py-3'}`}>
                <div className={`flex items-center justify-between font-black ${c ? 'text-xs' : 'text-lg'}`}>
                  <span>
                    {r.icon} {r.line.en.replace('!', '')} <small className="font-semibold text-sky-300">· {r.vi}</small>
                  </span>
                  {w && <span className="rounded-full bg-amber-400 px-2 text-slate-900">🏆 {PLANET_MAP[w].englishName}</span>}
                </div>
                {[
                  { id: a, v: va },
                  { id: b, v: vb },
                ].map((x, i) => (
                  <div key={i} className="mt-1 flex items-center gap-2">
                    <span className={`w-16 shrink-0 font-bold text-white/80 ${c ? 'text-caption' : 'text-sm'}`}>{PLANET_MAP[x.id].englishName}</span>
                    <span className={`relative flex-1 overflow-hidden rounded-full bg-white/10 ${c ? 'h-3' : 'h-5'}`}>
                      <span
                        className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ${r.key === 'temp' ? (x.v > 50 ? 'bg-gradient-to-r from-amber-400 to-rose-500' : 'bg-gradient-to-r from-sky-300 to-cyan-500') : i === 0 ? 'bg-gradient-to-r from-sky-400 to-blue-600' : 'bg-gradient-to-r from-fuchsia-400 to-violet-600'}`}
                        style={{ width: `${grow ? Math.max(3, Math.min(100, n(x.v) * 100)) : 0}%` }}
                      />
                    </span>
                    <span className={`w-20 shrink-0 text-right font-black ${c ? 'text-caption' : 'text-base'}`}>{r.label(x.v)}</span>
                  </div>
                ))}
              </button>
            )
          })}
        </div>
        <div className={`no-scrollbar flex max-w-full overflow-x-auto ${c ? 'gap-1' : 'gap-2'}`}>
          {IDS.map((id) => (
            <button key={id} data-testid={`vs-pick-${id}`} onClick={() => pick(id)} className={`flex shrink-0 flex-col items-center rounded-2xl ${id === a || id === b ? 'bg-white/15' : ''} ${c ? 'p-1' : 'p-2'}`}>
              <PlanetBall2D id={id} size={c ? 30 : 46} />
              <span className={`font-bold ${c ? 'text-caption' : 'text-xs'}`}>{PLANET_MAP[id].englishName}</span>
            </button>
          ))}
        </div>
        <div className={`font-semibold text-sky-200 ${c ? 'text-caption' : 'text-sm'}`}>Chạm một ô để đổi hành tinh · chạm một dòng để nghe ai thắng</div>
        </div>
      </div>
    </Screen>
  )
}
