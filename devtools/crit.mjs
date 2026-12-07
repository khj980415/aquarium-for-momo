import { world } from '../tests/helpers.js'
import { checkCriteria } from '../src/engine/stats.js'
const seeds = process.argv[2]?.split(',') ?? ['c','a','b','d','e','f','g','h']
const fails = {}
for (const seed of seeds) for (const r of checkCriteria(world({ seed }).tick(1440 * 7))) if (!r.ok) (fails[r.text] ??= []).push(`${seed}: ${r.detail}`)
console.log(JSON.stringify(fails, null, 1))
