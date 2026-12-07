// B 묶음 빈도 점검: 시드 여러 개 × N일, 둘·여럿 활동이 하루 몇 번 나오는지
import { loadData } from '../data/load-node.js'
import { createWorld } from '../src/engine/engine.js'
const IDS = ['braid_hair', 'tei_braid_hair', 'bake_cookies', 'lap_pillow', 'comb_hair', 'dagger_lesson', 'pose_for_painting', 'chop_wood',
  'sing_for_all', 'hear_song_all', 'board_game_night', 'join_boardgame', 'family_dinner', 'join_dinner', 'spar', 'zone_out', 'sit_by_fire', 'eat_meal', 'cook']
const seeds = (process.argv[2] ?? 'a,b,c,d').split(','), days = +(process.argv[3] ?? 14)
const tot = {}
let gathers = []
for (const seed of seeds) {
  const w = createWorld({ today: null, data: loadData(), seed })
  w.tick(days * 1440)
  for (const c of w.list) for (const id of IDS) {
    const n = w.stats.chars[c.id].actionCount[id] ?? 0
    if (n) (tot[id] ??= {})[c.short] = ((tot[id] ??= {})[c.short] ?? 0) + n
  }
  gathers = gathers.concat(w.logs.filter((e) => e.kind === 'gather').map((e) => `${seed} d${e.day} ${e.hhmm} ${e.text}`))
}
const per = (n) => (n / seeds.length / days).toFixed(2)
for (const id of IDS) console.log(id.padEnd(18), Object.entries(tot[id] ?? {}).map(([k, v]) => `${k} ${per(v)}`).join('  '))
console.log('\n모임 로그 예시:'); console.log(gathers.slice(-12).join('\n'))
