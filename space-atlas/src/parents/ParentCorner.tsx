/**
 * Everything for grown-ups, behind the 🔒 (hold 2 s) and a question a young child cannot read:
 * settings, what the child has learned, the error log, privacy and credits.
 */
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { skyStore } from '../data/skyData'
import { clearErrors, readErrors } from '../utils/errorLog'
import { speak } from '../utils/speech'
import { ensureAudio, playPop, playSparkle, setOutputVolume } from '../utils/soundEffects'
import { BackupBox } from './BackupBox'
import { isMenu, PLACE_NAMES, resetUsage, usage } from './usage'
import { today } from './playtime'
import { loadStory } from '../data/storyData'
import { PLANET_MAP } from '../data/planetsData'
import { journey, journeySummary } from '../data/journey'
import { passport } from '../worlds/stores'
import { LIMIT_CHOICES, secondsToday } from './playtime'
import { useLayout, type Layout } from '../utils/useLayout'
import type { Settings } from '../App'
const ViRecorder = lazy(() => import('../components/ViRecorder').then((m) => ({ default: m.ViRecorder })))

const TAP = 44 // minimum touch target in px

// ---------------------------------------------------------------- parent lock
export function ParentLock({ onOpen, L }: { onOpen: () => void; L: Layout }) {
  const [progress, setProgress] = useState(0)
  const raf = useRef<number | null>(null)
  const start = useRef(0)
  const c = L.compact

  const cancel = () => {
    if (raf.current) cancelAnimationFrame(raf.current)
    raf.current = null
    setProgress(0)
  }
  const begin = () => {
    start.current = performance.now()
    const tick = () => {
      const p = Math.min(1, (performance.now() - start.current) / 2000)
      setProgress(p)
      if (p >= 1) {
        cancel()
        onOpen()
        return
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }
  useEffect(() => cancel, [])

  return (
    <button
      data-testid="lock"
      onPointerDown={begin}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Parent settings (hold 2 seconds)"
      style={c ? { width: TAP, height: TAP } : undefined}
      className={`pointer-events-auto relative flex items-center justify-center rounded-full ${c ? '' : 'h-14 min-h-[44px] w-14 min-w-[44px]'}`}
    >
      <span className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(#fbbf24 ${progress * 360}deg, rgba(15,23,42,0.7) 0deg)` }} />
      <span className={`relative flex items-center justify-center rounded-full bg-slate-900/90 ${c ? 'h-[36px] w-[36px] text-base' : 'h-11 w-11 text-xl'}`}>🔒</span>
    </button>
  )
}

export function Toggle({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!value)} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-3 text-left">
      <span>
        <span className="block text-lg font-bold text-white">{label}</span>
        {sub && <span className="block text-sm text-slate-400">{sub}</span>}
      </span>
      <span className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${value ? 'bg-emerald-400' : 'bg-slate-600'}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${value ? 'left-7' : 'left-1'}`} />
      </span>
    </button>
  )
}

// ---------------------------------------------------------------- parental gate
const VI_NUM = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
/**
 * Grown-ups only: a multiplication written in words (a 4–5 year old cannot read it).
 * Store rule for kids' apps: settings, links and purchases sit behind a parental gate.
 */
export function ParentGate({ onPass, onClose }: { onPass: () => void; onClose: () => void }) {
  const [q] = useState(() => {
    const a = 3 + Math.floor(Math.random() * 7)
    const b = 2 + Math.floor(Math.random() * 4)
    const ans = a * b
    const opts = new Set([ans])
    while (opts.size < 4) opts.add(Math.max(4, ans + (Math.floor(Math.random() * 9) - 4)))
    return { a, b, ans, opts: [...opts].sort((x, y) => x - y) }
  })
  const [wrong, setWrong] = useState(false)
  return (
    <div data-testid="parent-gate" data-answer={q.ans} className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <div className="w-[min(94vw,420px)] rounded-3xl border border-white/10 bg-slate-900 p-5 text-center text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="text-xl font-extrabold">👨‍👩‍👧 Dành cho bố mẹ</div>
        <div className="mt-2 text-base text-slate-300">Chọn kết quả của phép tính:</div>
        <div className="mt-2 text-2xl font-black text-amber-300">
          {VI_NUM[q.a]} nhân {VI_NUM[q.b]}
        </div>
        <div className="text-sm text-slate-400">
          ({EN_NUM[q.a]} times {EN_NUM[q.b]})
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {q.opts.map((n) => (
            <button
              key={n}
              data-testid={`gate-${n}`}
              onClick={() => (n === q.ans ? onPass() : wrong ? onClose() : setWrong(true))}
              className="rounded-2xl bg-white/10 py-3 text-2xl font-black active:scale-95"
              style={{ minHeight: 56 }}
            >
              {n}
            </button>
          ))}
        </div>
        {wrong && <div className="mt-3 text-sm text-rose-300">Chưa đúng, thử lại một lần nữa.</div>}
        <button onClick={onClose} className="mt-4 w-full rounded-2xl bg-white/10 py-2 font-bold">
          Đóng
        </button>
      </div>
    </div>
  )
}

function ParentPanel({
  settings,
  hasViVoice,
  stars,
  onChange,
  onRecord,
  onClose,
}: {
  settings: Settings
  hasViVoice: boolean
  stars: number
  onChange: (s: Settings) => void
  onRecord: () => void
  onClose: () => void
}) {
  const [soundMsg, setSoundMsg] = useState('')
  const testSound = async () => {
    const ok = await ensureAudio()
    playSparkle()
    void speak('Great job!')
    setSoundMsg(ok ? 'Đã phát. Nếu vẫn không nghe: tắt công tắc im lặng bên cạnh iPad, tăng âm lượng, rồi thử lại.' : 'Âm thanh chưa sẵn sàng: chạm màn hình một lần rồi bấm lại.')
  }
  return (
    <div data-testid="parent-panel" className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3" onClick={onClose}>
      <div className="max-h-full w-[min(94vw,460px)] overflow-y-auto rounded-3xl border border-white/10 bg-slate-900 p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl font-extrabold text-white">👨‍👩‍👧 Cài đặt phụ huynh</h2>
        <div className="mt-4 space-y-3">
          <Learned stars={stars} />
          <UsageReport extras={settings.extras} />
          <div className="rounded-2xl bg-white/5 px-4 py-3">
            <div className="text-lg font-bold text-white">⏱ Thời gian chơi mỗi ngày</div>
            <div className="text-sm text-slate-300">Hôm nay bé đã chơi {Math.round(secondsToday() / 60)} phút.</div>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {LIMIT_CHOICES.map((m) => (
                <button
                  key={m}
                  data-testid={`limit-${m}`}
                  onClick={() => onChange({ ...settings, dailyMinutes: m })}
                  className={`rounded-xl py-2 text-lg font-extrabold ${settings.dailyMinutes === m ? 'bg-amber-400 text-slate-900' : 'bg-white/10 text-white'}`}
                >
                  {m === 0 ? 'Không' : `${m}′`}
                </button>
              ))}
            </div>
          </div>
          <div data-testid="sound-box" className="rounded-2xl bg-white/5 px-4 py-3">
            <Toggle label="🔊 Âm thanh" sub={settings.sound ? 'Đang bật (mặc định). Tắt để app im lặng hoàn toàn.' : 'Đang tắt: app im lặng, kể cả giọng đọc.'} value={settings.sound} onChange={(v) => onChange({ ...settings, sound: v })} />
            <div className={`mt-2 flex items-center gap-3 ${settings.sound ? '' : 'opacity-40'}`}>
              <span className="text-2xl">🔈</span>
              <input
                data-testid="volume"
                type="range"
                min={10}
                max={100}
                step={10}
                value={settings.volume}
                disabled={!settings.sound}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  // hear the new level at once
                  setOutputVolume(v / 100)
                  playPop()
                  onChange({ ...settings, volume: v })
                }}
                className="h-10 flex-1 accent-amber-400"
                aria-label="Âm lượng"
              />
              <span className="text-2xl">🔊</span>
              <span className="w-12 text-right text-lg font-black text-white">{settings.volume}%</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">Âm lượng của app, cộng thêm nút âm lượng của iPad.</div>
          </div>
          <div className="rounded-2xl bg-white/5 px-4 py-3">
            <div className="text-lg font-bold text-white">Tốc độ giọng đọc</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(['slow', 'normal'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => onChange({ ...settings, rate: r })}
                  className={`rounded-xl py-2 text-lg font-extrabold ${settings.rate === r ? 'bg-amber-400 text-slate-900' : 'bg-white/10 text-white'}`}
                >
                  {r === 'slow' ? '🐢 Slow' : '🐇 Normal'}
                </button>
              ))}
            </div>
          </div>
          <Toggle label="Tự động xoay" sub="Auto rotate" value={settings.autoRotate} onChange={(v) => onChange({ ...settings, autoRotate: v })} />
          <Toggle label="Nhạc nền" sub="Background music" value={settings.music} onChange={(v) => onChange({ ...settings, music: v })} />
          <Toggle
            label="🔋 Tiết kiệm pin"
            sub="Hình nhẹ hơn, bỏ hiệu ứng phát sáng, 24 hình/giây"
            value={settings.saver}
            onChange={(v) => onChange({ ...settings, saver: v })}
          />
          <Toggle
            label="🐬 Trò thêm ngoài vũ trụ"
            sub="Đại dương của Splash: cá heo và lặn biển sâu"
            value={settings.extras}
            onChange={(v) => onChange({ ...settings, extras: v })}
          />
          <Toggle
            label="Đọc thêm tiếng Việt"
            sub={hasViVoice ? 'Đọc nghĩa tiếng Việt sau từ tiếng Anh' : 'Máy chưa có giọng Việt (Cài đặt › Trợ năng › Nội dung được đọc)'}
            value={settings.vietnameseVoice}
            onChange={(v) => onChange({ ...settings, vietnameseVoice: v })}
          />
          <div className="rounded-2xl bg-white/5 px-4 py-3">
            <div className="text-lg font-bold text-white">🔊 Kiểm tra âm thanh</div>
            <button data-testid="test-sound" onClick={() => void testSound()} className="mt-2 w-full rounded-xl bg-emerald-500 py-2 text-lg font-extrabold text-white active:scale-95" style={{ minHeight: 44 }}>
              Phát thử tiếng Anh
            </button>
            {soundMsg && <div className="mt-2 text-sm text-sky-200">{soundMsg}</div>}
          </div>
          <div className="rounded-2xl bg-white/5 px-4 py-3">
            <div className="text-lg font-bold text-white">🎙 Giọng Việt của nhà mình</div>
            <div className="text-sm text-slate-300">Bố mẹ thu lại các câu tiếng Việt: chuẩn dấu, bé thích nghe hơn giọng máy.</div>
            <button data-testid="open-recorder" onClick={onRecord} className="mt-2 w-full rounded-xl bg-rose-500 py-2 text-lg font-extrabold text-white active:scale-95" style={{ minHeight: 44 }}>
              Mở màn hình thu âm
            </button>
          </div>
          <BackupBox />
          <ErrorLogBox />
          <details data-testid="credits" className="rounded-2xl bg-white/5 px-4 py-3 text-white">
            <summary className="cursor-pointer text-lg font-bold">📜 Quyền riêng tư & ghi công</summary>
            <div className="mt-2 space-y-2 text-sm text-slate-200">
              <p>
                <b>Quyền riêng tư:</b> ứng dụng không thu thập, không gửi đi bất kỳ dữ liệu nào. Không quảng cáo, không theo dõi. Ảnh của bé, giọng thu âm của gia đình và tiến độ chỉ lưu trên chính máy này; xoá ứng dụng là xoá hết.
              </p>
              <p>
                <b>Ảnh thật:</b> NASA (phạm vi công cộng; ứng dụng không do NASA xác nhận). Ảnh Sao Mộc của Juno: NASA/JPL-Caltech/SwRI/MSSS, xử lý Kevin M. Gill (CC BY).
              </p>
              <p>
                <b>Bề mặt hành tinh:</b> Solar System Scope (CC BY 4.0) · Trái Đất: three.js (MIT).
              </p>
              <p>
                <b>Vị trí sao, hành tinh:</b> astronomy-engine, Don Cross (MIT) · Yale Bright Star Catalogue (phạm vi công cộng) · sao và Ngân Hà: d3-celestial, Olaf Frohn (BSD-3-Clause), dữ liệu Hipparcos (ESA).
              </p>
              <p>
                <b>Giọng đọc tiếng Anh:</b> Kokoro-82M (Apache-2.0). <b>Đồ hoạ 3D:</b> three.js, React Three Fiber (MIT).
              </p>
            </div>
          </details>
        </div>
        <button onClick={onClose} className="mt-5 w-full rounded-2xl bg-sky-500 py-3 text-xl font-extrabold text-white active:scale-95">
          Xong ✓
        </button>
      </div>
    </div>
  )
}

/** What the child has learned: the passport journey, in words a parent can check with the child. */
function Learned({ stars }: { stars: number }) {
  const j = journey.use()
  const { stamps } = passport.use()
  const sum = journeySummary(j, stamps)
  const story = loadStory()
  const heard = sum.planets.flatMap((p) => [
    ...(p.visited ? [PLANET_MAP[p.id].englishName] : []),
    ...PLANET_MAP[p.id].vocabWords.filter((w) => j.words.includes(`${p.id}:${w.word}`)).map((w) => w.word),
  ])
  return (
    <div data-testid="learned" className="rounded-2xl bg-white/5 px-4 py-3 text-white">
      <div className="text-lg font-bold">📈 Con đã học được gì</div>
      <div className="mt-1 text-sm text-slate-200">
        ★ <b>{sum.done}/8</b> hành tinh hoàn thành · 🔤 đã nghe <b>{sum.words}/{sum.totalWords}</b> từ · ⭐ {stars} sao · 💎 {story.done}/8 pha lê · ✨ {skyStore.get().length}/8 chòm sao
      </div>
      {heard.length > 0 ? (
        <>
          <div className="mt-2 text-sm text-slate-300">Thử hỏi bé những từ này (chỉ vào hình và hỏi "What is this?"):</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {heard.map((w) => (
              <span key={w} className="rounded-full bg-sky-500/25 px-2 py-0.5 text-sm font-bold text-sky-100">
                {w}
              </span>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-2 text-sm text-slate-300">Bé chưa bay tới hành tinh nào. Mở SPACE và chạm một hành tinh để bắt đầu.</div>
      )}
    </div>
  )
}

/** The on-device error list: a parent can copy it and send it to us, or clear it. */
function ErrorLogBox() {
  const [errors, setErrors] = useState(readErrors)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(errors, null, 1))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <details data-testid="error-log" className="rounded-2xl bg-white/5 px-4 py-3 text-white">
      <summary className="cursor-pointer text-lg font-bold">🛠 Nhật ký lỗi ({errors.length})</summary>
      <div className="mt-2 space-y-2 text-sm text-slate-200">
        <p>Lỗi chỉ được ghi trên máy này, không gửi đi đâu. Khi bé gặp trục trặc, bố mẹ có thể sao chép và gửi cho người làm ứng dụng.</p>
        {errors.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => void copy()} className="rounded-xl bg-sky-500 py-2 font-extrabold text-white" style={{ minHeight: 44 }}>
              {copied ? 'Đã chép ✓' : 'Sao chép'}
            </button>
            <button
              onClick={() => {
                clearErrors()
                setErrors([])
              }}
              className="rounded-xl bg-white/10 py-2 font-extrabold text-white"
              style={{ minHeight: 44 }}
            >
              Xoá
            </button>
          </div>
        )}
      </div>
    </details>
  )
}

// ---------------------------------------------------------------- parent corner
/** 🔒 hold 2 s → grown-up question → settings. Used on the home screen and in space. */
export function ParentAccess({ settings, hasViVoice, stars, onSettingsChange }: { settings: Settings; hasViVoice: boolean; stars: number; onSettingsChange: (s: Settings) => void }) {
  const L = useLayout()
  const [panelOpen, setPanelOpen] = useState(false)
  const [gateOpen, setGateOpen] = useState(false)
  const [recorderOpen, setRecorderOpen] = useState(false)
  return (
    <>
      <ParentLock onOpen={() => setGateOpen(true)} L={L} />
      {gateOpen && (
        <ParentGate
          onPass={() => {
            setGateOpen(false)
            setPanelOpen(true)
          }}
          onClose={() => setGateOpen(false)}
        />
      )}
      {panelOpen && <ParentPanel settings={settings} hasViVoice={hasViVoice} stars={stars} onChange={onSettingsChange} onRecord={() => setRecorderOpen(true)} onClose={() => setPanelOpen(false)} />}
      {recorderOpen && (
        <Suspense fallback={null}>
          <ViRecorder onClose={() => setRecorderOpen(false)} />
        </Suspense>
      )}
    </>
  )
}


/** What the child really uses (counted on this iPad only): helps decide what to keep. */
function UsageReport({ extras }: { extras: boolean }) {
  const u = usage.use()
  const rows = Object.entries(u.items)
    // only parts the app still has (counts of removed parts stay saved but are not shown)
    .filter(([k]) => !isMenu(k) && k in PLACE_NAMES)
    .sort((a, b) => b[1].seconds - a[1].seconds || b[1].opens - a[1].opens)
  const max = Math.max(60, ...rows.map(([, v]) => v.seconds))
  const days = u.since ? Math.max(1, Math.round((Date.parse(today()) - Date.parse(u.since)) / 86400000) + 1) : 0
  const HIDDEN = ['play:dolphin', 'play:sea']
  const never = Object.keys(PLACE_NAMES).filter((k) => !isMenu(k) && !u.items[k] && !k.startsWith('space:bedtime'))
  const mins = (s: number) => (s < 60 ? `${s} giây` : `${Math.round(s / 60)} phút`)
  return (
    <details data-testid="usage" className="rounded-2xl bg-white/5 px-4 py-3 text-white" open>
      <summary className="cursor-pointer text-lg font-bold">📊 Bé dùng gì nhiều?</summary>
      <div className="mt-1 text-sm text-slate-300">
        {days ? `Đếm trên iPad này từ ${u.since} (${days} ngày).` : 'Bắt đầu đếm từ hôm nay.'} Không gửi đi đâu. Nên xem sau ít nhất 7 ngày.
      </div>
      {rows.length === 0 ? (
        <div className="mt-2 text-sm text-slate-400">Chưa có dữ liệu: cho bé chơi vài hôm rồi xem lại.</div>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {rows.map(([k, v]) => (
            <li key={k} data-testid={`usage-${k}`}>
              <div className="flex justify-between text-sm">
                <span className="font-bold">{PLACE_NAMES[k] ?? k}</span>
                <span className="text-slate-300">
                  {mins(v.seconds)} · {v.opens} lần
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300" style={{ width: `${Math.max(3, (v.seconds / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {never.length > 0 && (
        <div className="mt-3 text-sm">
          <div className="font-bold text-amber-200">Chưa mở lần nào ({never.length}):</div>
          <div className="text-slate-300">{never.map((k) => PLACE_NAMES[k] + (!extras && HIDDEN.includes(k) ? ' (đang ẩn)' : '')).join(' · ')}</div>
        </div>
      )}
      <button onClick={() => resetUsage()} className="mt-3 rounded-xl bg-white/10 px-3 py-1.5 text-sm font-bold">
        Đếm lại từ đầu
      </button>
    </details>
  )
}
