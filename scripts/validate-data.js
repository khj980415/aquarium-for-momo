// 사용: npm run validate
import { loadData } from '../data/load-node.js'
import { validateData } from '../src/engine/validate.js'

const { errors, warnings } = validateData(loadData())
for (const w of warnings) console.warn(`[경고] ${w}`)
for (const e of errors) console.error(`[오류] ${e}`)
console.log(errors.length ? `\n오류 ${errors.length}개, 경고 ${warnings.length}개` : `\n데이터 이상 없음 (경고 ${warnings.length}개)`)
process.exit(errors.length ? 1 : 0)
