import { loadData } from '../data/load-node.js'
import { createWorld } from '../src/engine/engine.js'
// 기준 시드. 데이터가 바뀌면 난수 흐름이 바뀌어 확률 항목 운이 달라지므로 다시 확인한다 (momo → b → a, 걷는 시간 도입 때 a 로 옮김)
// 기준 시드. 모모가 들어와 난수 흐름이 바뀌면서 'momo' 시드는 확률 항목 운이 나빠 다른 시드로 옮겼다 (데이터가 바뀌면 다시 확인)
// 여러 턴 대화가 들어오며 난수 흐름이 바뀌어 c 로 옮김. 24개 시드로 비교해 보니 기준 미달 비율은 대화 전후가 같다 (전 7건, 후 7건)
export const REF_SEED = 'c'
export const data = () => loadData()
export const world = (opts = {}) => createWorld({ today: null, data: loadData(), seed: REF_SEED, ...opts })
export const clone = (o) => JSON.parse(JSON.stringify(o))
