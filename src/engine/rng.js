// 시드 고정 PRNG (mulberry32 + xmur3 해시). 같은 시드 → 같은 수열.

function hashSeed(seed) {
  const str = String(seed)
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) | 0
}

export function createRng(seed = 1) {
  let a = hashSeed(seed)

  function next() {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  return {
    next,
    /** [min, max) 실수 */
    float: (min, max) => min + (max - min) * next(),
    /** [min, max] 정수 */
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    /** 가중치 뽑기. weightOf(item) >= 0 */
    weighted(items, weightOf) {
      let total = 0
      for (const it of items) total += Math.max(0, weightOf(it))
      if (total <= 0) return items[0]
      let r = next() * total
      for (const it of items) {
        r -= Math.max(0, weightOf(it))
        if (r < 0) return it
      }
      return items[items.length - 1]
    },
    getState: () => a,
    setState: (s) => { a = s | 0 },
  }
}
