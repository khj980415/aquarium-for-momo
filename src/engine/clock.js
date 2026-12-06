// 게임 시계 · 시간대 · 날씨. 1틱 = 게임 1분, 시간은 시작 기준 절대 분(abs)으로 센다.

export const MIN_PER_DAY = 1440
export const SLOTS = ['아침', '낮', '저녁', '밤']
export const WEATHERS = ['맑음', '흐림', '비', '눈']
const WEATHER_WEIGHTS = { 맑음: 45, 흐림: 30, 비: 18, 눈: 7 }

const pad = (n) => String(n).padStart(2, '0')

/** 아침(06–11) / 낮(11–17) / 저녁(17–21) / 밤(21–06) */
export function slotOfHour(hour) {
  if (hour >= 6 && hour < 11) return '아침'
  if (hour >= 11 && hour < 17) return '낮'
  if (hour >= 17 && hour < 21) return '저녁'
  return '밤'
}

export function timeInfo(abs) {
  const day = Math.floor(abs / MIN_PER_DAY) + 1
  const minuteOfDay = ((abs % MIN_PER_DAY) + MIN_PER_DAY) % MIN_PER_DAY
  const hour = Math.floor(minuteOfDay / 60)
  const minute = minuteOfDay % 60
  return { abs, day, hour, minute, minuteOfDay, slot: slotOfHour(hour), hhmm: `${pad(hour)}:${pad(minute)}` }
}

export function formatHHMM(abs) {
  return timeInfo(abs).hhmm
}

/** 시(hour)가 [a, b] 안인지. a > b 면 자정을 넘는 범위 (예: [23, 1]) */
export function hourInRange(hour, [a, b]) {
  return a <= b ? hour >= a && hour <= b : hour >= a || hour <= b
}

/** weights: 계절별 비율 (season.js SEASON_WEATHER). 없으면 기본값. 비율 0 인 날씨는 안 나온다 */
function pickWeather(rng, prev, weights) {
  const wt = weights ?? WEATHER_WEIGHTS
  const options = WEATHERS.filter((w) => w !== prev && (wt[w] ?? 0) > 0)
  return rng.weighted(options, (w) => wt[w])
}

export function initWeather(rng, abs, weights) {
  return { current: pickWeather(rng, null, weights), nextChange: abs + rng.int(480, 960) }
}

/** 하루 1~2회 바뀌도록 12~24시간 간격. 바뀌었으면 true */
export function stepWeather(weather, rng, abs, weights) {
  if (abs < weather.nextChange) return false
  weather.current = pickWeather(rng, weather.current, weights)
  weather.nextChange = abs + rng.int(720, 1440)
  return true
}
