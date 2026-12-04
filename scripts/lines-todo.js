// 엔진이 쓰는 대사 상황 키 목록을 lines-todo.md 로 뽑는다. 사용: npm run lines-todo
import { writeFileSync } from 'node:fs'
import { loadData } from '../data/load-node.js'
import { collectLineKeys } from '../src/engine/lineKeys.js'

const data = loadData()
const names = Object.fromEntries(data.characters.characters.map((c) => [c.id, c.short ?? c.name]))
names.default = '공통(default)'
const keys = collectLineKeys(data)
const isTodo = (arr) => !arr || arr.every((s) => s === '(임시)' || s === '…')

let todo = 0
const rows = keys.map(({ key, speakers, why }) => {
  const entry = data.lines[key] ?? {}
  const who = speakers.map((s) => {
    const t = isTodo(entry[s])
    if (t && !(s === 'tei' && entry[s]?.[0] === '…')) todo++
    return `${t ? '☐' : '☑'} ${names[s] ?? s}`
  })
  return `| \`${key}\` | ${why.join('<br>')} | ${who.join(' · ')} |`
})

const md = `# 대사 작성 목록 (lines-todo)

> \`npm run lines-todo\` 로 다시 만들 수 있습니다. 문장은 \`data/lines.json\` 에 씁니다.

- 형식: \`"상황 키": { "캐릭터id": ["문장1", "문장2"], "default": ["..."] }\` — 여러 문장을 넣으면 그중 하나가 무작위로 나옵니다.
- 토큰: \`{name}\` 말하는 사람, \`{target}\` 상대, \`{item}\` 물건 (꽂힌 행동 이름 등)
- 조사 자동 교정: \`이(가)\` \`을(를)\` \`은(는)\` \`와(과)\` \`(으)로\` 로 쓰면 받침에 맞게 바뀝니다.
- 테이는 기본값이 \`"…"\` 입니다. 그대로 두거나 짧은 말을 넣어도 되고, 엔진이 일정 확률로 \`…\`/제스처로 바꿉니다 (acts_not_words 특성).
- ☐ = 아직 \`(임시)\` / ☑ = 작성됨. 지금 채울 곳: **${todo}칸**

| 상황 키 | 언제 나오나 | 말하는 캐릭터 |
|---|---|---|
${rows.join('\n')}
`
writeFileSync(new URL('../lines-todo.md', import.meta.url), md)
console.log(`lines-todo.md 생성: 상황 키 ${keys.length}개, 채울 칸 ${todo}개`)
