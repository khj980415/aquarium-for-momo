// 하루 일기. 날이 바뀌면 지난 하루를 한 편으로 묶고, 키체가 그날 일기를 쓴다 (AI, src/game/diaryWriter.js → /api/diary).
//
// 한 편: { v: 2, day, date: '그림자 6월 8일', weather: ['맑음', '비'], items: [그날 있었던 일], kiche }
//   kiche: { text } 키체가 쓴 일기 | { tired: true } 못 썼다 ("오늘은 피곤해서 정리만.") | 없음 = 아직 안 물어봤다
//   v 가 없는 예전 일기는 items 만 있다.
// 날짜: 게임 1일째 = 그 세이브를 시작한 현실 날짜를 에오르제아 달력으로 (1월 → 별빛 1월, 2월 → 그림자 1월 … 12월 → 그림자 6월).
//   그 뒤로는 게임 하루마다 하루씩. 에오르제아 달은 32일.
// 난수를 쓰지 않는다 (일기를 쓰든 말든 시뮬레이션은 같다).
import { pickHighlights } from './log.js'
import { OUTSIDE } from './movement.js'

export const WRITER = 'khice'
export const DIARY_ITEMS = 8
export const EORZEA_MONTH_DAYS = 32
const MOOD_EVERY = 30 // 분마다 키체 기분을 본다

/** 현실 날짜(Date)가 게임 day 일째가 되도록 1일째의 에오르제아 날짜를 정한다 → { month: 1~12, day: 1~32 } */
export function calStartFor(date, day = 1) {
  if (!date) return null
  const idx = date.getMonth() * EORZEA_MONTH_DAYS + (date.getDate() - 1) - (day - 1)
  const n = 12 * EORZEA_MONTH_DAYS
  const i = ((idx % n) + n) % n
  return { month: Math.floor(i / EORZEA_MONTH_DAYS) + 1, day: (i % EORZEA_MONTH_DAYS) + 1 }
}

/** 게임 day 일째의 에오르제아 날짜 → '그림자 6월 8일' (시작 날짜가 없으면 null) */
export function eorzeaDate(start, day) {
  if (!start) return null
  const n = 12 * EORZEA_MONTH_DAYS
  const i = ((((start.month - 1) * EORZEA_MONTH_DAYS + (start.day - 1) + (day - 1)) % n) + n) % n
  const m = Math.floor(i / EORZEA_MONTH_DAYS) + 1
  const d = (i % EORZEA_MONTH_DAYS) + 1
  return `${m % 2 ? '별빛' : '그림자'} ${Math.ceil(m / 2)}월 ${d}일`
}

export function newDiaryDay(w, day) {
  return { day, weather: w.weather?.current ? [w.weather.current] : [], mood: {}, out: false }
}

/** 매 분: 키체 기분과 외출 여부 (일기 재료) */
export function trackDiaryMinute(w, info) {
  if (w.diaryDay?.day !== info.day) w.diaryDay = newDiaryDay(w, info.day) // 첫날·예전 세이브
  const k = w.chars[WRITER]
  if (!k) return
  if (k.node === OUTSIDE) w.diaryDay.out = true
  if (info.minute % MOOD_EVERY === 0 && !w.isAsleep(k)) {
    const m = w.mood(k).label
    w.diaryDay.mood[m] = (w.diaryDay.mood[m] ?? 0) + 1
  }
}

export function noteDiaryWeather(w, weather) {
  const ws = w.diaryDay?.weather
  if (ws && ws[ws.length - 1] !== weather) ws.push(weather)
}

/** 지난 하루를 한 편으로. logs = 그날의 로그 */
export function buildDiary(w, day, logs) {
  const items = pickHighlights(logs, DIARY_ITEMS).map((e) => ({
    hhmm: e.hhmm, text: e.text, kind: e.kind, actors: e.actors,
    ...(e.key ? { key: e.key } : {}), ...(e.gift ? { gift: e.gift } : {}), ...(e.outcome ? { outcome: e.outcome } : {}), ...(e.heard ? { heard: true } : {}),
  }))
  const dd = w.diaryDay?.day === day ? w.diaryDay : null
  const mood = Object.entries(dd?.mood ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  return { v: 2, day, date: eorzeaDate(w.calStart, day), weather: dd?.weather ?? [], mood, out: !!dd?.out, items }
}

/** 키체 일기 요청에 담는 것 (문장 없이 id 만. 문장은 서버가 데이터로 만든다) */
export function diaryRequest(entry) {
  return {
    day: entry.day,
    date: entry.date,
    weather: entry.weather,
    mood: entry.mood,
    wasOut: entry.out,
    facts: entry.items.map((it) => ({ kind: it.kind, key: it.key ?? null, actors: it.actors ?? [], outcome: it.outcome ?? null, gift: it.gift ?? null, hhmm: it.hhmm, heard: !!it.heard })),
  }
}
