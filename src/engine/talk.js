// 여러 턴 대화 · 일화(기억에 남는 일).
//
// 일화(episode): 집에서 있었던 일을 누가 알고 있는지와 함께 며칠 기억한다.
//   { id, kind, who: [캐릭터 id], item, label, tick, knownBy: [id], usedBy: [id] }
//   대화가 일화를 꺼내면(recall) 말한 사람(a)의 usedBy 에 들어가서 같은 사람이 같은 일을 또 꺼내지 않는다.
//
// 대화(conversation, data/conversations.json): 상호작용이 시작될 때 조건이 맞으면
//   한 줄짜리 대사 대신 a → b → a … 순서로 몇 분에 걸쳐 주고받는다.
//   문장은 lines.json 의 "conv_<대화id>_<n>" 키 (n = 1부터, 말하는 캐릭터별) — 노션 대사 DB 로 고칠 수 있다.
//
// 특별한 순간(일화를 꺼내는 대화): w.onSpecial(요청) 이 true 를 돌려주면 대화를 잠깐 멈춰 두고 AI 대사를 기다린다.
//   w.resolveSpecial(id, turns) 로 대사가 오면 그걸 말하고, null 이 오거나 SPECIAL_WAIT 분이 지나면 정해 둔 대사로 간다.
//   엔진은 네트워크를 모른다. 요청·응답은 App.vue(src/game/specialLines.js)가 맡는다.
import { moodOf } from './needs.js'
import { MIN_PER_DAY, timeInfo } from './clock.js'
import { rel, relationLabel } from './social.js'

export const EPISODE_KINDS = ['fight', 'great', 'gift', 'refused', 'fall', 'event', 'outing', 'made', 'letter', 'gather']
export const EPISODE_MAX_AGE = 2 * MIN_PER_DAY
const EPISODE_CAP = 40
export const TURN_GAP = 3 // 턴 사이 게임 분 (1x 에서 3초 — 말풍선이 읽힐 만큼)
export const DEFAULT_CHANCE = 0.5 // 조건이 맞는 일반 대화가 실제로 나올 확률
export const RECALL_CHANCE = 0.85 // 일화를 꺼내는 대화가 나올 확률
export const DEFAULT_COOLDOWN = 360 // 같은 사람이 같은 대화를 다시 꺼내기까지 (게임 분)
export const SPECIAL_WAIT = 8 // 특별한 순간: AI 대사를 기다리는 최대 게임 분. 넘기면 정해 둔 대사로 간다
export const SPECIAL_MAX_TURNS = 4
export const SPECIAL_MAX_CHARS = 60

export const convKey = (id, n) => `conv_${id}_${n}`

export function conversationsOf(data) {
  const c = data.conversations
  if (!c) return { chance: DEFAULT_CHANCE, list: [] }
  if (Array.isArray(c)) return { chance: DEFAULT_CHANCE, list: c }
  return { chance: c.chance ?? DEFAULT_CHANCE, list: c.conversations ?? [] }
}

/** 대화 정의에서 a/b 자리에 올 수 있는 캐릭터 */
export function rolesOf(conv, ids) {
  return { a: conv.a ?? ids, b: conv.b ?? ids }
}

// ─── 일화 ───

export function recordEpisode(w, kind, who, { item = null, label = null, gift = null, knownBy = null } = {}) {
  w.episodes = (w.episodes ?? []).filter((e) => w.time - e.tick <= EPISODE_MAX_AGE)
  const ids = who.map((c) => c.id ?? c)
  const ep = { id: ++w.seq, kind, who: ids, item, label, ...(gift ? { gift } : {}), tick: w.time, knownBy: [...new Set([...ids, ...(knownBy ?? []).map((c) => c.id ?? c)])], usedBy: [] }
  w.episodes.push(ep)
  if (w.episodes.length > EPISODE_CAP) w.episodes.splice(0, w.episodes.length - EPISODE_CAP)
  return ep
}

/** 같은 방에 깨어 있는 사람들 (일화를 보고 들은 사람) */
export function witnesses(w, ...chars) {
  const nodes = new Set(chars.map((c) => c.node))
  return w.list.filter((o) => nodes.has(o.node) && w.isHome(o) && !w.isAsleep(o))
}

/** 집에 깨어 있는 사람 전부 (쿵 소리, 사건 등) */
export function everyoneHome(w) {
  return w.list.filter((o) => w.isHome(o) && !w.isAsleep(o))
}

function findEpisode(w, recall, a, b) {
  const roles = { a, b }
  const need = (recall.involves ?? []).map((r) => roles[r]?.id).filter(Boolean)
  const knowers = recall.knownBy === 'any' ? [] : recall.knownBy === 'both' ? [a, b] : [roles[recall.knownBy ?? 'a']]
  const maxAge = recall.withinMinutes ?? EPISODE_MAX_AGE
  const pool = (w.episodes ?? []).filter((e) =>
    e.kind === recall.kind &&
    w.time - e.tick <= maxAge &&
    (!recall.item || e.item === recall.item) &&
    (recall.ordered ? need.every((id, i) => e.who[i] === id) : need.every((id) => e.who.includes(id))) &&
    (!recall.only || e.who.length === need.length) &&
    knowers.every((k) => e.knownBy.includes(k.id)) &&
    !e.usedBy.includes(a.id),
  )
  return pool.length ? pool[pool.length - 1] : null // 가장 최근 일
}

// ─── 대화 고르기 ───

function inList(list, v) {
  return !list || list.includes(v)
}

/** 대화 정의의 a/b 를 이번 두 사람에 맞춘다. 안 맞으면 null */
function castRoles(conv, initiator, target) {
  const okA = (c) => !conv.a || conv.a.includes(c.id)
  const okB = (c) => !conv.b || conv.b.includes(c.id)
  if (okA(initiator) && okB(target)) return { a: initiator, b: target }
  if (conv.either && okA(target) && okB(initiator)) return { a: target, b: initiator }
  return null
}

function whenOk(w, when = {}, a, b, slot) {
  if (!inList(when.time, slot)) return false
  if (!inList(when.weather, w.weather.current)) return false
  const r = rel(w, a, b)
  if (when.affectionMin != null && r.affection < when.affectionMin) return false
  if (when.affectionMax != null && r.affection > when.affectionMax) return false
  if (when.relation && !when.relation.includes(relationLabel(r))) return false
  if (when.mood?.a && !when.mood.a.includes(moodOf(a, w.time).label)) return false
  if (when.mood?.b && !when.mood.b.includes(moodOf(b, w.time).label)) return false
  if (when.outfitMin != null && a.outfit < when.outfitMin && b.outfit < when.outfitMin) return false
  return true
}

/**
 * 상호작용 하나에 맞는 대화를 고른다 → { conv, a, b, episode } | null
 * outcome: 'great' 은 'good' 으로도 맞는다.
 */
export function pickConversation(w, initiator, target, idef, outcome, slot) {
  const { chance, list } = conversationsOf(w.data)
  const recall = []
  const plain = []
  for (const conv of list) {
    if (conv.interactions && !conv.interactions.includes(idef.id)) continue
    const outs = conv.outcomes ?? ['good', 'great']
    if (!outs.includes(outcome) && !(outcome === 'great' && outs.includes('good'))) continue
    const cast = castRoles(conv, initiator, target)
    if (!cast) continue
    if (!whenOk(w, conv.when, cast.a, cast.b, slot)) continue
    if ((w.talkCooldowns?.[`${conv.id}:${cast.a.id}`] ?? -Infinity) > w.time) continue
    let episode = null
    if (conv.recall) {
      episode = findEpisode(w, conv.recall, cast.a, cast.b)
      if (!episode) continue
    }
    ;(episode ? recall : plain).push({ conv, ...cast, episode })
  }
  if (recall.length && w.rng.chance(RECALL_CHANCE)) return w.rng.weighted(recall, (x) => x.conv.weight ?? 1)
  // 대화마다 chance 로 따로 정할 수 있다 (예: 테이·키체 대화는 더 자주). 후보 중 가장 높은 것을 쓴다
  const p = Math.max(...plain.map((x) => x.conv.chance ?? chance))
  if (plain.length && w.rng.chance(p)) return w.rng.weighted(plain, (x) => x.conv.weight ?? 1)
  return null
}

// ─── 대화 진행 ───

/** 일화를 꺼내는 대화가 특별한 순간. 대화 정의에 special: false 면 뺀다 */
// 짝마다 AI 대사를 부르는 확률. 마가 정한 순서: 테이·키체 > 모모·산크레드 > 키체·모모 > 테이·모모 > 키체·산크레드 > 테이·산크레드
//   recall: 일화를 꺼내는 대화가 AI 로 갈 확률 (기본 1), plain: 평범한 대화가 AI 로 갈 확률 (기본 0)
//   대화가 나오는 횟수 자체가 짝마다 달라서 (테이·키체는 많고 키체·산크레드는 적다) 확률로 순서를 맞춘다.
export const AI_PAIRS = {
  'khice+tei': { plain: 0.45 },
  'momo+thancred': { recall: 0.8 },
  'khice+momo': { plain: 0.55 },
  'momo+tei': { recall: 0.9 },
  'khice+thancred': { recall: 0.8 },
  'tei+thancred': { recall: 0.45 },
}
const pairKey = (a, b) => [a, b].sort().join('+')

/**
 * AI 대사를 부를 순간인가. 일화를 꺼내는 대화는 기본적으로 늘, 평범한 대화는 AI_PAIRS 에 있는 짝만.
 * roll: 0~99 (대화마다 이미 뽑아 둔 variant). 새로 난수를 뽑지 않아서 AI 를 켜고 끄든 시뮬레이션은 같다.
 */
export function isSpecial({ conv, episode, a, b }, roll = 0) {
  if (conv.special === false) return false
  const pair = (a && b && AI_PAIRS[pairKey(a.id, b.id)]) || {}
  const p = episode ? pair.recall ?? 1 : pair.plain ?? 0
  return roll < Math.round(p * 100)
}

/** AI 대사 요청에 담는 것: 누가, 무슨 일을, 어떤 분위기에서. 문장(프롬프트)은 서버가 만든다 */
export function specialRequest(w, { conv, a, b, episode }, slot) {
  return {
    conv: conv.id,
    a: a.id,
    b: b.id,
    episode: episode ? { kind: episode.kind, item: episode.item ?? null, ...(episode.gift ? { gift: episode.gift } : {}) } : null,
    slot: slot ?? null,
    weather: w.weather?.current ?? null,
    relation: relationLabel(rel(w, a, b)),
    mood: { a: moodOf(a, w.time).label, b: moodOf(b, w.time).label },
  }
}

/** AI 가 준 턴을 믿을 수 있는 모양으로 다듬는다. 못 쓰면 null */
export function cleanTurns(turns) {
  if (!Array.isArray(turns)) return null
  const out = []
  for (const t of turns.slice(0, SPECIAL_MAX_TURNS)) {
    if (!t || (t.speaker !== 'a' && t.speaker !== 'b')) return null
    const text = String(t.text ?? '').replace(/\s+/g, ' ').trim().slice(0, SPECIAL_MAX_CHARS)
    if (!text) return null
    out.push({ who: t.speaker, text })
  }
  return out.length >= 2 ? out : null
}

export function startConversation(w, { conv, a, b, episode }, { slot = null } = {}) {
  if (episode) episode.usedBy.push(a.id)
  ;(w.talkCooldowns ??= {})[`${conv.id}:${a.id}`] = w.time + (conv.cooldown ?? DEFAULT_COOLDOWN)
  w.stats.conversations ??= {}
  w.stats.conversations[conv.id] = (w.stats.conversations[conv.id] ?? 0) + 1
  const turns = conv.turns.map((who, i) => ({ who, key: convKey(conv.id, i + 1), at: w.time + i * TURN_GAP }))
  // 한 대화 안에서는 각 턴의 같은 번째 문장끼리 이어지게 쓴다 (턴마다 문장이 2개면 1번끼리, 2번끼리)
  const talk = { conv: conv.id, a: a.id, b: b.id, item: episode?.label ?? episode?.item ?? null, variant: w.rng.int(0, 99), turns }
  if (w.onSpecial && isSpecial({ conv, episode, a, b }, talk.variant)) {
    const id = ++w.seq
    let wants = false
    try { wants = w.onSpecial({ id, ...specialRequest(w, { conv, a, b, episode }, slot) }) === true } catch { wants = false }
    if (wants) { talk.special = id; talk.holdUntil = w.time + SPECIAL_WAIT }
  }
  ;(w.talks ??= []).push(talk)
  stepTalks(w) // 첫 턴은 바로
  return talk
}

/** 기다리던 대화를 지금부터 다시 굴린다 (턴 간격은 그대로) */
function release(w, talk, turns = talk.turns) {
  delete talk.holdUntil
  talk.turns = turns.map((t, i) => ({ ...t, at: w.time + i * TURN_GAP }))
}

/**
 * AI 대사가 도착했다. turns = [{ speaker: 'a'|'b', text }] 또는 null(실패 → 정해 둔 대사).
 * 이미 늦었거나 대화가 끝났으면 false.
 */
export function resolveSpecial(w, id, turns) {
  const talk = (w.talks ?? []).find((t) => t.special === id && t.holdUntil != null)
  if (!talk) return false
  const clean = cleanTurns(turns)
  if (clean) {
    release(w, talk, clean)
    talk.ai = true
    w.stats.aiTalks = (w.stats.aiTalks ?? 0) + 1
  } else release(w, talk)
  stepTalks(w)
  return !!clean
}

// ─── 지나간 AI 대화 모음 ───
// AI 대사는 그 순간에만 나오고 로그에서도 밀려나서, 실제로 말한 줄만 따로 모아 둔다 (기록 → 'AI 대화' 탭).
export const AI_ARCHIVE_MAX = 300

/** AI 대화의 한 줄을 모음에 적는다. 대화의 첫 줄이면 새 묶음을 연다 */
export function archiveLine(w, talk, sp, speech) {
  if (!speech) return
  const list = (w.aiTalks ??= [])
  let rec = talk.archive != null ? list.find((r) => r.id === talk.archive) : null
  if (!rec) {
    const info = timeInfo(w.time)
    rec = { id: (list[list.length - 1]?.id ?? 0) + 1, day: info.day, hhmm: info.hhmm, a: talk.a, b: talk.b, topic: talk.item ?? null, conv: talk.conv, lines: [] }
    talk.archive = rec.id
    list.push(rec)
    if (list.length > AI_ARCHIVE_MAX) list.splice(0, list.length - AI_ARCHIVE_MAX)
  }
  rec.lines.push({ who: sp.id, text: speech.text, style: speech.style })
}

/**
 * 모음이 생기기 전 세이브: 남아 있는 로그의 AI 대사로 되살린다.
 * 같은 두 사람이 TURN_GAP*3 분 안에 이어 말한 AI 대사를 한 대화로 본다.
 */
export function rebuildAiTalks(logs = []) {
  const out = []
  let cur = null
  for (const e of logs) {
    const s = e.speech
    if (!s?.ai) continue
    const pair = cur && (cur.b == null || cur.a === s.speaker || cur.b === s.speaker)
    if (!cur || !pair || e.tick - cur.lastTick > TURN_GAP * 3) {
      cur = { id: out.length + 1, day: e.day, hhmm: e.hhmm, a: s.speaker, b: null, topic: null, conv: null, lines: [], lastTick: e.tick }
      out.push(cur)
    } else if (cur.b == null && s.speaker !== cur.a) cur.b = s.speaker
    cur.lines.push({ who: s.speaker, text: s.text, style: s.style })
    cur.lastTick = e.tick
  }
  return out.filter((t) => t.b != null).map(({ lastTick, ...t }) => t)
}

/** 매 틱: 차례가 된 턴을 말한다. 한쪽이 자리를 뜨거나 잠들면 대화는 거기서 끝 */
export function stepTalks(w) {
  if (!w.talks?.length) return
  for (const talk of w.talks) {
    const a = w.chars[talk.a]
    const b = w.chars[talk.b]
    // 같이 하는 중이면(함께 걸어가는 중 포함) 계속, 아니면 같은 방에 있어야 한다
    const together = a && b && ((a.activity?.partner === b.id && b.activity?.partner === a.id) || a.node === b.node)
    const apart = !together || w.isAsleep(a) || w.isAsleep(b)
    if (apart) { talk.turns = []; continue }
    if (talk.holdUntil != null) {
      if (w.time < talk.holdUntil) continue // AI 대사를 기다리는 중
      release(w, talk) // 안 왔다 → 정해 둔 대사
    }
    while (talk.turns.length && talk.turns[0].at <= w.time) {
      const t = talk.turns.shift()
      const [sp, to] = t.who === 'a' ? [a, b] : [b, a]
      if (t.text != null) {
        const speech = w.speak(sp, t.text, { raw: true, ai: true })
        archiveLine(w, talk, sp, speech)
      }
      else w.say(sp, t.key, { target: to.short, _to: to.id, item: talk.item ?? '' }, 1, { raw: true, variant: talk.variant })
    }
  }
  w.talks = w.talks.filter((t) => t.turns.length)
}
