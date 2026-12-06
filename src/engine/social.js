// 상호작용 판정, 관계·기억 갱신.
import { TRAITS, clamp, moodOf } from './needs.js'
import { OUTCOME_EMOTE } from './emotes.js'

export const DEFAULT_RELATION = { affection: 10, familiarity: 20 }
export const MEMORY_MINUTES = 180
export const RESULT_LABEL = { good: '즐거웠음', great: '아주 즐거웠음', awkward: '어색했음', fight: '투닥거림' }
const RESULT_AFFECTION_MUL = { good: 1, great: 1.5, awkward: -0.3, fight: -1.5 }
export const RESULT_EFFECT_MUL = { good: 1, great: 1.2, awkward: 0.5, fight: 0.3 }
const MEMORY_VALUE = { good: 4, great: 6, awkward: -2, fight: -6, refused: -4, refuser: -1 }

export function initRelations(w) {
  w.relations = {}
  for (const a of w.list) {
    w.relations[a.id] = {}
    for (const b of w.list) {
      if (a === b) continue
      w.relations[a.id][b.id] = { ...DEFAULT_RELATION, label: null, initiateMul: 1, lastMet: w.time, explicit: false }
    }
  }
  for (const r of w.data.characters.relations ?? []) {
    const rel = w.relations[r.from]?.[r.to]
    if (!rel) continue
    if (r.affection != null) rel.affection = r.affection
    if (r.familiarity != null) rel.familiarity = r.familiarity
    if (r.label) rel.label = r.label
    if (r.initiateMul != null) rel.initiateMul = r.initiateMul
    rel.explicit = true
  }
  for (const a of w.list) {
    for (const b of w.list) {
      if (a !== b) w.quirk(a, 'initRelation', b, w.relations[a.id][b.id])
    }
  }
}

export function rel(w, a, b) {
  return w.relations[a.id ?? a][b.id ?? b]
}

/** 수동 라벨이 계산보다 우선 */
export function relationLabel(r) {
  if (r.label) return r.label
  if (r.familiarity < 30) return '낯섦'
  if (r.familiarity >= 70 && r.affection >= 60) return '단짝'
  if (r.familiarity >= 70 && r.affection < -20) return '앙숙'
  return '아는 사이'
}

/** 성격 거리 기반 궁합 (0.4 ~ 1.3). pairOverrides가 있으면 그것을 쓴다 */
export function compatibility(w, a, b) {
  for (const o of w.data.characters.pairOverrides ?? []) {
    const [x, y] = o.pair
    if ((x === a.id && y === b.id) || (x === b.id && y === a.id)) return o.compat
  }
  let sq = 0
  for (const t of TRAITS) sq += (a.def.traits[t] - b.def.traits[t]) ** 2
  const dist = Math.sqrt(sq) / (Math.sqrt(TRAITS.length) * 100) // 0..1
  return clamp(1.3 - dist * 2, 0.4, 1.3)
}

export function addMemory(w, c, kind, withId, value) {
  let dur = MEMORY_MINUTES
  const mem = { kind, with: withId, value, until: 0 }
  dur *= w.quirkMul(c, 'memoryDurationMul', mem)
  mem.until = w.time + Math.round(dur)
  c.memories = c.memories.filter((m) => m.until > w.time)
  c.memories.push(mem)
  return mem
}

export function memoryFactor(w, c, targetId) {
  let f = 1
  for (const m of c.memories) {
    if (m.with !== targetId || m.until <= w.time) continue
    f *= m.value > 0 ? 1.15 : 0.7
  }
  return clamp(f, 0.3, 1.6)
}

/** 받는 쪽 수락 판정 → 'accept' | 'half' | 'refuse' */
export function rollAccept(w, initiator, target, idef) {
  const r = rel(w, target, initiator)
  const mood = moodOf(target, w.time).score
  let p = 0.55 + (mood - 50) / 200 + r.affection / 250 - (target.def.traits.예민함 - 50) / 150
  const busy = target.activity && target.activity.interruptible === false
  if (busy) p -= 0.35
  if (idef.forceAccept) p = 1
  p = clamp(p, 0.05, 0.97)
  const min = w.quirkMax(target, 'acceptMin', { initiator, interaction: idef })
  if (min != null) p = Math.max(p, min)
  const roll = w.rng.next()
  if (roll < p) return 'accept'
  if (roll < p + (1 - p) * 0.4) return 'half'
  return 'refuse'
}

/** 결과 판정 → 'great' | 'good' | 'awkward' | 'fight' */
export function rollOutcome(w, a, b, idef, half) {
  if (idef.fixedOutcome) return idef.fixedOutcome
  const compat = compatibility(w, a, b)
  const affAvg = (rel(w, a, b).affection + rel(w, b, a).affection) / 2
  const ma = moodOf(a, w.time)
  const mb = moodOf(b, w.time)
  const avg = (t) => (a.def.traits[t] + b.def.traits[t]) / 2
  const weights = {
    good: Math.max(0.05, 0.6 + (compat - 1) * 0.8 + affAvg / 250 + (ma.score + mb.score - 100) / 400),
    awkward: 0.25,
    fight: Math.max(0, 0.06 + (avg('장난기') - 50) / 400 + (avg('예민함') - 50) / 300),
  }
  if ((idef.tags ?? []).includes('장난')) weights.fight += 0.06
  if (ma.label === '언짢음' || mb.label === '언짢음') weights.fight += 0.1
  if (half) { weights.good *= 0.5; weights.awkward *= 1.5 }
  w.quirk(a, 'outcomeWeights', { self: a, other: b, role: 'initiator', interaction: idef, weights })
  w.quirk(b, 'outcomeWeights', { self: b, other: a, role: 'target', interaction: idef, weights })
  for (const nd of a.def.neverDo ?? []) {
    if (nd.type === 'harm' && nd.target === b.id) weights.fight = 0
  }
  for (const k of Object.keys(weights)) weights[k] = Math.max(0, weights[k])
  const outcome = w.rng.weighted(['good', 'awkward', 'fight'], (k) => weights[k])
  if (outcome === 'good' && w.rng.chance(0.25)) return 'great'
  return outcome
}

/** 관계·기억 반영. 호감 변화 = 기본값 × 궁합 × 결과 배율, 친숙도는 결과와 상관없이 소폭 증가 */
export function applyOutcome(w, a, b, idef, outcome) {
  const compat = compatibility(w, a, b)
  const base = idef.base ?? {}
  const dAff = (base.호감 ?? 0) * compat * RESULT_AFFECTION_MUL[outcome]
  for (const [x, y] of [[a, b], [b, a]]) {
    const r = rel(w, x, y)
    const kindMul = 1 + (x.def.traits.다정함 - 50) / 200 // 다정할수록 호감이 잘 오른다
    r.affection = clamp(r.affection + (dAff > 0 ? dAff * kindMul : dAff), -100, 100)
    r.familiarity = clamp(r.familiarity + (base.친숙도 ?? 1), 0, 100)
    r.lastMet = w.time
    addMemory(w, x, outcome, y.id, MEMORY_VALUE[outcome])
    w.emote?.(x, OUTCOME_EMOTE[outcome])
  }
  return dAff
}

export function applyRefusal(w, initiator, target) {
  addMemory(w, initiator, 'refused', target.id, MEMORY_VALUE.refused)
  addMemory(w, target, 'refuser', initiator.id, MEMORY_VALUE.refuser)
  w.emote?.(initiator, 'gloom')
  w.emote?.(target, 'dots')
  const r = rel(w, initiator, target)
  r.affection = clamp(r.affection - 1, -100, 100)
  r.lastMet = w.time
}
