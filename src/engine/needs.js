// 욕구 감소·회복, 기분 계산.

export const NEEDS = ['기력', '배부름', '즐거움', '교류']
export const TRAITS = ['활력', '사교성', '다정함', '장난기', '성실함', '예민함', '호기심']
export const MOODS = ['신남', '평온', '심심', '졸림', '출출', '외로움', '언짢음']

// 게임 1분당 기본 감소량
export const BASE_DECAY = { 기력: 0.07, 배부름: 0.13, 즐거움: 0.11, 교류: 0.09 }

const LOW_NEED_MOOD = { 기력: '졸림', 배부름: '출출', 즐거움: '심심', 교류: '외로움' }

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/** 1분 동안의 감소량 (특성 배율 제외) */
export function baseDecay(c, need, asleep) {
  const t = c.def.traits
  let r = BASE_DECAY[need] * (c.def.needRates?.[need] ?? 1)
  if (need === '기력') r *= 1 + (t.활력 - 50) / 200
  if (need === '교류') r *= 1 + (t.사교성 - 50) / 150
  if (asleep) r = need === '기력' ? 0 : r * 0.3
  return r
}

export function addNeeds(c, effects, scale = 1) {
  if (!effects) return
  for (const k of Object.keys(effects)) {
    if (k in c.needs) c.needs[k] = clamp(c.needs[k] + effects[k] * scale, 0, 100)
  }
}

/** 유효한 기억들의 기분 보정 합. 예민함이 높을수록 크게 흔들린다 */
export function memoryMood(c, now) {
  const swing = 0.5 + c.def.traits.예민함 / 100
  let sum = 0
  for (const m of c.memories) if (m.until > now) sum += m.value
  return clamp(sum * swing, -20, 20)
}

/** 신남 기준 점수. 욕구가 거의 다 찼을 때만 신나고, 조금만 내려가도 평온으로 돌아온다 */
export const HAPPY_SCORE_MIN = 92

/** 기분 = 욕구 평균 + 최근 기억 보정 → 라벨 */
export function moodOf(c, now) {
  const avg = NEEDS.reduce((s, n) => s + c.needs[n], 0) / NEEDS.length
  const mem = memoryMood(c, now)
  const score = clamp(avg + mem, 0, 100)
  let lowest = NEEDS[0]
  for (const n of NEEDS) if (c.needs[n] < c.needs[lowest]) lowest = n
  let label
  if (mem <= -8 || score < 35) label = '언짢음'
  else if (c.needs[lowest] < 25) label = LOW_NEED_MOOD[lowest]
  else if (score >= HAPPY_SCORE_MIN && mem >= 0) label = '신남'
  else label = '평온'
  return { score: Math.round(score), label }
}
