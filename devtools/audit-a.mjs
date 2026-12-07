// 하루 평균 활동 횟수 (시드 4개 × 14일). node devtools/audit-a.mjs
import { world } from '../tests/helpers.js'
const seeds = ['a', 'b', 'c', 'd'], days = 14, sum = {}
for (const seed of seeds) {
  const w = world({ seed }).tick(1440 * days)
  for (const c of w.list) for (const [id, n] of Object.entries(w.stats.chars[c.id].actionCount)) { sum[c.id] ??= {}; sum[c.id][id] = (sum[c.id][id] ?? 0) + n / seeds.length / days }
}
for (const [cid, m] of Object.entries(sum)) {
  const rows = Object.entries(m).sort((a, b) => b[1] - a[1])
  console.log(`${cid} (종류 ${rows.length}) ` + rows.slice(0, 6).map(([id, n]) => `${id} ${n.toFixed(1)}`).join(', '))
}
