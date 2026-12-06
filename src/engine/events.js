import { eventAllowed, placeDecor } from './season.js'

// 랜덤 사건. 반응할 캐릭터는 반응 점수(성격·특성) 상위 max명.

export const DEFAULT_EVENTS_PER_DAY = 3

export function eventList(data) {
  return Array.isArray(data.events) ? data.events : data.events?.events ?? []
}

export function eventsPerDay(data) {
  return Array.isArray(data.events) ? DEFAULT_EVENTS_PER_DAY : data.events?.perDay ?? DEFAULT_EVENTS_PER_DAY
}

export function reactScore(w, c, ev) {
  let s = 0
  for (const [t, wgt] of Object.entries(ev.react?.traits ?? {})) s += wgt * (c.def.traits[t] / 100)
  return w.quirkChain(c, 'eventScore', s, ev)
}

export function maybeEvent(w, info) {
  if (!w.rng.chance(w.eventsPerDay / 1440)) return null
  const pool = w.eventList.filter(
    (e) => (!e.time || e.time.includes(info.slot)) && (!e.weather || e.weather.includes(w.weather.current))
      && (!w.cal || eventAllowed(e, w.cal, w.decor)),
  )
  if (!pool.length) return null
  const ev = w.rng.weighted(pool, (e) => e.weight ?? 1)
  triggerEvent(w, ev)
  return ev
}

export function triggerEvent(w, ev) {
  w.stats.events[ev.id] = (w.stats.events[ev.id] ?? 0) + 1
  w.log({ kind: 'event', importance: 3, actors: [], intensity: 2, key: ev.lines,
    text: ev.log ?? `[사건] ${ev.label}`, tokens: {} })
  w.recordEpisode?.('event', [], { item: ev.id, label: ev.label, knownBy: w.everyoneHome?.() ?? [] })
  const candidates = w.list
    .filter((c) => w.isHome(c) && !w.isAsleep(c))
    .filter((c) => !c.activity || c.activity.interruptible !== false || w.quirkParam(c, 'vigilant'))
    .map((c) => ({ c, s: reactScore(w, c, ev) }))
    .sort((a, b) => b.s - a.s)
  const reactors = candidates.slice(0, ev.react?.max ?? 1)
  if (ev.decor && w.decor) placeDecor(w.decor, ev.decor, w.time, reactors.map((r) => r.c.id))
  reactors.forEach(({ c }, i) => {
    if (i === 0) w.stat(c, 'firstReacts')
    w.stat(c, 'eventReacts')
    w.startReaction(c, ev, i)
  })
  return reactors.map((r) => r.c.id)
}
