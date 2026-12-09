// 브라우저 확장 빌드: extension/ + 스프라이트 + 대사 일부 → dist-extension/
// 크롬/웨일 확장 관리 → 개발자 모드 → "압축해제된 확장 프로그램 로드" 로 dist-extension 폴더를 고른다.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'dist-extension')
const CHARS = ['khice', 'tei', 'momo', 'thancred']
const POSES = ['stand', 'walk1', 'walk2', 'sit', 'lie']
// content.js 의 LINE_SETS 에서 쓰는 활동만
const ACTS = ['look_outside', 'stretch', 'zone_out', 'big_gesture', 'sit_by_fire', 'chin_on_hand_window', 'nap', 'chat_good']

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(join(root, 'extension'), out, { recursive: true })

for (const c of CHARS) {
  mkdirSync(join(out, 'sprites', c), { recursive: true })
  for (const p of POSES) cpSync(join(root, 'public/sprites', c, `${p}.png`), join(out, 'sprites', c, `${p}.png`))
}
mkdirSync(join(out, 'icons'), { recursive: true })
for (const f of ['favicon-32.png', 'icon-192.png']) cpSync(join(root, 'public/icons', f), join(out, 'icons', f))

// 대사: 말줄임표만 있는 줄, {이름} 같은 빈칸이 있는 줄은 뺀다 (상대가 없는 혼잣말만)
const all = JSON.parse(readFileSync(join(root, 'data/lines.json'), 'utf8'))
const keep = (t) => typeof t === 'string' && !/[{}]/.test(t) && /[^.…\s]/.test(t)
const lines = {}
for (const act of ACTS) {
  if (!all[act]) continue
  lines[act] = {}
  for (const c of CHARS) {
    const arr = (all[act][c] ?? []).filter(keep)
    if (arr.length) lines[act][c] = arr
  }
}
writeFileSync(join(out, 'lines.json'), JSON.stringify(lines))
console.log('dist-extension/ 완료')
