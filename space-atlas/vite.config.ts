import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Writes dist/precache.json: every file of the app with a short content hash.
 * The service worker saves all of them at install, so the whole app (every game, voice clip,
 * photo and texture) works offline after the first start, even parts never opened online.
 * A hash of that list names the service worker's cache, so each release replaces the old one.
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
      const json = JSON.stringify(list)
      writeFileSync(join(root, 'precache.json'), json)
      const build = createHash('md5').update(json).update(readFileSync(join(root, 'index.html'))).digest('hex').slice(0, 10)
      const sw = readFileSync(join(root, 'sw.js'), 'utf8')
      if (!sw.includes('__BUILD__')) throw new Error('sw.js: the __BUILD__ placeholder is missing')
      writeFileSync(join(root, 'sw.js'), sw.replace('__BUILD__', build))
    },
  }
}

export default defineConfig({
  plugins: [react(), precacheList()],
  base: './',
  build: {
    // three.js alone is ~690 kB; it is loaded lazily and cached, so the warning is only noise
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // React changes far less often than the app: in its own file it stays cached on the iPad
        // (service worker) when an update only touches the app's code. three.js already gets its
        // own lazy chunk; naming it here would make the first screen preload it (rollup moves
        // shared helpers into manual chunks), so it is left to rollup.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react'
        },
      },
    },
  },
})
