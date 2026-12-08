// 엔진이 쓰는 대사 상황 키 목록. 검증기·lines-todo 생성기가 함께 쓴다.
import { MOODS } from './needs.js'
import { eventList } from './events.js'
import { conversationsOf, rolesOf, convKey } from './talk.js'

const add = (map, key, who, why) => {
  if (!key) return
  const e = map.get(key) ?? { key, speakers: new Set(), why: new Set() }
  for (const w of who) e.speakers.add(w)
  e.why.add(why)
  map.set(key, e)
}

/** → [{ key, speakers: [...], why: [...] }] */
export function collectLineKeys(data) {
  const ids = data.characters.characters.map((c) => c.id)
  const map = new Map()
  for (const a of data.actions) {
    const who = a.crews ? [...new Set(a.crews.flat())] : a.owner ? [].concat(a.owner) : ids
    add(map, a.lines, who, `행동 시작: ${a.label}`)
    add(map, a.returnLines, who, `외출 귀가: ${a.label}`)
    add(map, a.returnLinesMiss, who, `외출 귀가 (빈손): ${a.label}`)
    if (a.multiDay) add(map, `${a.id}_done`, who, `완성: ${a.label}`)
    for (const k of a.crafts ?? []) add(map, `${a.id}_done_${k.id}`, who, `완성: ${k.label} (없으면 ${a.id}_done)`)
  }
  for (const i of data.interactions) {
    const who = i.pair ?? ids
    for (const [slot, key] of Object.entries(i.lines ?? {})) add(map, key, who, `상호작용 ${i.label} (${slot})`)
  }
  for (const e of eventList(data)) {
    add(map, e.lines, ['default'], `사건 알림: ${e.label}`)
    add(map, e.react?.lines ?? `${e.lines}_react`, ids, `사건 반응: ${e.label}`)
  }
  for (const c of data.characters.characters) {
    for (const q of c.quirks ?? []) {
      if (q.id === 'falls_off_bed') {
        add(map, 'fall_off_bed', [c.id], '침대에서 떨어짐')
        add(map, 'witness_fall_partner_there', ids.filter((x) => x !== c.id && x !== q.params?.partner), '낙상 보러 왔는데 짝꿍이 옆에 있음')
      }
      if (q.id === 'burst_laugh') add(map, 'burst_laugh', [c.id], '웃음 터짐')
      if (q.id === 'obsession') add(map, 'obsession_start', [c.id], '무언가에 꽂힘')
      if (q.id === 'old_flirt') add(map, 'old_flirt', [c.id], '옛 버릇 칭찬')
      if (q.id === 'scout_outing') add(map, 'return_news', [c.id], '외출 귀가 (바깥 소식)')
      if (q.id === 'mimic') add(map, 'mimic', [c.id], '같은 방 사람 말투 흉내 ({item}=원래 대사, {target}=말한 사람)')
      if (q.id === 'surprise_mage') add(map, 'surprise_mage', ids.filter((x) => x !== c.id), `${c.short ?? c.name}의 흑마법을 처음 보고 놀람`)
    }
  }
  for (const conv of conversationsOf(data).list) {
    const roles = rolesOf(conv, ids)
    conv.turns?.forEach((who, i) => {
      const speakers = roles[who] ?? [] // either 여도 a 자리는 늘 conv.a 사람 (누가 먼저 걸었는지만 상관없음)
      add(map, convKey(conv.id, i + 1), speakers, `대화 "${conv.label ?? conv.id}" ${i + 1}번째 (${who === 'a' ? '꺼내는 쪽' : '받는 쪽'})`)
    })
  }
  for (const n of data.places?.npcs ?? []) add(map, `npc_${n.id}`, [n.id], `바깥에서 ${n.short} 만남 (${n.short}의 말, {target}=만난 사람)`)
  if (data.places?.npcs?.length) add(map, 'npc_meet_reply', ids, '바깥 인물에게 대꾸 ({target}=인물 이름)')
  if (data.notes?.notes?.length) add(map, 'note_read', ids, '혈맹 쪽지를 읽고 ({target}=보낸 사람)')
  add(map, 'petted', ids, '플레이어가 쓰다듬음')
  add(map, 'petted_asleep', ['default'], '자는 중에 쓰다듬음')
  add(map, 'snack_given', ids, '플레이어가 간식을 줌')
  add(map, 'toy_given', ids, '플레이어가 장난감을 줌')
  add(map, 'woken', ids, '플레이어가 자는 걸 깨움')
  add(map, 'return_default', ids, '외출 귀가 (기본)')
  for (const r of data.characters.relations ?? []) {
    if (!r.inviteOutChance) continue
    add(map, 'invite_out', [r.from], '나가면서 같이 가자고 조름 ({target}=조르는 상대, {item}=외출)')
    add(map, 'invite_accept', [r.to], '같이 가자는 말에 수락')
    add(map, 'invite_refuse', [r.to], '같이 가자는 말에 거절')
  }
  for (const m of MOODS) add(map, `thought_${m}`, ids, `캐릭터 카드 속마음: ${m}`)
  return [...map.values()].map((e) => ({ key: e.key, speakers: [...e.speakers], why: [...e.why] }))
}
