/** 💾 Save everything on this device to one file, and bring it back on another iPad or address. */
import { useRef, useState } from 'react'
import { BackupError, makeBackup, readBackup, saveBackup, type BackupInfo } from '../utils/backup'
import { logError } from '../utils/errorLog'

const PROBLEMS = {
  'not-a-backup': 'Tệp này không phải bản sao lưu của Space Atlas. Dữ liệu trên máy vẫn giữ nguyên.',
  'newer-app': 'Bản sao lưu này được tạo từ phiên bản mới hơn. Mở app khi có Wi-Fi để cập nhật rồi thử lại.',
}

export function BackupBox() {
  const picker = useRef<HTMLInputElement>(null)
  const ready = useRef<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [found, setFound] = useState<{ info: BackupInfo; restore: () => Promise<void> } | null>(null)

  const run = async (job: () => Promise<void>) => {
    setBusy(true)
    setMsg('')
    try {
      await job()
    } catch (e) {
      if (!(e instanceof BackupError)) logError('backup', e)
      setMsg(e instanceof BackupError ? PROBLEMS[e.problem] : 'Chưa làm được. Dữ liệu trên máy vẫn giữ nguyên, bố mẹ thử lại nhé.')
    } finally {
      setBusy(false)
    }
  }
  const save = () =>
    run(async () => {
      const file = ready.current ?? (await makeBackup())
      ready.current = null
      const r = await saveBackup(file)
      if (r === 'tap-again') ready.current = file
      setMsg(r === 'saved' ? 'Đã tạo bản sao lưu.' : r === 'tap-again' ? 'Bản sao lưu đã sẵn sàng. Bấm "Lưu bản sao" một lần nữa.' : '')
    })
  const choose = (file: File | undefined) => file && run(async () => setFound(await readBackup(file)))
  const restore = () =>
    run(async () => {
      await found!.restore()
      location.reload()
    })

  const btn = 'rounded-xl py-2 text-lg font-extrabold text-white active:scale-95 disabled:opacity-50'
  return (
    <div data-testid="backup" className="rounded-2xl bg-white/5 px-4 py-3">
      <div className="text-lg font-bold text-white">💾 Sao lưu và chuyển máy</div>
      <div className="text-sm text-slate-300">
        Lưu sao, hộ chiếu, tên lửa, cài đặt, ảnh của bé và giọng thu âm vào một tệp. Mở app trên máy mới hoặc địa chỉ mới, vào đây và chọn Khôi phục. Tệp có ảnh và giọng của gia đình, bố mẹ chỉ nên giữ
        cho riêng mình.
      </div>
      {found ? (
        <div data-testid="backup-found" className="mt-2 rounded-xl bg-amber-400/15 p-3 text-sm text-amber-100">
          <b>Bản sao ngày {new Date(found.info.savedAt).toLocaleDateString('vi-VN')}:</b> {found.info.stars} ⭐{found.info.hasPhoto && ', ảnh của bé'}
          {found.info.voice > 0 && `, ${found.info.voice} câu thu âm`}. Khôi phục sẽ thay toàn bộ dữ liệu đang có trên máy này.
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button data-testid="backup-restore" disabled={busy} onClick={() => void restore()} className={`${btn} bg-emerald-500`} style={{ minHeight: 44 }}>
              Khôi phục
            </button>
            <button disabled={busy} onClick={() => setFound(null)} className={`${btn} bg-white/10`} style={{ minHeight: 44 }}>
              Thôi
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button data-testid="backup-save" disabled={busy} onClick={() => void save()} className={`${btn} bg-sky-500`} style={{ minHeight: 44 }}>
            Lưu bản sao
          </button>
          <button data-testid="backup-open" disabled={busy} onClick={() => picker.current?.click()} className={`${btn} bg-white/10`} style={{ minHeight: 44 }}>
            Khôi phục
          </button>
        </div>
      )}
      <input
        ref={picker}
        data-testid="backup-file"
        type="file"
        accept=".json,application/json,text/plain"
        className="hidden"
        onChange={(e) => {
          void choose(e.target.files?.[0])
          e.target.value = '' // the same file can be chosen again
        }}
      />
      {msg && (
        <div data-testid="backup-msg" className="mt-2 text-sm text-sky-200">
          {msg}
        </div>
      )}
    </div>
  )
}
