// lines.json 에 빠진 상황 키를 "(임시)" 자리표시로 채운다. 이미 쓴 문장은 건드리지 않는다.
// 사용: node scripts/gen-lines-skeleton.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { loadData } from '../data/load-node.js'
import { collectLineKeys } from '../src/engine/lineKeys.js'

const path = new URL('../data/lines.json', import.meta.url)
const data = existsSync(path) ? loadData() : { ...loadDataWithoutLines() }
function loadDataWithoutLines() {
  const read = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), 'utf8'))
  return { characters: read('characters'), actions: read('actions'), interactions: read('interactions'), places: read('places'), events: read('events'), lines: {} }
}
const lines = data.lines ?? {}
let added = 0
for (const { key, speakers } of collectLineKeys(data)) {
  lines[key] ??= {}
  for (const s of speakers) {
    if (lines[key][s]) continue
    lines[key][s] = [s === 'tei' ? '…' : '(임시)']
    added++
  }
}
// 키 하나에 한 줄씩 — 사람이 직접 고치기 쉽게
const body = Object.entries(lines)
  .map(([k, v]) => `  ${JSON.stringify(k)}: { ${Object.entries(v).map(([s, arr]) => `${JSON.stringify(s)}: ${JSON.stringify(arr)}`).join(', ')} }`)
  .join(',\n')
writeFileSync(path, `{\n${body}\n}\n`)
console.log(`lines.json: 자리표시 ${added}개 추가`)
