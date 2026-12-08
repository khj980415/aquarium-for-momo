// 홈 화면 웹앱용 서비스워커. 늘 네트워크를 먼저 쓰고(새 배포가 바로 보이게),
// 인터넷이 끊겼을 때만 마지막으로 받아 둔 파일로 연다. AI 대사(/api/)는 건드리지 않는다.
const CACHE = 'momo-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return
  e.respondWith((async () => {
    try {
      const res = await fetch(req)
      if (res.ok) {
        const copy = res.clone()
        e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}))
      }
      return res
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' })
      if (hit) return hit
      throw err
    }
  })())
})
