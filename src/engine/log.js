// 로그 · 하이라이트 · 일기.
import { timeInfo } from './clock.js'
import { fillTokens } from './lines.js'

/** 로그 한 줄을 만든다. score = 상호작용 결과 강도 + 행동 희귀도 */
export function makeEntry(w, { kind, importance = 1, actors = [], text, tokens = {}, intensity = 0, key = null, speech = null, rareKey = null, gift = null, outcome = null }) {
  const info = timeInfo(w.time)
  const rk = rareKey ?? key ?? kind
  const seen = (w.rarity[rk] = (w.rarity[rk] ?? 0) + 1)
  const rarity = 2 / Math.sqrt(seen)
  return {
    id: ++w.seq,
    tick: w.time,
    day: info.day,
    hhmm: info.hhmm,
    kind,
    importance,
    actors,
    text: fillTokens(text, tokens),
    speech,
    ...(gift ? { gift } : {}),
    ...(key ? { key } : {}), // 일기 요청에서 무슨 일인지 id 로 넘긴다
    ...(outcome ? { outcome } : {}),
    score: Math.round((intensity + rarity) * 100) / 100,
  }
}

export function formatEntry(e) {
  const sp = e.speech ? `  「${e.speech.style === 'gesture' ? `(${e.speech.text})` : e.speech.text}」` : ''
  return `${e.hhmm} ${e.text}${sp}`
}

/** 점수 상위 n개를 시간순으로 */
export function pickHighlights(entries, n) {
  return [...entries]
    .filter((e) => e.importance >= 2)
    .sort((a, b) => b.score - a.score || a.id - b.id)
    .slice(0, n)
    .sort((a, b) => a.id - b.id)
}

/** 같은 사람의 연속된 사소한(중요도 1) 로그를 한 줄로 묶는다 (화면용) */
export function bundleEntries(entries) {
  const out = []
  for (const e of entries) {
    const last = out[out.length - 1]
    if (last && e.importance === 1 && last.importance === 1 && last.actors.join() === e.actors.join() && e.tick - last.tick <= 60) {
      last.bundle = (last.bundle ?? [last.text]).concat(e.text)
      continue
    }
    out.push({ ...e })
  }
  return out
}
