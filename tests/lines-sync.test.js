import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { linesToRows, rowsToLines, formatLines, draftSet, diffLines, nameMaps, STATUS } from '../scripts/lib/lines-sync.js'

const sample = {
  chat_start: { khice: ['안녕!', '뭐 해?'], 'tei>khice': ['…응.'], default: ['(대화)'] },
  sleep: { momo: ['졸려...'] },
}

test('lines → 행 → lines 왕복이 같다', () => {
  const rows = linesToRows(sample)
  assert.equal(rows.length, 5)
  const pair = rows.find((r) => r.text === '…응.')
  assert.equal(pair.speaker, 'tei')
  assert.equal(pair.target, 'khice')
  assert.deepEqual(rowsToLines(rows, sample).lines, sample)
})

test("'사용 안 함'·빈 문장은 빠지고, 새 줄은 뒤에 붙는다", () => {
  const rows = linesToRows(sample)
  rows.find((r) => r.text === '뭐 해?').status = STATUS.unused
  rows.push({ text: '  새 대사  ', key: 'chat_start', speaker: 'khice', target: null, status: STATUS.draft })
  rows.push({ text: '', key: 'sleep', speaker: 'momo', target: null })
  rows.push({ text: '새 키', key: 'brand_new', speaker: 'momo', target: null })
  const { lines } = rowsToLines(rows, sample)
  assert.deepEqual(lines.chat_start.khice, ['안녕!', '새 대사'])
  assert.deepEqual(Object.keys(lines), ['chat_start', 'sleep', 'brand_new'])
  assert.deepEqual(diffLines(sample, lines), { added: 2, removed: 1 })
})

test('같은 문장 중복은 하나만, 키 없는 줄은 경고', () => {
  const rows = [
    { text: 'a', key: 'k', speaker: 'momo' },
    { text: 'a', key: 'k', speaker: 'momo' },
    { text: 'b', key: '', speaker: 'momo' },
  ]
  const { lines, warnings } = rowsToLines(rows)
  assert.deepEqual(lines, { k: { momo: ['a'] } })
  assert.equal(warnings.length, 1)
})

test('초안 목록에 있는 줄은 Claude 초안 상태', () => {
  const rows = linesToRows(sample, { drafts: draftSet({ sleep: { momo: ['졸려...'] } }) })
  assert.equal(rows.find((r) => r.key === 'sleep').status, STATUS.draft)
  assert.equal(rows.find((r) => r.text === '안녕!').status, STATUS.original)
})

test('formatLines 는 저장소 lines.json 모양을 그대로 만든다', () => {
  const text = readFileSync(new URL('../data/lines.json', import.meta.url), 'utf8')
  assert.equal(formatLines(JSON.parse(text)), text)
})

test('캐릭터 이름 ↔ id', () => {
  const chars = JSON.parse(readFileSync(new URL('../data/characters.json', import.meta.url), 'utf8'))
  const { idToName, nameToId } = nameMaps(chars)
  assert.equal(idToName.khice, '키체')
  assert.equal(nameToId['공통'], 'default')
})
