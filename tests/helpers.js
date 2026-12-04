import { loadData } from '../data/load-node.js'
import { createWorld } from '../src/engine/engine.js'

export const REF_SEED = 'momo'
export const data = () => loadData()
export const world = (opts = {}) => createWorld({ data: loadData(), seed: REF_SEED, ...opts })
export const clone = (o) => JSON.parse(JSON.stringify(o))
