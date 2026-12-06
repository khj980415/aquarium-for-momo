// 무대 공용: 기분에 따라 가끔 혼자 감정 아이콘을 띄운다 (화면 전용, 시뮬레이션 결과엔 영향 없음)
// 엔진이 띄운 감정(w.emote)이 있으면 그게 먼저다.
import { MOOD_EMOTES } from '../stage/emotes.js'

const TICK = 500 // ms
const CHANCE = 0.022 // 0.5초마다 → 평균 약 23초에 한 번
const SHOW_MS = 2800

export default {
  data: () => ({ ambient: {}, emoteNow: 0 }),
  mounted() {
    this.emoteTimer = setInterval(() => this.rollAmbient(), TICK)
  },
  beforeUnmount() { clearInterval(this.emoteTimer) },
  methods: {
    rollAmbient() {
      const now = performance.now()
      this.emoteNow = now
      const next = {}
      for (const c of this.snapshot?.chars ?? []) {
        const cur = this.ambient[c.id]
        if (cur && cur.until > now) { next[c.id] = cur; continue }
        if (c.asleep || c.emote || c.moving) continue
        const pool = MOOD_EMOTES[c.mood]
        if (pool && Math.random() < CHANCE) next[c.id] = { kind: pool[Math.floor(Math.random() * pool.length)], until: now + SHOW_MS, key: now }
      }
      this.ambient = next
    },
    /** 지금 머리 위에 띄울 감정 → { kind, key } | null */
    emoteFor(c) {
      if (c.asleep) return { kind: 'zzz', key: 'sleep' }
      if (c.emote) return { kind: c.emote.kind, key: `e${c.emote.from}-${c.emote.kind}` }
      const a = this.ambient[c.id]
      return a ? { kind: a.kind, key: `a${a.key}` } : null
    },
  },
}
