// 길 막힘 점검: 엔진(다가가기·같이 하기 도착) + 화면(겹침 벌리기가 길·벽·가구 밖으로 미는지)
// node devtools/audit-paths.mjs [seeds] [days]
import { loadData } from '../data/load-node.js'
import { createWorld } from '../src/engine/engine.js'
import { computeTargets } from '../src/stage/positions.js'
import { frameRoute, pointOnRoute, routeLength } from '../src/stage/routes.js'
import { spreadOffsets, stageItem, fitOffset, flightAt } from '../src/stage/overlap.js'
const OLD = process.env.OLD === '1' // 예전 방식(바닥 높이만 보고 벌리기)과 비교
import { ROOMS, STAIR } from '../src/stage/layout.js'

const seeds = (process.argv[2] ?? 'a,b,c,d').split(','), days = +(process.argv[3] ?? 7)
const SUB = 4 // 틱 사이 화면 프레임 표본
const roomAt = (x, y) => Object.entries(ROOMS).find(([, r]) => x >= r.x && x <= r.x + r.w && Math.abs(y - (r.y + r.h)) < 2)?.[0] ?? null
const onStairX = (x) => x >= STAIR.x && x <= STAIR.x + STAIR.w
const T = { frames: 0, shoveStill: 0, shoveStillChars: 0, offStair: 0, intoWall: 0, outHouse: 0, offBed: 0, maxOff: 0,
  approach: 0, stillStill: 0, approachRetry: 0, approachLost: 0, inter: 0, waitMin: [], noOpening: 0, soloFinish: 0, stuck: 0 }
const ex = {}
const note = (k, s) => { (ex[k] ??= []).length < 4 && ex[k].push(s) }

for (const seed of seeds) {
  const w = createWorld({ today: null, data: loadData(), seed })
  let prev = computeTargets(w.snapshot())
  const seen = {} // id → { act key, since }
  const inter = new Map() // pairKey → { firstDo, bothDo, opened }
  for (let tick = 0; tick < days * 1440; tick++) {
    // 엔진: 다가가기 재시도·포기 추적 (틱 전후 비교)
    const before = Object.fromEntries(w.list.map((c) => [c.id, c.activity ? { ...c.activity } : null]))
    w.tick(1)
    const snap = w.snapshot()
    for (const c of w.list) {
      const b = before[c.id], a = c.activity
      if (b?.kind === 'approach' && b.retries === 0 && a?.kind === 'approach' && a.retries > 0) T.approachRetry++
      if (b?.kind === 'approach' && (!a || (a.kind !== 'approach' && a.kind !== 'interaction' && !(a.partner)))) {
        if (!a && c.path.length === 0 && b.phase === 'walk') {
          const t = w.chars[b.target]
          const why = !w.isHome(t) ? '상대가 나감' : w.isAsleep(t) ? '상대가 잠듦' : t.activity?.kind === 'approach' ? '상대도 누구에게 가는 중' : t.node !== c.node ? '상대를 놓침(다른 방)' : t.activity?.kind === 'interaction' || t.activity?.noDisturb ? '상대가 바쁨' : '기타(밖 인원 등)'
          T.approachLost++; (T.lostWhy ??= {})[why] = (T.lostWhy[why] ?? 0) + 1
          if (why.startsWith('상대를 놓침')) note('approachLost', `${seed} ${snap.time.hhmm} ${c.short}→${t.short} (${b.interaction}) ${c.node} vs ${t.node}`)
        }
      }
      if (a?.kind === 'approach' && b?.kind !== 'approach') T.approach++
      // 같이 하기: 둘이 do 가 겹치는지
      if (a?.kind === 'interaction' && a.role === 'initiator') {
        const key = `${seed}:${c.id}:${a.partner}:${a.startTick ?? 'w'}:${a.id}`
        const t = w.chars[a.partner]
        const ta = t.activity
        let r = [...inter.values()].find((x) => x.c === c.id && x.act === a)
        if (!r) { r = { c: c.id, act: a, id: a.id, t: t.id, firstDo: null, bothDo: null, opened: false, start: w.time }; inter.set(key + Math.random(), r); T.inter++ }
        const cDo = a.phase === 'do', tDo = ta?.kind === 'interaction' && ta.partner === c.id && ta.phase === 'do'
        if ((cDo || tDo) && r.firstDo == null) r.firstDo = w.time
        if (cDo && tDo && r.bothDo == null) r.bothDo = w.time
      }
      // 멈춤: 걷는 중인데 길이 비었거나, 같은 걷기가 너무 오래
      const k = a ? `${a.kind}:${a.id}:${a.phase}:${a.dest}` : '-'
      if (seen[c.id]?.k !== k) seen[c.id] = { k, since: w.time }
      if (a?.phase === 'walk' && c.path.length === 0) { T.stuck++; note('stuck', `${seed} ${snap.time.hhmm} ${c.short} ${k}`) }
      if (a?.phase === 'walk' && w.time - seen[c.id].since > 30) { T.stuck++; note('stuck', `${seed} ${snap.time.hhmm} ${c.short} 30분째 ${k}`); seen[c.id].since = w.time }
    }
    // 끝난 같이 하기 정리
    for (const [key, r] of inter) {
      const c = w.chars[r.c]
      if (c.activity === r.act) continue
      if (r.bothDo == null) { T.noOpening++; const t = w.chars[r.t]; note('noOpening', `${seed} d${Math.floor(r.start / 1440)} ${snap.time.hhmm} ${r.id} ${c.short}(${r.act.phase})+${t.short} now:${c.activity?.id ?? '-'}/${t.activity?.id ?? '-'}:${t.activity?.phase ?? ''}`) }
      else T.waitMin.push(r.bothDo - r.firstDo)
      inter.delete(key)
    }
    // 화면: 틱 사이 프레임마다 겹침 벌리기 (App.vue spread 와 같은 계산, 부드럽게 따라가기는 빼고 목표값)
    const cur = computeTargets(snap)
    const chars = Object.fromEntries(snap.chars.map((c) => [c.id, c]))
    for (let s = 1; s <= SUB; s++) {
      const al = s / SUB
      const pos = {}
      for (const id of Object.keys(cur)) {
        const a = prev[id] ?? cur[id], b = cur[id]
        const route = a.hidden !== b.hidden ? [b] : frameRoute(a, b)
        const p = routeLength(route) > 700 ? b : pointOnRoute(route, al)
        pos[id] = { ...b, x: p.x, y: p.y, walking: b.pose === 'walk' }
      }
      const foot = (p) => (OLD ? p.baseY ?? p.y : p.pose !== 'walk' && p.baseY != null && p.baseY - p.y >= 0 && p.baseY - p.y <= 31 ? p.baseY : p.y)
      const items = Object.entries(pos).filter(([, p]) => !p.hidden).map(([id, p]) => (OLD ? { id, x: p.x, y: foot(p) } : stageItem(id, p.x, foot(p), p.walking, p.pose === 'lie')))
      // baseY 는 b 기준이라 걷는 중엔 실제 y 를 쓴다 (App 은 b.baseY 를 그대로 씀 → 아래에서 따로 센다)
      const want = spreadOffsets(items)
      T.frames++
      let anyStill = false
      for (const [id, p] of Object.entries(pos)) {
        if (p.hidden) continue
        const y = OLD ? p.baseY ?? p.y : foot(p) // 걷는 중 실제 발 높이는 p.y
        const off = OLD ? want[id] ?? 0 : fitOffset(p.x, y, want[id] ?? 0)
        if (Math.abs(off) < 1) continue
        T.maxOff = Math.max(T.maxOff, Math.abs(off))
        const x = p.x + off
        const home = roomAt(p.x, y), there = roomAt(x, y)
        const tag = `${seed} ${snap.time.hhmm} ${chars[id].short} ${p.pose} off=${off.toFixed(0)}`
        if (!p.walking && Math.abs(off) >= 8) {
          const byWalker = items.some((o) => o.id !== id && pos[o.id].walking && Math.abs(o.x - p.x) < 34 && Math.abs(o.y - y) <= 24)
          if (byWalker) { T.shoveStill++; anyStill = true; note('shoveStill', `${tag} @${chars[id].node}:${chars[id].object ?? '-'}`) } else T.stillStill++
        }
        if (flightAt(p.x, y)) { T.offStair++; note('offStair', `${tag} (계단 위에서 옆으로 밀림)`) }
        if (home && there !== home) {
          if (x < 40 || x > 960) { T.outHouse++; note('outHouse', `${tag} ${home}→집 밖 x=${x.toFixed(0)}`) }
          else { T.intoWall++; note('intoWall', `${tag} ${home}→${there ?? '벽/계단'} x=${x.toFixed(0)}`) }
        }
        if (p.pose === 'lie' && Math.abs(off) >= 8) { T.offBed++; note('offBed', tag) }
      }
      if (anyStill) T.shoveStillChars++
    }
    prev = cur
  }
}
const pct = (n) => `${((n / T.frames) * 100).toFixed(2)}% of frames`
const wm = T.waitMin.sort((a, b) => a - b)
console.log(`시드 ${seeds.length} × ${days}일, 화면 프레임 표본 ${T.frames}`)
console.log('\n[엔진]')
console.log(`다가가기 ${T.approach}회 · 상대가 움직여 다시 쫓아감 ${T.approachRetry} · 따라잡지 못하고 포기 ${T.approachLost}`)
console.log(`같이 하기 ${T.inter}회 · 둘 다 도착 못 하고 끝남(첫마디 없음) ${T.noOpening} · 도착 시간차 중앙값 ${wm[wm.length >> 1] ?? '-'}분, 최대 ${wm[wm.length - 1] ?? '-'}분`)
console.log(`걷기 멈춤/30분 넘게 걷기 ${T.stuck}`)
console.log('\n[화면: 겹침 벌리기]')
console.log(`포기 이유`, T.lostWhy); console.log(`가만히 있는 둘끼리 벌리기(정상) ${T.stillStill}`)
console.log(`지나가는 사람 때문에 가만히 있는 캐릭터가 8px 이상 밀린 프레임 ${T.shoveStillChars} (${pct(T.shoveStillChars)}), 최대 밀림 ${T.maxOff.toFixed(0)}px`)
console.log(`계단 위에서 옆으로 밀림 ${T.offStair} · 벽 너머/계단 칸으로 밀림 ${T.intoWall} · 집 밖으로 밀림 ${T.outHouse} · 누운 채 밀림 ${T.offBed}`)
for (const [k, v] of Object.entries(ex)) console.log(`  ${k}:\n    ${v.join('\n    ')}`)
