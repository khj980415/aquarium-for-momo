// 키체 일기 — 브라우저 쪽. 엔진의 w.onDiary 에 꽂는다 (specialLines.js 와 같은 모양).
//
// 요청을 보낼 수 있으면 true 를 돌려주고, 답이 오면 w.resolveDiary(day, text) 로 넘긴다.
// 서버가 없거나(GitHub Pages 등) 실패하면 null → 그날은 "오늘은 피곤해서 정리만." 이 된다.

export const DAILY_KEY = 'aquarium-diary-v1'
export const DEFAULT_DAILY_CAP = 6 // 이 브라우저에서 하루에 부르는 최대 횟수 (게임 하루 = 한 번이라 넉넉하다)
export const TIMEOUT_MS = 20000

export function createDiaryWriter({
  endpoint = '/api/diary',
  fetchImpl = globalThis.fetch?.bind(globalThis),
  storage = globalThis.localStorage,
  dailyCap = DEFAULT_DAILY_CAP,
  now = () => Date.now(),
  enabled = () => true,
  onDone = () => {},
} = {}) {
  let available = !!fetchImpl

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
      if (res.status === 404 || res.status === 405) { available = false; return null }
      if (res.status !== 200) return null
      const body = await res.json()
      return typeof body?.text === 'string' ? body.text : null
    } catch {
      return null
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  /** w.onDiary 로 쓸 함수를 만든다 */
  function hook(w) {
    return (req) => {
      if (!available || !enabled() || readCount() >= dailyCap) return false
      bump()
      ask(req).then((text) => {
        w.resolveDiary(req.day, text)
        onDone(req.day, text)
      })
      return true
    }
  }

  return { hook, get available() { return available } }
}
