// 행동 선택 (유틸리티 AI).
// 점수 = 욕구 긴급도 × 성격 적합도 × 취향 보정 × 상황 보정 × 반복 감점 × 흔들림 × 특성 보정
import { NEEDS } from './needs.js'
import { hourInRange } from './clock.js'
import { OUTSIDE } from './movement.js'
import { rel, memoryFactor } from './social.js'

export const OVERWORK_ENERGY = 25

// 같은 활동을 오늘 이미 n번 했으면 점수 × REPEAT_DECAY^n (잠은 제외, 먹기는 약하게).
// 행동마다 repeatDecay 로 바꿀 수 있고, dailyMax 를 넘으면 그날은 후보에서 빠진다.
export const REPEAT_DECAY = 0.45
// 태그별로 덜 줄이는 것: 먹기는 하루 몇 번 해도 자연스럽고, 장난은 모모 성격이라 너무 깎지 않는다
const SOFT_REPEAT = { 먹기: 0.8, 장난: 0.65 }

/** 오늘(게임 날짜) 이 캐릭터가 그 활동을 시작한 횟수 */
export function todayCount(c, id, day) {
  return c.today?.day === day ? c.today.counts[id] ?? 0 : 0
}

export function repeatMul(def, n) {
  if (!n || def.sleep) return 1
  const soft = (def.tags ?? []).map((t) => SOFT_REPEAT[t]).filter((x) => x != null)
  const k = def.repeatDecay ?? (soft.length ? Math.max(...soft) : REPEAT_DECAY)
  return k ** n
}

/** 행동이 회복시키는 욕구들 */
export function restoredNeeds(def) {
  const eff = def.effectsPerMin ?? def.effects ?? {}
  return NEEDS.filter((n) => (eff[n] ?? 0) > 0)
}

/** Σ (1 - 욕구/100)^2, 최소 0.05 */
export function needUrgency(c, def) {
  let s = 0
  for (const n of restoredNeeds(def)) s += (1 - c.needs[n] / 100) ** 2
  return Math.max(0.05, s)
}

/** 1 + Σ(가중치 × (성격값 - 50) / 50), 최소 0.1 */
export function personalityFit(c, traits = {}) {
  let f = 1
  for (const [t, wgt] of Object.entries(traits)) f += wgt * ((c.def.traits[t] - 50) / 50)
  return Math.max(0.1, f)
}

function matchesLike(w, word, tags, place, target) {
  if (tags.includes(word) || word === place) return true
  if (target && (word === target.id || word === target.short)) return true
  return false
}

export function likeMul(w, c, def, dest, target) {
  const tags = def.tags ?? []
  let m = 1
  if ((c.def.likes ?? []).some((x) => matchesLike(w, x, tags, dest, target))) m *= 1.3
  if ((c.def.dislikes ?? []).some((x) => matchesLike(w, x, tags, dest, target))) m *= 0.4
  return m
}

/** 밤잠 시간대인가: 취침 시작 시각 ~ 기상 시작 시각 직전 */
export function isNightFor(def, hour) {
  const r = def.routine
  if (!r?.sleep || !r?.wake) return hour >= 23 || hour < 6
  return hourInRange(hour, [r.sleep[0], (r.wake[0] + 23) % 24])
}

function sleepFactor(c, hour) {
  if (isNightFor(c.def, hour)) return 8
  const s0 = c.def.routine?.sleep?.[0] ?? 23
  if (hour === (s0 + 23) % 24) return 1.2
  return c.needs.기력 < 15 ? 0.6 : 0.01
}

function situation(w, c, def, dest, info) {
  let m = 1
  const mods = def.mods ?? {}
  if (mods.time?.[info.slot] != null) m *= mods.time[info.slot]
  if (mods.weather?.[w.weather.current] != null) m *= mods.weather[w.weather.current]
  if (mods.company && dest && dest !== OUTSIDE) {
    const others = w.occupants(dest, c).length
    const k = others > 0 ? 'withOthers' : 'alone'
    if (mods.company[k] != null) m *= mods.company[k]
  }
  // 루틴: 씻는 시간대 / 훈련 후 씻기
  const wash = c.def.routine?.wash
  if (wash && (def.tags ?? []).includes('씻기')) {
    if (wash.includes(info.slot)) m *= 2
    if (wash.includes('훈련 후') && c.lastTags.some((t) => t === '훈련' || t === '몸 쓰는 일')) m *= 3
  }
  return m
}

export function resolveDest(w, c, place) {
  if (!place) return c.node
  if (place === OUTSIDE) return OUTSIDE
  if (place === '@room') return c.def.room
  if (place === '@here') return c.node
  if (place.startsWith('@target:')) {
    const t = w.chars[place.slice(8)]
    return t && w.isHome(t) ? t.node : null
  }
  if (place === '@overworker') {
    const t = w.list.find((o) => o !== c && w.isOverworking(o))
    return t ? t.node : null
  }
  return place
}

/** 오늘 하기로 마음먹은 일(requiresFlag 행동, 예: 린 편지)이 남아 있는가 */
export function hasPlan(w, o) {
  for (const d of w.actions.values()) {
    if (d.requiresFlag && o.flags?.[d.requiresFlag] === true && (!d.owner || [].concat(d.owner).includes(o.id))) return true
  }
  return false
}

/** 같이 나갈 수 있는 사람인가 (집에 깨어 있고, 끊으면 안 되는 일 중이 아님) */
export function canJoinCrew(w, o, by = null, planned = false) {
  if (!w.isHome(o) || w.isAsleep(o) || o.activity?.kind === 'sleep' || o.activity?.kind === 'approach') return false
  // 조합 외출: 오늘 하기로 마음먹은 일(린 편지 등)이 있는 사람은 끌고 가지 않는다
  if (planned && hasPlan(w, o)) return false
  // 조합 외출은 '같이 가자'고 부르는 것이라 수다·장난 같은 상호작용 중이어도 끊고 온다 (자는 중·살피러 가는 중은 제외)
  if (planned && o.activity?.kind === 'interaction' && o.activity.phase === 'do') return true
  // 방금까지 나가는 사람과 함께 하던 일(같은 틱에 먼저 끝남)은 접고 따라나서도 된다
  return !(o.activity && o.activity.interruptible === false && (!by || o.activity.partner !== by.id))
}

/** crews: [[id, id], [id]] — 이 사람이 시작할 수 있고 나머지가 다 같이 갈 수 있는 조합들 */
export function crewOptions(w, c, def) {
  return (def.crews ?? []).filter((crew) => crew.includes(c.id) && crew.every((id) => id === c.id || canJoinCrew(w, w.chars[id], c, true))
    && staysHome(w, crew))
}

/**
 * 모임(gather)에 올 수 있는 사람들. 집에 깨어 있고, 끊으면 안 되는 일(둘이 하는 활동·외출 준비)이나
 * 낮잠·다른 모임 중이 아닌 사람. 배가 너무 고프거나 지친 사람도 뺀다 (모임 중에 급한 욕구로 끊기지 않게)
 */
export function gatherJoiners(w, host, def) {
  const g = def.gather ?? {}
  return w.list.filter((o) => {
    if (o === host || !canJoinCrew(w, o, host)) return false
    const a = o.activity
    if (a && (a.id === 'nap' || a.kind === 'react' || a.kind === 'check' || a.host || a.backToBed)) return false
    if (o.needs.기력 < 15 || (o.needs.배부름 < 15 && !(g.feeds))) return false
    return (g.chance?.[o.id] ?? g.chance?.default ?? 0.7) > 0
  })
}

/** 이 사람들이 다 나가도 집에 누군가 남는가 (무대가 텅 비지 않게) */
export function staysHome(w, going) {
  return w.list.some((o) => !going.includes(o.id) && w.isHome(o))
}

function actionAvailable(w, c, def, info) {
  if (def.triggerOnly) return false
  if (def.owner && ![].concat(def.owner).includes(c.id)) return false // owner: 'id' 또는 ['id', 'id']
  if (def.crews && !crewOptions(w, c, def).length) return false
  if (def.gather?.min && gatherJoiners(w, c, def).length < def.gather.min) return false
  // 모임·저녁 차리기는 누가 벌써 하고 있으면 또 시작하지 않는다 (둘이 동시에 저녁을 짓지 않게)
  if ((def.gather || def.noDisturb) && w.list.some((o) => o !== c && o.activity?.id === def.id)) return false
  if (def.time && !def.time.includes(info.slot)) return false
  if (def.roomOwnersOnly && c.def.room !== def.place) return false
  if (def.requiresFlag && !c.flags[def.requiresFlag]) return false
  if (def.whenTargetOut && w.isHome(w.chars[def.whenTargetOut])) return false
  if (def.virtual === 'obsession' && !(c.obsession && c.obsession.until > w.time && w.actions.get(c.obsession.id))) return false
  if (def.place === OUTSIDE && w.outsideCount() >= 1) return false
  if (c.cooldowns[def.id] > w.time) return false
  if (def.dailyMax != null && todayCount(c, def.id, info.day) >= def.dailyMax) return false
  return true
}

/** 지금 말 걸 수 있는 상대인가 */
export function reachable(w, t) {
  return w.isHome(t) && !w.isAsleep(t) && t.activity?.kind !== 'approach'
}

function interactionAvailable(w, c, t, def, info, replaced) {
  if (def.triggerOnly) return false
  if (def.time && !def.time.includes(info.slot)) return false
  if (def.pair) {
    const [x, y] = def.pair
    const ordered = c.id === x && t.id === y
    const reverse = c.id === y && t.id === x
    if (!(ordered || (def.pairMode === 'either' && reverse))) return false
  } else if (replaced.has(def.id)) return false
  const rq = def.requires ?? {}
  if (rq.initiatorCarrying && c.carrying !== rq.initiatorCarrying) return false
  if (rq.targetOverworking && !w.isOverworking(t)) return false
  if (rq.targetBusyTag && !(t.activity?.phase === 'do' && (t.activity.tags ?? []).includes(rq.targetBusyTag))) return false
  if (def.sleep && sleepFactor(t, info.hour) < 1) return false
  if (def.outside && w.outsideCount() > 0) return false
  if (t.activity?.noDisturb) return false
  if (c.cooldowns[def.id] > w.time) return false
  // 방금 같이 뭔가 한 짝이면 잠깐은 각자 (어느 쪽이 먼저 걸든)
  if (!def.sleep && (c.cooldowns[`apart:${t.id}`] > w.time || t.cooldowns[`apart:${c.id}`] > w.time)) return false
  if (def.dailyMax != null && Math.max(todayCount(c, def.id, info.day), todayCount(t, def.id, info.day)) >= def.dailyMax) return false
  return true
}

/** 이 둘 사이에서 페어 상호작용이 대체하는 일반 상호작용 id들 */
function replacedFor(w, c, t) {
  const s = new Set()
  for (const def of w.interactions.values()) {
    if (!def.pair || !def.replaces) continue
    const [x, y] = def.pair
    if ((c.id === x && t.id === y) || (def.pairMode === 'either' && c.id === y && t.id === x)) def.replaces.forEach((r) => s.add(r))
  }
  return s
}

export function buildCandidates(w, c, info, critical) {
  const out = []
  for (const def of w.actions.values()) {
    if (!actionAvailable(w, c, def, info)) continue
    const dest = resolveDest(w, c, def.place)
    if (dest == null) continue
    let target = null
    if (def.place === '@overworker') target = w.list.find((o) => o !== c && w.isOverworking(o))
    if (def.requiresOverworker && !target) continue
    out.push({ kind: 'action', def, dest, target })
  }
  for (const t of w.list) {
    if (t === c || !reachable(w, t)) continue
    const replaced = replacedFor(w, c, t)
    for (const def of w.interactions.values()) {
      if (!interactionAvailable(w, c, t, def, info, replaced)) continue
      out.push({ kind: 'interaction', def, dest: t.node, target: t })
    }
  }
  if (!critical) return out
  const filtered = out.filter((cand) => {
    const d = cand.def.virtual === 'obsession' ? w.actions.get(c.obsession.id) : cand.def
    return restoredNeeds(d).includes(critical) || (critical === '기력' && d.sleep)
  })
  return filtered.length ? filtered : out
}

export function scoreCandidate(w, c, cand, info, critical) {
  const def = cand.def.virtual === 'obsession' ? w.actions.get(c.obsession.id) : cand.def
  let score = needUrgency(c, def)
  score *= personalityFit(c, def.traits)
  score *= likeMul(w, c, def, cand.dest, cand.target)
  score *= situation(w, c, def, cand.dest, info)
  if (def.sleep) score *= critical === '기력' ? Math.max(1, sleepFactor(c, info.hour)) : sleepFactor(c, info.hour)
  if (def.weight != null) score *= def.weight
  const ignoreRepeat = w.quirkAny(c, 'ignoreRepeat', cand)
  if (c.history.includes(cand.def.id) && !ignoreRepeat) score *= 0.5
  if (!ignoreRepeat) {
    // 상호작용은 받는 쪽 횟수도 센다 (모모가 산크레드한테 하루 다섯 번 장난치는 것 방지)
    const n = Math.max(todayCount(c, cand.def.id, info.day), cand.kind === 'interaction' ? todayCount(cand.target, cand.def.id, info.day) : 0)
    score *= repeatMul(def, n)
  }
  if (cand.kind === 'interaction') {
    const t = cand.target
    const r = rel(w, c, t)
    score *= (0.4 + c.def.traits.사교성 / 100) * (1 + r.affection / 150) * (r.initiateMul ?? 1)
    score *= memoryFactor(w, c, t.id)
    if (t.activity && t.activity.interruptible === false) score *= 0.3
  }
  if (def.requiresFlag) score *= 3 // 오늘 하기로 마음먹은 일
  score *= w.rng.float(0.85, 1.15)
  score *= w.quirkMul(c, 'scoreMul', cand)
  return Math.max(0, score)
}

/** 상위 3개 중 점수 비례로 뽑는다 */
export function chooseNext(w, c, info, critical) {
  const cands = buildCandidates(w, c, info, critical)
  const scored = []
  for (const cand of cands) {
    const s = scoreCandidate(w, c, cand, info, critical)
    if (s > 0) scored.push({ cand, s })
  }
  if (!scored.length) return null
  scored.sort((a, b) => b.s - a.s)
  const top = scored.slice(0, 3)
  return w.rng.weighted(top, (x) => x.s).cand
}
