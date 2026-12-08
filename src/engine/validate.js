// 데이터 검증기. 잘못된 키, 없는 장소 참조, 범위를 벗어난 수치를 한국어로 알려준다.
// validateData(data) → { errors: string[], warnings: string[] }
import { NEEDS, TRAITS, MOODS } from './needs.js'
import { SLOTS, WEATHERS } from './clock.js'
import { SEASONS, HOLIDAYS, DECOR_KINDS } from './season.js'
import { EMOTE_KINDS } from './emotes.js'
import { QUIRK_IDS } from './quirks/index.js'
import { eventList } from './events.js'
import { collectLineKeys } from './lineKeys.js'
import { fixJosa } from './lines.js'
import { conversationsOf, EPISODE_KINDS } from './talk.js'

const KEYS = {
  character: ['id', 'name', 'short', 'nameEn', 'realName', 'gender', 'room', 'traits', 'needRates', 'likes', 'dislikes', 'routine', 'quirks', 'signature', 'neverDo', 'nicknames'],
  routine: ['wake', 'sleep', 'wash'],
  relation: ['from', 'to', 'affection', 'familiarity', 'label', 'initiateMul', 'followOutChance', 'inviteOutChance', 'acceptInviteChance', 'apartMinutes'],
  pairOverride: ['pair', 'compat'],
  action: ['id', 'label', 'place', 'object', 'duration', 'effects', 'effectsPerMin', 'traits', 'tags', 'time', 'mods', 'interruptible', 'owner',
    'lines', 'log', 'icon', 'sleep', 'multiDay', 'progressGoal', 'crafts', 'roomOwnersOnly', 'returnLines', 'returnItem', 'virtual', 'requiresFlag',
    'requiresOverworker', 'whenTargetOut', 'listenerEffects', 'weight', 'cooldown', 'triggerOnly', 'episode', 'spot',
    'afterReturn', 'afterReturnChance', 'returnLinesMiss', 'placesDecor', 'nightWake', 'crews', 'gather', 'then', 'noDisturb', 'dailyMax', 'repeatDecay'],
  conversation: ['id', 'label', 'interactions', 'outcomes', 'a', 'b', 'either', 'chance', 'when', 'recall', 'turns', 'weight', 'cooldown', 'special', 'note'],
  when: ['time', 'weather', 'affectionMin', 'affectionMax', 'relation', 'mood', 'outfitMin'],
  recall: ['kind', 'involves', 'knownBy', 'item', 'only', 'ordered', 'withinMinutes'],
  interaction: ['id', 'label', 'duration', 'base', 'effects', 'traits', 'tags', 'pair', 'pairMode', 'lines', 'log', 'icon', 'place', 'object',
    'time', 'requires', 'consumesCarrying', 'weight', 'cooldown', 'sleep', 'outside', 'fixedOutcome', 'replaces', 'triggerOnly', 'note', 'listenerEffects', 'forceAccept', 'joinChance', 'spot', 'targetJosa', 'mods', 'dailyMax', 'repeatDecay'],
  event: ['id', 'label', 'weight', 'time', 'weather', 'place', 'object', 'react', 'lines', 'log', 'icon', 'season', 'holiday', 'snowGround', 'decor', 'needsDecor'],
  react: ['traits', 'max', 'effects', 'duration', 'tags', 'lines', 'emote'],
  room: ['id', 'label', 'floor', 'objects'],
  spot: ['id', 'label', 'default', 'note'],
  npc: ['id', 'name', 'short', 'spots', 'chance', 'look', 'note'],
  look: ['size', 'hair', 'ears', 'color'],
  note: ['id', 'from', 'to', 'text', 'weight'],
  mods: ['time', 'weather', 'company'],
  requires: ['initiatorCarrying', 'targetOverworking', 'targetBusyTag'],
}
const OUTCOMES = ['good', 'great', 'awkward', 'fight']
const LINE_SLOTS = ['start', 'good', 'awkward', 'fight', 'refuse', 'return']

export function validateData(data) {
  const errors = []
  const warnings = []
  const err = (m) => errors.push(fixJosa(m))
  const warn = (m) => warnings.push(fixJosa(m))
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)

  const checkKeys = (obj, allowed, where) => {
    if (!isObj(obj)) return err(`${where}: 객체여야 합니다`)
    for (const k of Object.keys(obj)) if (!allowed.includes(k)) err(`${where}: 알 수 없는 키 "${k}" (허용: ${allowed.join(', ')})`)
  }
  const checkNum = (v, lo, hi, where) => {
    if (typeof v !== 'number' || Number.isNaN(v)) return err(`${where}: 숫자여야 합니다 (받은 값: ${JSON.stringify(v)})`)
    if (v < lo || v > hi) err(`${where}: ${lo}~${hi} 범위를 벗어났습니다 (값: ${v})`)
  }
  const checkRange = (v, lo, hi, where) => {
    if (!Array.isArray(v) || v.length !== 2) return err(`${where}: [최소, 최대] 두 숫자 배열이어야 합니다`)
    checkNum(v[0], lo, hi, `${where}[0]`)
    checkNum(v[1], lo, hi, `${where}[1]`)
    if (v[0] > v[1]) err(`${where}: 최소(${v[0]})가 최대(${v[1]})보다 큽니다`)
  }
  const checkNeedMap = (m, where, lo = -100, hi = 100) => {
    if (m == null) return
    if (!isObj(m)) return err(`${where}: 객체여야 합니다`)
    for (const [k, v] of Object.entries(m)) {
      if (!NEEDS.includes(k)) err(`${where}: 없는 욕구 "${k}" (가능: ${NEEDS.join(', ')})`)
      checkNum(v, lo, hi, `${where}.${k}`)
    }
  }
  const checkTraitWeights = (m, where) => {
    if (m == null) return
    if (!isObj(m)) return err(`${where}: 객체여야 합니다`)
    for (const [k, v] of Object.entries(m)) {
      if (!TRAITS.includes(k)) err(`${where}: 없는 성격 축 "${k}" (가능: ${TRAITS.join(', ')})`)
      checkNum(v, -2, 2, `${where}.${k}`)
    }
  }
  const checkSlots = (arr, where) => {
    if (arr == null) return
    if (!Array.isArray(arr)) return err(`${where}: 배열이어야 합니다`)
    for (const s of arr) if (!SLOTS.includes(s)) err(`${where}: 없는 시간대 "${s}" (가능: ${SLOTS.join(', ')})`)
  }

  for (const name of ['characters', 'actions', 'interactions', 'places', 'events', 'lines']) {
    if (data?.[name] == null) err(`${name}.json 이 없습니다`)
  }
  if (errors.length) return { errors, warnings }

  // ── places ──
  const rooms = new Map()
  for (const [i, r] of (data.places.rooms ?? []).entries()) {
    const where = `places.json rooms[${i}]${r?.id ? ` (${r.id})` : ''}`
    checkKeys(r, KEYS.room, where)
    if (rooms.has(r.id)) err(`${where}: id 중복`)
    rooms.set(r.id, r)
    if (!Array.isArray(r.objects)) err(`${where}: objects 는 배열이어야 합니다`)
  }
  const nodes = new Set(rooms.keys())
  for (const [i, l] of (data.places.links ?? []).entries()) {
    if (!Array.isArray(l) || (l.length !== 2 && l.length !== 3)) { err(`places.json links[${i}]: [A, B] 또는 [A, B, 걷는 분] 형태여야 합니다`); continue }
    if (l.length === 3 && !(Number.isInteger(l[2]) && l[2] > 0)) err(`places.json links[${i}]: 걷는 분(세 번째 값)은 1 이상의 정수여야 합니다`)
    nodes.add(l[0]); nodes.add(l[1])
  }
  for (const r of rooms.keys()) {
    if (!(data.places.links ?? []).some((l) => l.includes(r))) err(`places.json: 방 "${r}"이(가) 어디와도 연결되어 있지 않습니다`)
  }
  if (!rooms.has('entrance')) err('places.json: 외출에 필요한 "entrance" 방이 없습니다')
  // 바깥 장소
  const spotIds = new Set()
  for (const [i, sp] of (data.places.spots ?? []).entries()) {
    const where = `places.json spots[${i}]${sp?.id ? ` (${sp.id})` : ''}`
    checkKeys(sp, KEYS.spot, where)
    if (!sp.id || !/^[a-z0-9_]+$/.test(sp.id)) err(`${where}: id 는 영문 소문자·숫자·_ 만`)
    if (sp.id === 'home') err(`${where}: "home" 은 집을 뜻해서 쓸 수 없습니다`)
    if (spotIds.has(sp.id)) err(`${where}: id 중복`)
    spotIds.add(sp.id)
  }
  // 바깥 인물 (FF14 인물, 실루엣으로만)
  const npcIds = new Set()
  for (const [i, n] of (data.places.npcs ?? []).entries()) {
    const where = `places.json npcs[${i}]${n?.id ? ` (${n.id})` : ''}`
    checkKeys(n, KEYS.npc, where)
    if (!n.id || !/^[a-z0-9_]+$/.test(n.id)) err(`${where}: id 는 영문 소문자·숫자·_ 만`)
    if (npcIds.has(n.id)) err(`${where}: id 중복`)
    npcIds.add(n.id)
    if (!n.short) err(`${where}: short (부르는 이름) 이 필요합니다`)
    if (n.spots !== 'any') {
      if (!Array.isArray(n.spots) || !n.spots.length) err(`${where}: spots 는 장소 id 목록이나 "any"`)
      else for (const id of n.spots) if (!spotIds.has(id)) err(`${where}.spots: places.json spots 에 없는 장소 "${id}"`)
    }
    if (n.chance != null && !(n.chance > 0 && n.chance <= 1)) err(`${where}: chance 는 0 초과 1 이하`)
    if (n.look) checkKeys(n.look, KEYS.look, `${where}.look`)
  }
  // 혈맹 쪽지 (notes.json, 없어도 된다)
  if (data.notes) {
    const charIdsAll = new Set((data.characters.characters ?? []).map((c) => c.id))
    const noteIds = new Set()
    const pair = (v, where) => (!Array.isArray(v) || v.length !== 2 || !(v[0] <= v[1])) && err(`${where}: [최소, 최대] 형태여야 합니다`)
    if (data.notes.everyDays) pair(data.notes.everyDays, 'notes.json everyDays')
    if (data.notes.hours) pair(data.notes.hours, 'notes.json hours')
    for (const [i, n] of (data.notes.notes ?? []).entries()) {
      const where = `notes.json notes[${i}]${n?.id ? ` (${n.id})` : ''}`
      checkKeys(n, KEYS.note, where)
      if (!n.id || noteIds.has(n.id)) err(`${where}: id 가 없거나 중복`)
      noteIds.add(n.id)
      if (!npcIds.has(n.from)) err(`${where}: from "${n.from}"이(가) places.json npcs 에 없습니다`)
      if (n.to !== 'all' && !charIdsAll.has(n.to)) err(`${where}: to 는 캐릭터 id 또는 "all"`)
      if (typeof n.text !== 'string' || !n.text.trim()) err(`${where}: text 가 비었습니다`)
    }
  }
  const checkSpot = (v, where) => {
    if (v == null) return
    for (const id of Array.isArray(v) ? v : [v]) if (!spotIds.has(id)) err(`${where}.spot: places.json spots 에 없는 장소 "${id}"`)
  }
  const roomHasObject = (room, obj) => (rooms.get(room)?.objects ?? []).some((o) => o === obj || o.startsWith(obj))

  // ── characters ──
  const chars = data.characters.characters ?? []
  const charIds = new Set()
  const allTags = new Set()
  data.actions.forEach((a) => (a.tags ?? []).forEach((t) => allTags.add(t)))
  data.interactions.forEach((a) => (a.tags ?? []).forEach((t) => allTags.add(t)))
  for (const [i, c] of chars.entries()) {
    const where = `characters.json characters[${i}]${c?.id ? ` (${c.id})` : ''}`
    checkKeys(c, KEYS.character, where)
    if (charIds.has(c.id)) err(`${where}: id 중복`)
    charIds.add(c.id)
    if (!rooms.has(c.room)) err(`${where}: room "${c.room}"이(가) places.json 에 없습니다`)
    if (!isObj(c.traits)) err(`${where}: traits 가 없습니다`)
    else for (const t of TRAITS) {
      if (!(t in c.traits)) err(`${where}: 성격 축 "${t}"이(가) 빠졌습니다`)
      else checkNum(c.traits[t], 0, 100, `${where}.traits.${t}`)
    }
    for (const k of Object.keys(c.traits ?? {})) if (!TRAITS.includes(k)) err(`${where}: 없는 성격 축 "${k}"`)
    checkNeedMap(c.needRates, `${where}.needRates`, 0, 5)
    if (c.routine) {
      checkKeys(c.routine, KEYS.routine, `${where}.routine`)
      if (c.routine.wake) checkRange(c.routine.wake, 0, 23, `${where}.routine.wake`)
      if (c.routine.sleep && (!Array.isArray(c.routine.sleep) || c.routine.sleep.length !== 2)) err(`${where}.routine.sleep: [시작, 끝] 두 숫자여야 합니다`)
      for (const v of c.routine.sleep ?? []) checkNum(v, 0, 23, `${where}.routine.sleep`)
      for (const v of c.routine.wash ?? []) if (!SLOTS.includes(v) && v !== '훈련 후') err(`${where}.routine.wash: "${v}"은(는) 시간대나 "훈련 후"여야 합니다`)
    }
    for (const [j, q] of (c.quirks ?? []).entries()) {
      if (!QUIRK_IDS.includes(q.id)) err(`${where}.quirks[${j}]: 엔진에 없는 특성 "${q.id}" (src/engine/quirks/index.js 에 규칙을 추가하세요)`)
    }
  }
  for (const c of chars) {
    const others = chars.filter((o) => o !== c).flatMap((o) => [o.id, o.short ?? o.name])
    for (const word of [...(c.likes ?? []), ...(c.dislikes ?? [])]) {
      if (!allTags.has(word) && !rooms.has(word) && !others.includes(word)) {
        warn(`characters.json (${c.id}): 취향 "${word}"와(과) 맞는 행동 태그·장소·캐릭터가 없어 효과가 없습니다`)
      }
    }
    for (const nd of c.neverDo ?? []) if (nd.target && !charIds.has(nd.target)) err(`characters.json (${c.id}).neverDo: 없는 캐릭터 "${nd.target}"`)
    if (c.nicknames != null) {
      if (!isObj(c.nicknames)) err(`characters.json (${c.id}).nicknames: { 캐릭터id: [별명...] } 형태여야 합니다`)
      else for (const [to, arr] of Object.entries(c.nicknames)) {
        if (!charIds.has(to) || to === c.id) err(`characters.json (${c.id}).nicknames: "${to}"은(는) 다른 캐릭터 id 여야 합니다`)
        if (!Array.isArray(arr) || arr.some((x) => typeof x !== 'string' || !x)) err(`characters.json (${c.id}).nicknames.${to}: 별명 문자열 배열이어야 합니다`)
      }
    }
  }
  for (const [i, r] of (data.characters.relations ?? []).entries()) {
    const where = `characters.json relations[${i}]`
    checkKeys(r, KEYS.relation, where)
    if (r.followOutChance != null) checkNum(r.followOutChance, 0, 1, `${where}.followOutChance`)
    if (!charIds.has(r.from)) err(`${where}: from "${r.from}"은(는) 없는 캐릭터입니다`)
    if (!charIds.has(r.to)) err(`${where}: to "${r.to}"은(는) 없는 캐릭터입니다`)
    if (r.affection != null) checkNum(r.affection, -100, 100, `${where}.affection`)
    if (r.familiarity != null) checkNum(r.familiarity, 0, 100, `${where}.familiarity`)
  }
  for (const [i, o] of (data.characters.pairOverrides ?? []).entries()) {
    const where = `characters.json pairOverrides[${i}]`
    checkKeys(o, KEYS.pairOverride, where)
    for (const id of o.pair ?? []) if (!charIds.has(id)) err(`${where}: 없는 캐릭터 "${id}"`)
    checkNum(o.compat, 0, 3, `${where}.compat`)
  }

  // ── actions ──
  const actionIds = new Set()
  for (const [i, a] of data.actions.entries()) {
    const where = `actions.json [${i}]${a?.id ? ` (${a.id})` : ''}`
    checkKeys(a, KEYS.action, where)
    checkSpot(a.spot, where)
    if (a.spot != null && a.place !== 'outside') err(`${where}: spot 은 place 가 "outside" 인 행동에만`)
    if (actionIds.has(a.id)) err(`${where}: id 중복`)
    actionIds.add(a.id)
    if (!a.label) err(`${where}: label 이 없습니다`)
    if (a.duration !== 'routine') checkRange(a.duration, 1, 1440, `${where}.duration`)
    checkNeedMap(a.effects, `${where}.effects`)
    checkNeedMap(a.effectsPerMin, `${where}.effectsPerMin`, -5, 5)
    checkNeedMap(a.listenerEffects, `${where}.listenerEffects`)
    checkTraitWeights(a.traits, `${where}.traits`)
    checkSlots(a.time, `${where}.time`)
    for (const o of a.owner == null ? [] : [].concat(a.owner)) if (!charIds.has(o)) err(`${where}: owner "${o}"은(는) 없는 캐릭터입니다`)
    if (a.crews != null) {
      if (a.place !== 'outside' || !Array.isArray(a.crews) || !a.crews.every((cr) => Array.isArray(cr) && cr.length)) err(`${where}.crews: 외출 행동에만, [[id, id], [id]] 형태`)
      else for (const id of a.crews.flat()) if (!charIds.has(id)) err(`${where}.crews: 없는 캐릭터 "${id}"`)
    }
    if (a.gather != null) {
      const j = data.actions.find((x) => x.id === a.gather.join)
      if (!j?.triggerOnly) err(`${where}.gather.join "${a.gather.join}"은(는) triggerOnly 행동이어야 합니다`)
      for (const [k, v] of Object.entries(a.gather.chance ?? {})) {
        if (k !== 'default' && !charIds.has(k)) err(`${where}.gather.chance: 없는 캐릭터 "${k}"`)
        if (typeof v !== 'number' || v < 0 || v > 1) err(`${where}.gather.chance.${k}: 0~1`)
      }
    }
    if (a.then != null) {
      if (!data.actions.some((x) => x.id === a.then.id && x.triggerOnly)) err(`${where}.then "${a.then.id}"은(는) triggerOnly 행동이어야 합니다`)
      checkSlots(a.then.time, `${where}.then.time`)
    }
    if (a.afterReturn != null && !data.actions.some((x) => x.id === a.afterReturn && x.triggerOnly)) err(`${where}: afterReturn "${a.afterReturn}"은(는) triggerOnly 행동이어야 합니다`)
    if (a.whenTargetOut && !charIds.has(a.whenTargetOut)) err(`${where}: whenTargetOut "${a.whenTargetOut}"은(는) 없는 캐릭터입니다`)
    if (a.mods) {
      checkKeys(a.mods, KEYS.mods, `${where}.mods`)
      checkSlots(Object.keys(a.mods.time ?? {}), `${where}.mods.time`)
      for (const wk of Object.keys(a.mods.weather ?? {})) if (!WEATHERS.includes(wk)) err(`${where}.mods.weather: 없는 날씨 "${wk}"`)
      for (const ck of Object.keys(a.mods.company ?? {})) if (!['alone', 'withOthers'].includes(ck)) err(`${where}.mods.company: "${ck}"은(는) alone / withOthers 여야 합니다`)
    }
    const p = a.place
    if (typeof p !== 'string') err(`${where}: place 가 없습니다`)
    else if (p.startsWith('@')) {
      if (!['@room', '@here', '@overworker'].includes(p) && !p.startsWith('@target:')) err(`${where}: 알 수 없는 특수 장소 "${p}"`)
      if (p.startsWith('@target:') && !charIds.has(p.slice(8))) err(`${where}: "${p}"의 캐릭터가 없습니다`)
      if (p === '@room' && a.object) {
        for (const c of chars) if (!roomHasObject(c.room, a.object)) err(`${where}: ${c.id}의 방 "${c.room}"에 오브젝트 "${a.object}"이(가) 없습니다`)
      }
    } else if (p !== 'outside') {
      if (!rooms.has(p)) err(`${where}: 장소 "${p}"이(가) places.json 에 없습니다`)
      else if (a.object && !roomHasObject(p, a.object)) err(`${where}: "${p}"에 오브젝트 "${a.object}"이(가) 없습니다`)
    }
    if (a.virtual && a.virtual !== 'obsession') err(`${where}: virtual 은 "obsession" 만 지원합니다`)
    if (!a.virtual && !a.sleep && !a.effects && !a.effectsPerMin) warn(`${where}: effects 가 없어 욕구 긴급도가 늘 최소값입니다`)
  }
  for (const c of chars) {
    for (const s of c.signature ?? []) {
      const a = data.actions.find((x) => x.id === s)
      if (!a) err(`characters.json (${c.id}).signature: 행동 "${s}"이(가) actions.json 에 없습니다`)
      else if (![].concat(a.owner).includes(c.id)) err(`characters.json (${c.id}).signature: 행동 "${s}"의 owner 가 "${c.id}"이(가) 아닙니다 (현재: ${a.owner})`)
    }
  }

  // ── interactions ──
  const interIds = new Set()
  for (const [i, it] of data.interactions.entries()) {
    const where = `interactions.json [${i}]${it?.id ? ` (${it.id})` : ''}`
    checkKeys(it, KEYS.interaction, where)
    checkSpot(it.spot, where)
    if (interIds.has(it.id) || actionIds.has(it.id)) err(`${where}: id 중복 (행동·상호작용 id는 서로 달라야 합니다)`)
    interIds.add(it.id)
    checkRange(it.duration, 1, 1440, `${where}.duration`)
    checkNeedMap(it.effects, `${where}.effects`)
    checkTraitWeights(it.traits, `${where}.traits`)
    checkSlots(it.time, `${where}.time`)
    if (it.base) {
      for (const [k, v] of Object.entries(it.base)) {
        if (!['호감', '친숙도'].includes(k)) err(`${where}.base: "${k}"은(는) 호감 / 친숙도 여야 합니다`)
        checkNum(v, -50, 50, `${where}.base.${k}`)
      }
    }
    if (it.pair != null) {
      if (!Array.isArray(it.pair) || it.pair.length !== 2) err(`${where}: pair 는 [A, B] 여야 합니다`)
      else for (const id of it.pair) if (!charIds.has(id)) err(`${where}: pair 의 "${id}"은(는) 없는 캐릭터입니다`)
    }
    if (it.pairMode && !['ordered', 'either'].includes(it.pairMode)) err(`${where}: pairMode 는 ordered / either 여야 합니다`)
    if (it.fixedOutcome && !OUTCOMES.includes(it.fixedOutcome)) err(`${where}: fixedOutcome 은 ${OUTCOMES.join(' / ')} 중 하나여야 합니다`)
    if (it.place) {
      if (!rooms.has(it.place)) err(`${where}: 장소 "${it.place}"이(가) places.json 에 없습니다`)
      else if (it.object && !roomHasObject(it.place, it.object)) err(`${where}: "${it.place}"에 오브젝트 "${it.object}"이(가) 없습니다`)
    }
    if (it.requires) checkKeys(it.requires, KEYS.requires, `${where}.requires`)
    for (const k of Object.keys(it.lines ?? {})) if (!LINE_SLOTS.includes(k)) err(`${where}.lines: "${k}"은(는) ${LINE_SLOTS.join(' / ')} 중 하나여야 합니다`)
    if (it.joinChance != null) {
      if (!it.sleep || !Array.isArray(it.pair)) err(`${where}: joinChance 는 같이 자기(sleep) 페어 상호작용에만 쓸 수 있습니다`)
      for (const [id, v] of Object.entries(it.joinChance)) {
        if (!(it.pair ?? []).includes(id)) err(`${where}.joinChance: "${id}"은(는) pair 에 없는 캐릭터입니다`)
        checkNum(v, 0, 1, `${where}.joinChance.${id}`)
      }
    }
    for (const r of it.replaces ?? []) if (!data.interactions.some((x) => x.id === r)) err(`${where}.replaces: 상호작용 "${r}"이(가) 없습니다`)
  }

  // ── events ──
  const evs = eventList(data)
  if (!Array.isArray(data.events) && data.events.perDay != null) checkNum(data.events.perDay, 0, 100, 'events.json perDay')
  for (const [i, e] of evs.entries()) {
    const where = `events.json [${i}]${e?.id ? ` (${e.id})` : ''}`
    checkKeys(e, KEYS.event, where)
    checkSlots(e.time, `${where}.time`)
    for (const wv of e.weather ?? []) if (!WEATHERS.includes(wv)) err(`${where}.weather: 없는 날씨 "${wv}"`)
    for (const sv of e.season ?? []) if (!SEASONS.includes(sv)) err(`${where}.season: 없는 계절 "${sv}"`)
    if (e.holiday && !HOLIDAYS.includes(e.holiday)) err(`${where}.holiday: 없는 행사 "${e.holiday}" (${HOLIDAYS.join(', ')})`)
    for (const k of ['decor', 'needsDecor']) if (e[k] && !DECOR_KINDS.includes(e[k])) err(`${where}.${k}: 없는 장식 "${e[k]}" (${DECOR_KINDS.join(', ')})`)
    if (e.react?.emote && !EMOTE_KINDS.includes(e.react.emote)) err(`${where}.react.emote: 없는 감정 "${e.react.emote}"`)
    if (e.place && !rooms.has(e.place)) err(`${where}: 장소 "${e.place}"이(가) places.json 에 없습니다`)
    if (e.place && e.object && !roomHasObject(e.place, e.object)) err(`${where}: "${e.place}"에 오브젝트 "${e.object}"이(가) 없습니다`)
    if (e.weight != null) checkNum(e.weight, 0, 100, `${where}.weight`)
    if (e.react) {
      checkKeys(e.react, KEYS.react, `${where}.react`)
      checkTraitWeights(e.react.traits, `${where}.react.traits`)
      checkNeedMap(e.react.effects, `${where}.react.effects`)
      if (e.react.max != null) checkNum(e.react.max, 1, 10, `${where}.react.max`)
      if (e.react.duration) checkRange(e.react.duration, 1, 600, `${where}.react.duration`)
    }
  }

  // ── conversations ──
  {
    const interIds = new Set(data.interactions.map((x) => x.id))
    const ids = (arr, where) => { for (const id of arr ?? []) if (!charIds.has(id)) err(`${where}: 없는 캐릭터 "${id}"`) }
    const seen = new Set()
    for (const [i, cv] of conversationsOf(data).list.entries()) {
      const where = `conversations.json [${i}]${cv?.id ? ` (${cv.id})` : ''}`
      checkKeys(cv, KEYS.conversation, where)
      if (!cv.id || !/^[a-z0-9_]+$/.test(cv.id)) err(`${where}: id 는 영문 소문자·숫자·_ 만 (대사 키 conv_<id>_<n> 에 쓰임)`)
      if (seen.has(cv.id)) err(`${where}: id 가 겹칩니다`)
      seen.add(cv.id)
      for (const it of cv.interactions ?? []) if (!interIds.has(it)) err(`${where}.interactions: 없는 상호작용 "${it}"`)
      for (const o of cv.outcomes ?? []) if (!OUTCOMES.includes(o)) err(`${where}.outcomes: "${o}" (가능: ${OUTCOMES.join(', ')})`)
      ids(cv.a, `${where}.a`)
      ids(cv.b, `${where}.b`)
      if (!Array.isArray(cv.turns) || cv.turns.length < 2 || cv.turns.some((t) => t !== 'a' && t !== 'b')) err(`${where}.turns: "a"/"b" 를 두 개 이상 나열해야 합니다`)
      if (cv.when) {
        checkKeys(cv.when, KEYS.when, `${where}.when`)
        checkSlots(cv.when.time, `${where}.when.time`)
        for (const wv of cv.when.weather ?? []) if (!WEATHERS.includes(wv)) err(`${where}.when.weather: 없는 날씨 "${wv}"`)
        for (const side of ['a', 'b']) for (const m of cv.when.mood?.[side] ?? []) if (!MOODS.includes(m)) err(`${where}.when.mood.${side}: 없는 기분 "${m}"`)
      }
      if (cv.recall) {
        checkKeys(cv.recall, KEYS.recall, `${where}.recall`)
        if (!EPISODE_KINDS.includes(cv.recall.kind)) err(`${where}.recall.kind: "${cv.recall.kind}" (가능: ${EPISODE_KINDS.join(', ')})`)
        for (const r of cv.recall.involves ?? []) if (r !== 'a' && r !== 'b') err(`${where}.recall.involves: "a"/"b" 만`)
        if (cv.recall.knownBy && !['a', 'b', 'both', 'any'].includes(cv.recall.knownBy)) err(`${where}.recall.knownBy: a / b / both / any`)
      }
      if (cv.weight != null) checkNum(cv.weight, 0, 100, `${where}.weight`)
      if (cv.chance != null) checkNum(cv.chance, 0, 1, `${where}.chance`)
    }
    for (const a of data.actions) if (a.episode && !EPISODE_KINDS.includes(a.episode)) err(`actions.json (${a.id}).episode: "${a.episode}" (가능: ${EPISODE_KINDS.join(', ')})`)
  }

  // ── lines ──
  if (!isObj(data.lines)) err('lines.json: 객체여야 합니다')
  else {
    for (const [key, entry] of Object.entries(data.lines)) {
      if (!isObj(entry)) { err(`lines.json "${key}": { 캐릭터id: [문장...] } 형태여야 합니다`); continue }
      for (const [who, arr] of Object.entries(entry)) {
        const [from, to] = who.split('>')
        // 바깥 인물(npcs)도 말하는 쪽·듣는 쪽이 될 수 있다
        const known = (id) => charIds.has(id) || npcIds.has(id)
        if (who !== 'default' && (!known(from) || (to != null && (!known(to) || to === from)))) {
          err(`lines.json "${key}": 없는 캐릭터 "${who}" (캐릭터·바깥 인물 id, "말하는id>듣는id", default 중 하나)`)
        }
        if (!Array.isArray(arr) || arr.some((s) => typeof s !== 'string')) err(`lines.json "${key}".${who}: 문장 배열이어야 합니다`)
        for (const s of arr ?? []) {
          const bad = String(s).match(/\{(?!name\}|target\}|item\}|nickname\})[^}]*\}/)
          if (bad) err(`lines.json "${key}".${who}: 알 수 없는 토큰 ${bad[0]} (가능: {name}, {target}, {item}, {nickname})`)
        }
      }
    }
    for (const { key } of collectLineKeys(data)) {
      if (!data.lines[key]) warn(`lines.json: 상황 키 "${key}"이(가) 없습니다 (npm run lines-todo 로 목록 확인)`)
    }
  }
  void MOODS
  return { errors, warnings }
}
