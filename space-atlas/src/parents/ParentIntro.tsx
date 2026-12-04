/**
 * Shown once, the first time the app opens: three short pages for the parent, then the child's
 * welcome screen. Everything here can be changed later behind the 🔒.
 */
import { useState } from 'react'
import type { Settings } from '../App'
import { Cosmo } from '../story/Cosmo'
import { LIMIT_CHOICES } from './playtime'

export function ParentIntro({ settings, onDone }: { settings: Settings; onDone: (s: Settings) => void }) {
  const [page, setPage] = useState(0)
  const [vi, setVi] = useState(settings.vietnameseVoice)
  const [limit, setLimit] = useState(settings.dailyMinutes)
  const finish = () => onDone({ ...settings, vietnameseVoice: vi, dailyMinutes: limit, onboarded: true })
  const pages = [
    <>
      <Cosmo size={120} />
      <h1 className="mt-2 text-3xl font-black">Chào bố mẹ!</h1>
      <p className="mt-3 text-lg text-slate-200">
        Space Atlas giúp bé <b>3–6 tuổi</b> làm quen <b>tiếng Anh về vũ trụ</b>: bay tới 8 hành tinh, nghe tên và các từ đơn giản, chơi những trò không bao giờ thua.
      </p>
      <p className="mt-2 text-base text-slate-300">Bé không cần biết đọc: mọi chỉ dẫn đều có giọng nói. Bố mẹ ngồi cạnh bé vài lần đầu là tốt nhất.</p>
    </>,
    <>
      <div className="text-6xl">🛡️</div>
      <h1 className="mt-2 text-3xl font-black">An toàn cho bé</h1>
      <ul className="mt-3 space-y-2 text-left text-lg text-slate-200">
        <li>✓ Không quảng cáo, không mua trong ứng dụng.</li>
        <li>✓ Không thu thập, không gửi đi bất kỳ dữ liệu nào. Tiến độ, ảnh và giọng thu âm chỉ nằm trên máy này.</li>
        <li>✓ Chạy được khi không có mạng.</li>
        <li>✓ Cài đặt dành cho bố mẹ: giữ nút 🔒 trong 2 giây rồi trả lời một phép tính.</li>
      </ul>
    </>,
    <>
      <div className="text-6xl">⚙️</div>
      <h1 className="mt-2 text-3xl font-black">Hai lựa chọn nhanh</h1>
      <div className="mt-4 w-full rounded-2xl bg-white/5 p-4 text-left">
        <div className="text-lg font-bold">Thời gian chơi mỗi ngày</div>
        <div className="text-sm text-slate-400">Hết giờ, Cosmo chào tạm biệt; bố mẹ có thể cho thêm giờ.</div>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {LIMIT_CHOICES.map((m) => (
            <button
              key={m}
              data-testid={`intro-limit-${m}`}
              onClick={() => setLimit(m)}
              className={`rounded-xl py-2 text-lg font-extrabold ${limit === m ? 'bg-amber-400 text-slate-900' : 'bg-white/10 text-white'}`}
              style={{ minHeight: 48 }}
            >
              {m === 0 ? 'Không' : `${m}′`}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => setVi(!vi)} className="mt-3 flex w-full items-center justify-between gap-3 rounded-2xl bg-white/5 p-4 text-left">
        <span>
          <span className="block text-lg font-bold">Đọc thêm nghĩa tiếng Việt</span>
          <span className="block text-sm text-slate-400">Sau mỗi từ tiếng Anh, máy đọc thêm nghĩa tiếng Việt</span>
        </span>
        <span className={`relative h-8 w-14 shrink-0 rounded-full ${vi ? 'bg-emerald-400' : 'bg-slate-600'}`}>
          <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${vi ? 'left-7' : 'left-1'}`} />
        </span>
      </button>
    </>,
  ]
  const last = page === pages.length - 1
  return (
    <div data-testid="parent-intro" className="absolute inset-0 z-[80] flex items-center justify-center bg-space-night p-4 font-nunito text-white">
      <div className="flex max-h-full w-[min(94vw,560px)] flex-col items-center overflow-y-auto text-center">
        {pages[page]}
        <div className="mt-6 flex gap-2" aria-hidden>
          {pages.map((_, i) => (
            <span key={i} className={`h-2.5 w-2.5 rounded-full ${i === page ? 'bg-amber-400' : 'bg-white/25'}`} />
          ))}
        </div>
        <button
          data-testid="parent-intro-next"
          onClick={() => (last ? finish() : setPage(page + 1))}
          className="mt-4 w-full rounded-2xl bg-sky-500 py-3 text-xl font-black text-white active:scale-95"
          style={{ minHeight: 56 }}
        >
          {last ? 'Xong, cho bé chơi 🚀' : 'Tiếp →'}
        </button>
        {!last && (
          <button data-testid="parent-intro-skip" onClick={finish} className="mt-2 text-base font-bold text-slate-400" style={{ minHeight: 44 }}>
            Bỏ qua
          </button>
        )}
      </div>
    </div>
  )
}
