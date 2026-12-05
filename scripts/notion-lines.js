// 노션 "어항 대사" 데이터베이스 ↔ data/lines.json 동기화.
//
//   npm run lines:pull            노션 → lines.json  ('사용 안 함' 줄은 빠짐)
//   npm run lines:pull -- --dry   바뀌는 줄 수만 보기
//   npm run lines:push            lines.json 에만 있는 줄을 노션에 추가 (이미 있는 줄은 건드리지 않음)
//
// 필요한 환경 변수 (또는 저장소 루트의 .env 파일):
//   NOTION_TOKEN      노션 통합(Integration) 토큰  — https://www.notion.so/profile/integrations
//   NOTION_LINES_DB   "어항 대사" 데이터베이스 id (주소의 32자리)
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { loadData } from '../data/load-node.js'
import { collectLineKeys } from '../src/engine/lineKeys.js'
import { nameMaps, linesToRows, rowsToLines, diffLines, formatLines, draftSet, rowId, slotOf } from './lib/lines-sync.js'

const root = new URL('../', import.meta.url)
const linesPath = new URL('data/lines.json', root)
const draftsDir = new URL('data/drafts/', root)

// .env 읽기 (process.loadEnvFile 은 Node 20.12+ 라서 직접 읽는다). 이미 있는 환경 변수가 우선.
const envFile = new URL('.env', root)
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
  }
}

const NOTION_VERSION = '2022-06-28'
const token = process.env.NOTION_TOKEN
const dbId = (process.env.NOTION_LINES_DB ?? '').replace(/-/g, '')
const [cmd, ...flags] = process.argv.slice(2)
const dry = flags.includes('--dry')

function die(msg) {
  console.error(msg)
  process.exit(1)
}

if (!['pull', 'push'].includes(cmd)) die('사용: node scripts/notion-lines.js pull|push [--dry]')
if (!token || !dbId) die('NOTION_TOKEN 과 NOTION_LINES_DB 가 필요합니다. 설정 방법은 docs/notion-lines.md 를 보세요.')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function notion(path, body, method = 'POST') {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://api.notion.com/v1/${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    }).catch((e) => die(`노션에 접속하지 못했습니다: ${e.cause?.message ?? e.message}`))
    if (res.status === 429 && attempt < 5) {
      await sleep(Number(res.headers.get('retry-after') ?? 1) * 1000)
      continue
    }
    const json = await res.json()
    if (!res.ok) die(`노션 API 오류 ${res.status}: ${json.message ?? JSON.stringify(json)}`)
    return json
  }
}

const plain = (prop) => (prop?.title ?? prop?.rich_text ?? []).map((t) => t.plain_text).join('')

async function fetchRows(nameToId) {
  const rows = []
  let cursor
  do {
    const page = await notion(`databases/${dbId}/query`, { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) })
    for (const p of page.results) {
      const pr = p.properties
      const speakerName = pr['캐릭터']?.select?.name
      const targetName = pr['상대']?.select?.name
      rows.push({
        text: plain(pr['대사']),
        key: plain(pr['상황 키']).trim(),
        speaker: speakerName ? nameToId[speakerName] ?? speakerName : '',
        target: targetName ? nameToId[targetName] ?? targetName : null,
        status: pr['상태']?.select?.name ?? '',
      })
    }
    cursor = page.has_more ? page.next_cursor : undefined
  } while (cursor)
  return rows
}

const data = loadData()
const { idToName, nameToId } = nameMaps(data.characters, data.places.npcs)
const current = JSON.parse(readFileSync(linesPath, 'utf8'))

if (cmd === 'pull') {
  const rows = await fetchRows(nameToId)
  const { lines, warnings } = rowsToLines(rows, current)
  warnings.forEach((w) => console.warn('⚠', w))
  const known = new Set(collectLineKeys(data).map((k) => k.key))
  const unknown = Object.keys(lines).filter((k) => !known.has(k))
  if (unknown.length) console.warn(`⚠ 엔진이 쓰지 않는 상황 키 (오타일 수 있음): ${unknown.join(', ')}`)
  const { added, removed } = diffLines(current, lines)
  console.log(`노션 ${rows.length}줄 → 추가 ${added} · 빠짐 ${removed}`)
  if (!dry) {
    writeFileSync(linesPath, formatLines(lines))
    console.log('data/lines.json 저장. npm run validate 로 확인해 보세요.')
  }
}

if (cmd === 'push') {
  const existing = await fetchRows(nameToId)
  const have = new Set(existing.map((r) => rowId(r.key, slotOf(r.speaker, r.target), r.text)))
  const drafts = existsSync(draftsDir)
    ? draftSet(...readdirSync(draftsDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(f, draftsDir), 'utf8'))))
    : new Set()
  const whyByKey = Object.fromEntries(collectLineKeys(data).map((k) => [k.key, k.why.join(' / ')]))
  const todo = linesToRows(current, { whyByKey, drafts }).filter((r) => !have.has(rowId(r.key, slotOf(r.speaker, r.target), r.text)))
  console.log(`노션에 없는 줄 ${todo.length}개${dry ? ' (--dry: 올리지 않음)' : ' 올리는 중…'}`)
  if (!dry) {
    const rt = (s) => [{ text: { content: s } }]
    for (const [i, r] of todo.entries()) {
      await notion('pages', {
        parent: { database_id: dbId },
        properties: {
          대사: { title: rt(r.text) },
          '상황 키': { rich_text: rt(r.key) },
          캐릭터: { select: { name: idToName[r.speaker] ?? r.speaker } },
          ...(r.target ? { 상대: { select: { name: idToName[r.target] ?? r.target } } } : {}),
          '언제 나오나': { rich_text: rt(r.why) },
          상태: { select: { name: r.status } },
        },
      })
      if ((i + 1) % 50 === 0) console.log(`  ${i + 1}/${todo.length}`)
      await sleep(350) // 노션 제한: 초당 약 3회
    }
    console.log('완료')
  }
}
