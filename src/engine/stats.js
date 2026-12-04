// 시뮬레이션 통계 요약과 1단계 완료 기준 점검 (sim.js · 테스트에서 사용).

const sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0)
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0)

export function totalsOf(s) {
  const out = {}
  for (const tos of Object.values(s)) for (const [k, v] of Object.entries(tos)) out[k] = (out[k] ?? 0) + v
  return out
}

export function summarize(w) {
  const res = {}
  for (const c of w.list) {
    const s = w.stats.chars[c.id]
    const total = sum(s.actionMinutes)
    const top = Object.entries(s.actionMinutes).sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([id, min]) => ({ id, label: w.actions.get(id)?.label ?? w.interactions.get(id)?.label ?? w.eventList.find((e) => e.id === id)?.label ?? id, min, pct: pct(min, total) }))
    const roomTotal = sum(s.roomMinutes)
    res[c.id] = {
      name: c.short,
      topActions: top,
      alonePct: pct(s.aloneMinutes, s.awakeHomeMinutes),
      withPct: pct(s.withMinutes, s.awakeHomeMinutes),
      rooms: Object.entries(s.roomMinutes).sort((a, b) => b[1] - a[1]).map(([id, min]) => ({ id, pct: pct(min, roomTotal) })),
      outings: s.outings,
      initiated: totalsOf(s.initiated),
      received: totalsOf(s.received),
      initiatedTo: s.initiated,
      wakeAvg: s.wakeTimes.length ? Math.round(s.wakeTimes.reduce((a, b) => a + b, 0) / s.wakeTimes.length) : null,
      falls: s.falls,
      lines: s.lines,
      obsessions: s.obsessions,
      firstReacts: s.firstReacts,
      letters: s.letters,
      tagMinutes: s.tagMinutes,
      awakeMinutes: total - (s.actionMinutes.sleep ?? 0),
      sameRoomWith: s.sameRoomWith,
      outfit: c.outfit,
    }
  }
  return res
}

const tagShare = (r, tags) => {
  const m = tags.reduce((a, t) => a + (r.tagMinutes[t] ?? 0), 0)
  return r.awakeMinutes ? m / r.awakeMinutes : 0
}
const highest = (sm, fn, id) => Object.keys(sm).every((k) => k === id || fn(sm[id]) > fn(sm[k]))

/** 스펙 13절 완료 기준. → [{ ok, text, detail }] */
export function checkCriteria(w) {
  const sm = summarize(w)
  const k = sm.khice, t = sm.tei, th = sm.thancred
  const out = []
  const add = (ok, text, detail) => out.push({ ok: !!ok, text, detail })
  const fmt = (m) => (m == null ? '-' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)

  add(highest(sm, (r) => r.outings, 'khice'), '키체: 외출 횟수가 셋 중 가장 많다', Object.values(sm).map((r) => `${r.name} ${r.outings}`).join(', '))
  add(highest(sm, (r) => tagShare(r, ['먹기']), 'khice'), '키체: 먹기 비중이 셋 중 가장 높다', Object.values(sm).map((r) => `${r.name} ${pct(tagShare(r, ['먹기']), 1)}%`).join(', '))
  add(highest(sm, (r) => tagShare(r, ['노래']), 'khice'), '키체: 노래 비중이 셋 중 가장 높다', Object.values(sm).map((r) => `${r.name} ${pct(tagShare(r, ['노래']), 1)}%`).join(', '))
  add(k.falls.alone > 0, '키체: 혼자 잘 때 낙상 로그가 나온다', `혼자 ${k.falls.alone}회`)
  add(k.falls.withPartner < k.falls.alone, '키체: 테이와 같이 잘 때는 낙상이 드물다', `같이 ${k.falls.withPartner}회 / 혼자 ${k.falls.alone}회`)

  add(highest(sm, (r) => -(r.wakeAvg ?? 9999), 'tei'), '테이: 셋 중 가장 일찍 일어난다', Object.values(sm).map((r) => `${r.name} ${fmt(r.wakeAvg)}`).join(', '))
  const tk = t.sameRoomWith.khice ?? 0
  add(tk > (t.sameRoomWith.thancred ?? 0) && tk > (k.sameRoomWith.thancred ?? 0), '테이: 키체와 같은 방에 있는 시간이 가장 길다',
    `테이-키체 ${tk}분, 테이-산크레드 ${t.sameRoomWith.thancred ?? 0}분, 키체-산크레드 ${k.sameRoomWith.thancred ?? 0}분`)
  const tl = t.lines
  add(tl.silent + tl.gesture > tl.spoken, "테이: 대사 대부분이 '…' 또는 제스처", `… ${tl.silent} / 제스처 ${tl.gesture} / 말 ${tl.spoken}`)
  add(t.obsessions >= 1, '테이: 꽂힘 상태가 최소 1회 발생', `${t.obsessions}회`)

  const guard = ['훈련', '무기 손질', '경계']
  add(highest(sm, (r) => tagShare(r, guard), 'thancred'), '산크레드: 훈련·무기 손질·창가 경계 비중이 가장 높다', Object.values(sm).map((r) => `${r.name} ${pct(tagShare(r, guard), 1)}%`).join(', '))
  add(highest(sm, (r) => r.firstReacts, 'thancred'), '산크레드: 랜덤 사건에 가장 먼저 반응한다', Object.values(sm).map((r) => `${r.name} ${r.firstReacts}`).join(', '))
  add(th.letters >= 2, '산크레드: 린에게 편지 쓰기 2회 이상', `${th.letters}회`)

  const thToTei = sum(th.initiatedTo.tei)
  const teiToTh = sum(t.initiatedTo.thancred)
  add(thToTei > 0, '산크레드→테이 상호작용이 있다', `${thToTei}회`)
  add(teiToTh < thToTei, '테이→산크레드 시작은 드물다', `테이→산크레드 ${teiToTh}회 / 산크레드→테이 ${thToTei}회`)
  add(!(w.stats.emptyStageMinutes > 0), '무대가 비는 시간(전원 외출)이 0', `${w.stats.emptyStageMinutes ?? 0}분`)
  return out
}
