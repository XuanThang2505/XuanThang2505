/**
 * First screen: Cosmo the robot says hi above the curve of the Earth.
 * The big button is the user gesture iOS Safari needs to unlock audio + speech.
 */
import { Cosmo } from '../story/Cosmo'
import { MeAstronaut } from '../me/MeAstronaut'
import { meStore } from '../me/meStore'
import { useLayout } from '../utils/useLayout'

export function WelcomeScreen({ onStart, leaving }: { onStart: () => void; leaving: boolean }) {
  const L = useLayout()
  const c = L.compact
  const me = meStore.use()
  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,rgba(20,60,140,0.6),rgba(5,8,24,0.9))] font-nunito transition-opacity duration-700 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* the curve of the Earth at the bottom, with its thin blue glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[84%] aspect-square w-[180%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_50%_30%,#2563eb_0%,#1e3a8a_35%,#0b1033_70%)] shadow-[0_0_80px_20px_rgba(56,189,248,0.45)]"
      />

      <div className={`flex items-end ${c ? 'gap-3' : 'gap-10'}`}>
        <Cosmo size={c ? 80 : 150} />
        <div className="flex flex-col items-center">
          <h1 className={`text-center font-black tracking-wide text-white drop-shadow-[0_0_24px_rgba(56,189,248,0.9)] ${c ? 'text-4xl' : 'text-6xl md:text-7xl'}`}>Space Atlas</h1>
          <p className={`mt-1 text-center font-bold text-sky-200 ${c ? 'text-sm' : 'text-xl'}`}>
            {me.photo ? `Hi, ${me.name || 'astronaut'}! · Chào phi hành gia nhỏ!` : 'with Cosmo · Cùng khám phá vũ trụ'}
          </p>
          {me.photo && (
            <div className="mt-2" data-testid="welcome-me">
              <MeAstronaut size={c ? 110 : 170} />
            </div>
          )}
        </div>
      </div>
      <button
        onClick={onStart}
        className={`animate-breathe flex items-center gap-4 rounded-full border-4 border-white/40 bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600 font-black text-white shadow-[0_0_50px_rgba(56,189,248,0.7)] active:scale-95 ${
          c ? 'mt-5 px-8 py-3 text-2xl' : 'mt-10 px-12 py-6 text-3xl md:text-4xl'
        }`}
      >
        <span className={c ? 'text-4xl' : 'text-5xl'}>🚀</span>
        <span className="flex flex-col items-start leading-none">
          <span>TAP TO FLY</span>
          <span className={`mt-1 font-extrabold text-white/90 ${c ? 'text-base' : 'text-xl'}`}>BẮT ĐẦU</span>
        </span>
      </button>
      <p className="absolute bottom-[17%] text-sm font-semibold text-white/50">🔊 Bật âm lượng iPad và tắt chế độ im lặng</p>
    </div>
  )
}
