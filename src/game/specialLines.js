// 특별한 순간 AI 대사 — 브라우저 쪽. 엔진의 w.onSpecial 에 꽂는다.
//
// 요청할 수 있으면 true 를 돌려주고(엔진이 대화를 잠깐 멈춰 둔다), 응답이 오면 w.resolveSpecial 로 넘긴다.
// 서버가 없거나(GitHub Pages 등) 실패하면 null 을 넘겨 정해 둔 대사로 간다. 서버가 없으면 그 뒤로는 묻지 않는다.

export const DAILY_KEY = 'aquarium-ai-lines-v1'
export const DEFAULT_DAILY_CAP = 30 // 이 브라우저에서 하루에 부르는 최대 횟수
export const TIMEOUT_MS = 6000

export function createSpecialLines({
  endpoint = '/api/line',
  fetchImpl = globalThis.fetch?.bind(globalThis),
  storage = globalThis.localStorage,
  dailyCap = DEFAULT_DAILY_CAP,
  now = () => Date.now(),
  enabled = () => true,
} = {}) {
  let available = !!fetchImpl // 서버가 없다고 확인되면 false
  let inFlight = 0

  const today = () => new Date(now()).toISOString().slice(0, 10)
  function readCount() {
    try {
      const v = JSON.parse(storage?.getItem(DAILY_KEY) ?? 'null')
      return v?.day === today() ? v.n : 0
    } catch { return 0 }
  }
  function bump() {
    try { storage?.setItem(DAILY_KEY, JSON.stringify({ day: today(), n: readCount() + 1 })) } catch { /* 저장소를 못 씀 */ }
  }

  async function ask(req) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null
    const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT_MS) : null
    try {
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: ctrl?.signal,
      })
      // 404/405: 이 호스팅엔 함수가 없다 (GitHub Pages, vite dev) → 더 묻지 않는다
      if (res.status === 404 || res.status === 405) { available = false; return null }
      if (res.status !== 200) return null
      const body = await res.json()
      return Array.isArray(body?.turns) ? body.turns : null
    } catch {
      return null
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  /** w.onSpecial 로 쓸 함수를 만든다 */
  function hook(w) {
    return (req) => {
      if (!available || !enabled() || inFlight >= 2 || readCount() >= dailyCap) return false
      const { id, ...payload } = req
      bump()
      inFlight += 1
      ask(payload).then((turns) => {
        inFlight -= 1
        w.resolveSpecial(id, turns)
      })
      return true
    }
  }

  return { hook, get available() { return available }, usedToday: readCount }
}
