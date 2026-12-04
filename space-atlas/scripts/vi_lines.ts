/**
 * The recording script for a Vietnamese voice: every Vietnamese line of the app, most important
 * first, as CSV (number, file name, text). Give it to the person who records; each recording is
 * saved as <file name>.wav / .m4a / .mp3 and imported with scripts/import_vi.py.
 *   npx tsx scripts/vi_lines.ts > vi-lines.csv
 */
import { allViLines, viKey } from '../src/utils/viRecordings'

const q = (s: string) => `"${s.replace(/"/g, '""')}"`
console.log('so,ten_tep,cau')
allViLines().forEach((t, i) => console.log(`${i + 1},${viKey(t)},${q(t)}`))
