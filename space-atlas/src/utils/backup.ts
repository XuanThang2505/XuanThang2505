/**
 * One file with everything the child has on this device: stars, passport, story, rocket, photo,
 * parent settings and the family's voice recordings. A parent saves it (Files app, AirDrop) and
 * opens it on another iPad, or at a new address of the app. The app never sends it anywhere.
 */
import { exportSaved, importSaved, KEYS, STORAGE_VERSION } from './storage'
import { base64ToBlob, blobToBase64, readAllVi, writeAllVi } from './viRecordings'

interface BackupFile {
  app: 'space-atlas'
  kind: 'backup'
  /** format of this file */
  version: 1
  /** STORAGE_VERSION of the app that wrote it */
  storage: number
  savedAt: string
  data: Record<string, string>
  voice: { key: string; mime: string; data: string }[]
}

/** What the parent sees before replacing the data on this device. */
export interface BackupInfo {
  savedAt: string
  stars: number
  hasPhoto: boolean
  voice: number
}
export type BackupProblem = 'not-a-backup' | 'newer-app'
export class BackupError extends Error {
  constructor(public problem: BackupProblem) {
    super(problem)
  }
}

export async function makeBackup(now = new Date()): Promise<File> {
  const { version, data } = exportSaved()
  const voice: BackupFile['voice'] = []
  for (const { key, blob } of await readAllVi()) voice.push({ key, mime: blob.type, data: await blobToBase64(blob) })
  const file: BackupFile = { app: 'space-atlas', kind: 'backup', version: 1, storage: version, savedAt: now.toISOString(), data, voice }
  return new File([JSON.stringify(file)], `space-atlas-${now.toISOString().slice(0, 10)}.json`, { type: 'application/json' })
}

function parseSaved(raw: string | undefined): unknown {
  try {
    return raw == null ? null : JSON.parse(raw)
  } catch {
    return undefined // unreadable: not something this app wrote
  }
}

export async function readBackup(file: Blob): Promise<{ info: BackupInfo; restore: () => Promise<void> }> {
  let b: BackupFile
  try {
    b = JSON.parse(await file.text())
  } catch {
    throw new BackupError('not-a-backup')
  }
  const isText = (v: unknown) => typeof v === 'string'
  if (
    b?.app !== 'space-atlas' ||
    b.kind !== 'backup' ||
    typeof b.storage !== 'number' ||
    typeof b.data !== 'object' ||
    b.data === null ||
    !Object.values(b.data).every((v) => isText(v) && parseSaved(v) !== undefined) ||
    !Array.isArray(b.voice) ||
    !b.voice.every((v) => isText(v?.key) && isText(v.mime) && isText(v.data))
  )
    throw new BackupError('not-a-backup')
  if (b.version > 1 || b.storage > STORAGE_VERSION) throw new BackupError('newer-app')

  const me = parseSaved(b.data[KEYS.me]) as { photo?: string | null } | null
  return {
    info: {
      savedAt: b.savedAt,
      stars: Number(parseSaved(b.data[KEYS.stars])) || 0,
      hasPhoto: !!me?.photo,
      voice: b.voice.length,
    },
    restore: async () => {
      const clips = b.voice.map((v) => ({ key: v.key, blob: base64ToBlob(v.data, v.mime) }))
      const before = await readAllVi()
      try {
        await writeAllVi(clips)
        importSaved(b.storage, b.data)
      } catch (e) {
        await writeAllVi(before).catch(() => undefined)
        throw e
      }
    },
  }
}

/**
 * Hands the file to the parent: the share sheet on iPhone and iPad ("Save to Files", AirDrop), a
 * download elsewhere. 'tap-again' = the browser wants a fresh tap because making the file took long.
 */
export async function saveBackup(file: File): Promise<'saved' | 'cancelled' | 'tap-again'> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'saved'
    } catch (e) {
      const name = (e as DOMException).name
      if (name === 'AbortError') return 'cancelled'
      if (name === 'NotAllowedError') return 'tap-again'
      // anything else: fall through to a normal download
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'saved'
}
