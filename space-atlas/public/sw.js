/*
 * Offline support for Space Atlas.
 * - Page (navigation) and the voice-clip list: network first, so a new version (and new
 *   voice lines) shows up as soon as there is internet; falls back to the cache offline.
 * - Everything else from this site (JS, fonts, textures, voice clips): cache first.
 * - At install every file in precache.json is saved (about 14 MB, once), so the whole app works
 *   offline after the first start – also the parts the child has never opened. Files that did not
 *   change since the last version (same hash) are copied from the old cache, not downloaded again.
 */
// `vite build` puts a hash of all files here: every release gets its own cache, old ones are dropped
const CACHE = 'space-atlas-__BUILD__'
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './audio/en/manifest.json']

async function precacheAll() {
  const cache = await caches.open(CACHE)
  let list
  try {
    list = await (await fetch('./precache.json', { cache: 'no-store' })).json()
  } catch {
    return // dev server: no list
  }
  // the list saved by the previous version, to reuse files that did not change
  let old = {}
  try {
    const prev = await caches.match('./precache.json')
    if (prev) for (const f of await prev.json()) old[f.url] = f.rev
  } catch {
    old = {}
  }
  const todo = [...list]
  const worker = async () => {
    for (let f = todo.shift(); f; f = todo.shift()) {
      const url = new URL(f.url, self.registration.scope).href
      try {
        if (await cache.match(url, { ignoreVary: true })) continue
        const prev = old[f.url] === f.rev ? await caches.match(url, { ignoreVary: true }) : null
        if (prev) await cache.put(url, prev)
        else {
          const res = await fetch(url, { cache: 'no-store' })
          if (res.ok) await cache.put(url, res)
        }
      } catch {
        /* saved later, when first used */
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  await cache.put('./precache.json', new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } }))
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(CORE))
      .then(precacheAll)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('space-atlas-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  const sameSite = url.origin === self.location.origin
  if (!sameSite) return

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('./index.html', copy))
          return res
        })
        .catch(() => caches.match('./index.html')),
    )
    return
  }

  if (sameSite && url.pathname.endsWith('/audio/en/manifest.json')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
          return res
        })
        .catch(() => caches.match(req, { ignoreVary: true })),
    )
    return
  }

  e.respondWith(
    caches.match(req, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok || res.type === 'opaque') {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        }),
    ),
  )
})
