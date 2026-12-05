// 받은 악세사리 착용: 몸에 걸칠 수 있는 선물을 받았으면, 날마다 가끔 하나를 골라 하고 있다.
// - 선물 받은 그날은 받은 걸 바로 해 본다 (그날 받은 것 중 가장 최근 것).
// - 그 밖의 날은 하루 단위로 정해진다 (같은 날엔 계속 같은 것, 안 하는 날도 있다).
export const WEARABLES = ['ribbon', 'hairpin', 'brooch', 'scarf']
const WEAR_CHANCE = 0.6

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return (h ^ (h >>> 15)) >>> 0
}

/** 오늘 하고 있는 악세사리 id (없으면 null) */
export function wearingFor(charId, giftsGot, day) {
  const owned = (giftsGot ?? []).filter((g) => WEARABLES.includes(g.id))
  if (!owned.length) return null
  const today = owned.filter((g) => g.day === day)
  if (today.length) return today[today.length - 1].id
  const h = hash(`${charId}:${day}`)
  if ((h % 1000) / 1000 >= WEAR_CHANCE) return null
  return owned[Math.floor(h / 1000) % owned.length].id
}
