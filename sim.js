#!/usr/bin/env node
// CLI 시뮬레이터 — node sim.js [seed] [days] [--quiet] [--min-importance=N]
import { loadData } from './data/load-node.js'
import { createWorld } from './src/engine/engine.js'
import { formatEntry } from './src/engine/log.js'
import { summarize, checkCriteria } from './src/engine/stats.js'
import { validateData } from './src/engine/validate.js'

const args = process.argv.slice(2)
const flags = args.filter((a) => a.startsWith('--'))
const pos = args.filter((a) => !a.startsWith('--'))
const seed = pos[0] ?? 'momo'
const days = Number(pos[1] ?? 7)
const quiet = flags.includes('--quiet')
const minImp = Number(flags.find((f) => f.startsWith('--min-importance='))?.split('=')[1] ?? 1)

const data = loadData()
const { errors, warnings } = validateData(data)
for (const wmsg of warnings) console.warn(`[경고] ${wmsg}`)
if (errors.length) {
  for (const e of errors) console.error(`[오류] ${e}`)
  process.exit(1)
}

const world = createWorld({ data, seed, maxLogs: Infinity })
let lastDay = 0
world.listeners.push((e, kind) => {
  if (quiet || e.importance < minImp) return
  if (kind === 'speech') {
    const sp = e.speech
    return console.log(`      └ ${world.chars[sp.speaker].short} 「${sp.style === 'gesture' ? `(${sp.text})` : sp.text}」`)
  }
  if (e.day !== lastDay) {
    lastDay = e.day
    console.log(`\n═══ ${e.day}일째 ═══`)
  }
  console.log(formatEntry(e))
})
world.tick(days * 1440)

const sm = summarize(world)
const fmt = (m) => (m == null ? '-' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
console.log(`\n\n████ 통계 (시드 ${seed}, ${days}일) ████`)
for (const r of Object.values(sm)) {
  console.log(`\n■ ${r.name}`)
  console.log('  행동 분포 상위 10 (시간 기준)')
  for (const a of r.topActions) console.log(`    ${a.label.padEnd(14, '　')} ${String(a.min).padStart(5)}분  ${a.pct}%`)
  console.log(`  깨어 있는 집 안 시간: 혼자 ${r.alonePct}% / 같이 ${r.withPct}%`)
  console.log(`  방별 체류: ${r.rooms.map((x) => `${world.rooms.get(x.id)?.label ?? x.id} ${x.pct}%`).join(', ')}`)
  console.log(`  외출 ${r.outings}회 · 평균 기상 ${fmt(r.wakeAvg)} · 옷차림 ${r.outfit}번`)
  const ini = Object.entries(r.initiated).map(([k, v]) => `${k} ${v}`).join(', ') || '-'
  const rec = Object.entries(r.received).map(([k, v]) => `${k} ${v}`).join(', ') || '-'
  console.log(`  상호작용 (건 쪽): ${ini}`)
  console.log(`  상호작용 (받은 쪽): ${rec}`)
}
console.log('\n■ 일기')
for (const d of world.diary) console.log(`  ${d.day}일째: ${d.items.map((i) => `${i.hhmm} ${i.text}`).join(' / ')}`)
console.log(`\n■ 사건: ${Object.entries(world.stats.events).map(([k, v]) => `${k} ${v}`).join(', ') || '-'}`)

console.log('\n■ 1단계 완료 기준 점검')
const crit = checkCriteria(world)
for (const c of crit) console.log(`  ${c.ok ? '✔' : '✘'} ${c.text}  (${c.detail})`)
console.log(`  → ${crit.filter((c) => c.ok).length}/${crit.length} 통과`)
