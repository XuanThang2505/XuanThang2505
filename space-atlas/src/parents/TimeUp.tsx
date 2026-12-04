/** Today's play time is used up: Cosmo says goodbye. Only a parent (behind the question) can add time. */
import { useEffect, useState } from 'react'
import { Cosmo } from '../story/Cosmo'
import { ParentGate } from './ParentCorner'
import { giveExtraMinutes, PLAYTIME_LINES } from './playtime'

export function TimeUp({ onSay, onMore }: { onSay: (en: string, vi?: string) => void; onMore: () => void }) {
  const [gate, setGate] = useState(false)
  const [choose, setChoose] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => onSay(PLAYTIME_LINES.timeUp.en, PLAYTIME_LINES.timeUp.vi), 500)
    return () => clearTimeout(t)
  }, [onSay])
  const add = (m: number) => {
    giveExtraMinutes(m)
    onMore()
  }
  return (
    <div data-testid="time-up" className="absolute inset-0 z-[75] flex flex-col items-center justify-center gap-3 bg-space-black p-6 text-center font-nunito text-white">
      <div className="opacity-90">
        <Cosmo size={150} />
      </div>
      <div className="text-4xl font-black">Time to rest! 🌙</div>
      <div className="text-xl font-bold text-sky-200">Đến giờ nghỉ rồi! Hẹn gặp con ngày mai nhé!</div>
      {!choose ? (
        <button data-testid="time-up-parent" onClick={() => setGate(true)} className="mt-8 rounded-full bg-white/10 px-5 py-2 text-base font-bold text-slate-300" style={{ minHeight: 44 }}>
          👨‍👩‍👧 Bố mẹ: cho thêm giờ
        </button>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3">
          {[10, 30].map((m) => (
            <button key={m} data-testid={`time-up-add-${m}`} onClick={() => add(m)} className="rounded-2xl bg-amber-400 px-6 py-3 text-xl font-black text-slate-900" style={{ minHeight: 56 }}>
              +{m} phút
            </button>
          ))}
        </div>
      )}
      {gate && (
        <ParentGate
          onPass={() => {
            setGate(false)
            setChoose(true)
          }}
          onClose={() => setGate(false)}
        />
      )}
    </div>
  )
}
