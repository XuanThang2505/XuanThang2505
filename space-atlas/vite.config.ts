import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Writes dist/precache.json: every file of the app with a short content hash.
 * The service worker saves all of them at install, so the whole app (every game, voice clip,
 * photo and texture) works offline after the first start, even parts never opened online.
 */
function precacheList() {
  return {
    name: 'precache-list',
    apply: 'build',
    closeBundle() {
      const root = 'dist'
      const files: string[] = []
      const walk = (d: string) => {
        for (const f of readdirSync(d)) {
          const p = join(d, f)
          if (statSync(p).isDirectory()) walk(p)
          else files.push(p)
        }
      }
      walk(root)
      const list = files
        .map((p) => relative(root, p).split('\\').join('/'))
        .filter((f) => !['sw.js', 'precache.json', 'index.html'].includes(f) && !f.endsWith('.map'))
        .sort()
        .map((f) => ({ url: './' + f, rev: createHash('md5').update(readFileSync(join(root, f))).digest('hex').slice(0, 10) }))
      writeFileSync(join(root, 'precache.json'), JSON.stringify(list))
    },
  }
}

export default defineConfig({
  plugins: [react(), precacheList()],
  base: './',
})
