// 무대 거리로 연결마다 걷는 시간을 계산해 data/places.json links 의 세 번째 값에 적는다.
// 무대 배치(layout.js)나 계단 위치를 바꾼 뒤 실행: npm run walk-minutes
import { readFileSync, writeFileSync } from 'node:fs'
import { walkMinutes } from '../src/stage/routes.js'

const path = new URL('../data/places.json', import.meta.url)
const src = readFileSync(path, 'utf8')
const places = JSON.parse(src)
places.links = places.links.map(([a, b]) => [a, b, walkMinutes(a, b)])
// links 는 한 줄에 몇 개씩 보기 좋게 쓴다 (나머지는 원래 모양 유지)
const linkText = places.links.map((l) => `    ${JSON.stringify(l).replace(/,/g, ', ')}`).join(',\n')
const out = src.replace(/"links": \[[\s\S]*?\n  \]/, `"links": [\n${linkText}\n  ]`)
writeFileSync(path, out)
for (const [a, b, m] of places.links) console.log(`${a} ↔ ${b}: ${m}분`)
