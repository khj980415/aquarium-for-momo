// 계절·행사 · 쌓인 눈 · 집 장식(트리, 눈사람, 선물). 계절은 현실 날짜(기기 달력)를 따른다.
//
// - 계절: 12~2월 겨울, 3~5월 봄, 6~8월 여름, 9~11월 가을. 계절마다 날씨가 나오는 비율이 다르다.
// - 크리스마스: 12월 한 달은 트리를 꾸밀 수 있고, 12월 24·25일에는 트리 밑에 선물이 놓인다.
// - 핼러윈: 10월 24~31일, 현관에 호박 등불.
// - 계절 장식: 봄 벚꽃 꽃병(부엌 식탁), 여름 풍경(홀 창가), 가을 수확 바구니(부엌). 계절이 끝나면 치운다.
// - 쌓인 눈(snow, 분): 눈이 오면 쌓이고 맑거나 비가 오면 녹는다. 많이 쌓이면 땅·지붕이 하얘지고 눈사람을 만들 수 있다.
//   눈이 다 녹으면 눈사람도 녹는다.
//
// 사건(events.json)에 쓰는 조건:
//   season: ['겨울']        그 계절에만
//   holiday: 'christmas'    12월 (xmasDay = 24·25일, halloween = 10월 24~31일)
//   snowGround: true        눈이 쌓여 있을 때만 (날씨는 그쳤어도 됨)
//   decor: 'tree'           그 장식을 만든다 (이미 있으면 안 일어남)
//   needsDecor: 'tree'      그 장식이 있어야 일어난다

export const SEASONS = ['봄', '여름', '가을', '겨울']
export const HOLIDAYS = ['christmas', 'xmasDay', 'halloween']
export const DECOR_KINDS = ['tree', 'snowman', 'presents', 'flowers', 'windchime', 'harvest', 'pumpkin', 'vase']
// 정해진 시간이 지나면 치우는 장식 (분). 꽃병: 풀밭에서 꺾어 온 들꽃 (겨울엔 호랑가시 가지)
export const DECOR_EXPIRE = { vase: 2 * 1440 }
// 장식이 남아 있는 기간 (눈사람은 쌓인 눈이 다 녹을 때까지라 따로)
const DECOR_KEEP = {
  tree: (cal) => cal.christmas,
  presents: (cal) => cal.xmasDay,
  pumpkin: (cal) => cal.halloween,
  flowers: (cal) => cal.season === '봄',
  windchime: (cal) => cal.season === '여름',
  harvest: (cal) => cal.season === '가을',
}

// 계절별 날씨 비율 (clock.js 기본값 = 사계절 평균 느낌)
export const SEASON_WEATHER = {
  봄: { 맑음: 50, 흐림: 30, 비: 19, 눈: 1 },
  여름: { 맑음: 45, 흐림: 25, 비: 30, 눈: 0 },
  가을: { 맑음: 50, 흐림: 32, 비: 16, 눈: 2 },
  겨울: { 맑음: 35, 흐림: 30, 비: 5, 눈: 30 },
}

export const SNOW_MAX = 600 // 이 이상은 더 안 쌓인다 (분)
export const SNOW_GROUND = 60 // 이만큼 쌓이면 땅이 하얘지고 눈사람을 만들 수 있다
// 날씨별 1분에 쌓이는(+)/녹는(-) 양
const SNOW_RATE = { 눈: 1, 흐림: -0.25, 맑음: -1, 비: -5 }
// 장식이 다 만들어졌다고 보는 시간 (만드는 사람이 중간에 그만둬도)
const DECOR_READY_MIN = 45

export function seasonOfMonth(month) {
  if (month === 12 || month <= 2) return '겨울'
  if (month <= 5) return '봄'
  if (month <= 8) return '여름'
  return '가을'
}

// 달력 없이 돌릴 때 (테스트·시뮬레이션): 계절 없음 = 기본 날씨 비율, 계절 행사 없음
export const NO_CALENDAR = Object.freeze({ year: 0, month: 0, day: 0, season: null, christmas: false, xmasDay: false, halloween: false })

/** 현실 날짜 → 계절·행사. date 가 null 이면 NO_CALENDAR */
export function calendarInfo(date) {
  if (date == null) return NO_CALENDAR
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date()
  const month = d.getMonth() + 1
  const day = d.getDate()
  return {
    year: d.getFullYear(), month, day,
    season: seasonOfMonth(month),
    christmas: month === 12,
    xmasDay: month === 12 && (day === 24 || day === 25),
    halloween: month === 10 && day >= 24,
  }
}

export function weatherWeights(season) {
  return SEASON_WEATHER[season] ?? null
}

export function emptyDecor() {
  return Object.fromEntries([['snow', 0], ...DECOR_KINDS.map((k) => [k, null])])
}

export const snowOnGround = (decor) => (decor?.snow ?? 0) >= SNOW_GROUND

/** 사건이 지금 달력·장식 조건에 맞는지 */
export function eventAllowed(ev, cal, decor) {
  if (ev.season && !ev.season.includes(cal.season)) return false
  if (ev.holiday && !cal[ev.holiday]) return false
  if (ev.snowGround && !snowOnGround(decor)) return false
  if (ev.decor && decor[ev.decor]) return false
  if (ev.needsDecor && !decor[ev.needsDecor]) return false
  return true
}

/** 사건으로 장식을 놓는다 */
export function placeDecor(decor, kind, now, by) {
  decor[kind] = { at: now, by: [...by], ready: false }
}

/** 장식을 만든 사람이 반응을 마치면 완성 */
export function finishDecor(decor, kind) {
  if (decor[kind]) decor[kind].ready = true
}

/**
 * 1분마다: 눈 쌓임/녹음, 장식 완성·철거. 일어난 변화 목록을 돌려준다 (로그용).
 * → [{ kind: 'snow_cover' | 'snow_gone' | 'snowman_melt' | '<장식>_gone' }]
 */
export function stepDecor(decor, weather, cal, now) {
  const out = []
  const before = snowOnGround(decor)
  decor.snow = Math.max(0, Math.min(SNOW_MAX, decor.snow + (SNOW_RATE[weather] ?? 0)))
  const after = snowOnGround(decor)
  if (!before && after) out.push({ kind: 'snow_cover' })
  if (before && !after) out.push({ kind: 'snow_gone' })
  if (decor.snowman && decor.snow <= 0) {
    decor.snowman = null
    out.push({ kind: 'snowman_melt' })
  }
  for (const k of DECOR_KINDS) if (decor[k] && !decor[k].ready && now - decor[k].at >= DECOR_READY_MIN) decor[k].ready = true
  for (const [k, min] of Object.entries(DECOR_EXPIRE)) {
    if (decor[k] && now - decor[k].at >= min) { decor[k] = null; out.push({ kind: `${k}_gone` }) }
  }
  for (const [k, keep] of Object.entries(DECOR_KEEP)) {
    if (decor[k] && !keep(cal)) { decor[k] = null; out.push({ kind: `${k}_gone` }) }
  }
  return out
}

/** 화면용 요약 */
export function decorView(decor) {
  const st = (d) => (d ? (d.ready ? 'done' : 'building') : null)
  return { snow: snowOnGround(decor), snowAmount: Math.round(decor.snow), ...Object.fromEntries(DECOR_KINDS.map((k) => [k, st(decor[k])])),
    vaseVariant: decor.vase?.variant ?? null }
}
