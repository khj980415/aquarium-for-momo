// lines.json ↔ 노션 "어항 대사" 데이터베이스 행 변환 (네트워크 없음, 테스트 가능한 순수 함수).
//
// 행 하나 = 대사 한 문장:
//   { text, key, speaker, target, status, why }
//   speaker: 캐릭터 id 또는 'default' / target: 상대 id 또는 null ("tei>khice" 슬롯이면 tei + khice)

export const STATUS = {
  original: '원래 대사',
  draft: 'Claude 초안',
  checked: '확인함',
  unused: '사용 안 함',
}

const DEFAULT_LABEL = '공통'

/** characters.json → { idToName, nameToId } ('default' ↔ '공통' 포함) */
export function nameMaps(characters, npcs = []) {
  const idToName = { default: DEFAULT_LABEL }
  for (const c of characters.characters) idToName[c.id] = c.short ?? c.name
  for (const n of npcs) idToName[n.id] = n.short ?? n.name // 바깥 인물 (places.json npcs)
  const nameToId = Object.fromEntries(Object.entries(idToName).map(([id, n]) => [n, id]))
  return { idToName, nameToId }
}

export const slotOf = (speaker, target) => (target ? `${speaker}>${target}` : speaker)

export function parseSlot(slot) {
  const [speaker, target] = slot.split('>')
  return { speaker, target: target ?? null }
}

export const rowId = (key, slot, text) => `${key}\u0000${slot}\u0000${text}`

/** drafts: { key: { slot: [text] } } 여러 개 → Set(rowId) */
export function draftSet(...drafts) {
  const set = new Set()
  for (const d of drafts) for (const [key, slots] of Object.entries(d ?? {})) for (const [slot, arr] of Object.entries(slots)) for (const t of arr) set.add(rowId(key, slot, t))
  return set
}

/** lines.json → 행 목록. whyByKey: { key: "언제 나오나" }, drafts: draftSet() 결과 */
export function linesToRows(lines, { whyByKey = {}, drafts = new Set() } = {}) {
  const rows = []
  for (const [key, slots] of Object.entries(lines)) {
    for (const [slot, arr] of Object.entries(slots)) {
      const { speaker, target } = parseSlot(slot)
      for (const text of arr) {
        rows.push({ text, key, speaker, target, why: whyByKey[key] ?? '', status: drafts.has(rowId(key, slot, text)) ? STATUS.draft : STATUS.original })
      }
    }
  }
  return rows
}

/**
 * 행 목록 → lines.json. '사용 안 함'과 빈 문장은 뺀다. 같은 슬롯의 같은 문장은 하나만.
 * order: 기존 lines.json — 키·슬롯 순서를 최대한 유지해서 git diff 를 작게 한다.
 */
export function rowsToLines(rows, order = {}) {
  const bucket = new Map()
  const warnings = []
  for (const r of rows) {
    const text = (r.text ?? '').trim()
    if (!text || r.status === STATUS.unused) continue
    if (!r.key || !r.speaker) {
      warnings.push(`상황 키나 캐릭터가 비어 있는 줄을 건너뜀: "${text}"`)
      continue
    }
    const slots = bucket.get(r.key) ?? new Map()
    const slot = slotOf(r.speaker, r.target)
    const arr = slots.get(slot) ?? []
    if (!arr.includes(text)) arr.push(text)
    slots.set(slot, arr)
    bucket.set(r.key, slots)
  }

  const out = {}
  const keys = [...Object.keys(order).filter((k) => bucket.has(k)), ...[...bucket.keys()].filter((k) => !(k in order))]
  for (const key of keys) {
    const slots = bucket.get(key)
    const prev = order[key] ?? {}
    const slotKeys = [...Object.keys(prev).filter((s) => slots.has(s)), ...[...slots.keys()].filter((s) => !(s in prev))]
    out[key] = {}
    for (const s of slotKeys) {
      // 기존 문장 순서 유지, 새 문장은 뒤에
      const now = slots.get(s)
      const old = prev[s] ?? []
      out[key][s] = [...old.filter((t) => now.includes(t)), ...now.filter((t) => !old.includes(t))]
    }
  }
  return { lines: out, warnings }
}

/** 두 lines.json 사이에 바뀐 문장 수 */
export function diffLines(before, after) {
  const set = (l) => new Set(linesToRows(l).map((r) => rowId(r.key, slotOf(r.speaker, r.target), r.text)))
  const a = set(before)
  const b = set(after)
  return { added: [...b].filter((x) => !a.has(x)).length, removed: [...a].filter((x) => !b.has(x)).length }
}

/** 저장소의 lines.json 모양 그대로 (상황 키 한 줄에 하나) */
export function formatLines(lines) {
  const body = Object.entries(lines).map(([key, slots]) => {
    const inner = Object.entries(slots).map(([s, arr]) => `${JSON.stringify(s)}: [${arr.map((t) => JSON.stringify(t)).join(', ')}]`).join(', ')
    return `  ${JSON.stringify(key)}: { ${inner} }`
  })
  return `{\n${body.join(',\n')}\n}\n`
}
