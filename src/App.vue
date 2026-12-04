<template>
  <div class="app" :class="{ 'sheet-open': sheetOpen }">
    <header class="topbar">
      <h1>돌의 집</h1>
      <p class="clock" aria-label="게임 시각">
        <span class="day">{{ snapshot.time.day }}일째</span>
        <span class="hhmm">{{ snapshot.time.hhmm }}</span>
        <span class="meta">{{ snapshot.time.slot }} · {{ snapshot.time.weather }}</span>
      </p>
      <div class="speed" role="group" aria-label="시간 속도">
        <button v-for="s in speeds" :key="s.v" type="button" :aria-pressed="speed === s.v" :class="{ on: speed === s.v }"
                @click="setSpeed(s.v)">{{ s.label }}</button>
      </div>
    </header>

    <main ref="stageWrap" class="stage-wrap" @pointerdown="userPanned" @wheel.passive="userPanned" @touchstart.passive="userPanned">
      <StoneStage :ui-scale="uiScale" :snapshot="snapshot" :positions="positions" :bubbles="bubbles" :reduced-motion="reducedMotion"
                  :room-labels="roomLabels" @select="selectedId = $event" />
      <p v-if="outsideNames" class="outside-note">밖에 나간 사람: {{ outsideNames }}</p>
      <p v-if="speed === 0" class="paused-note">일시정지</p>
    </main>

    <LogPanel :entries="feed" :diary="diary" :open="sheetOpen" @toggle="sheetOpen = !sheetOpen" @reset="resetWorld" />

    <CharacterCard v-if="selected" :c="selected" @close="selectedId = null" />
    <CatchUpModal v-if="catchup" :highlights="catchup.highlights" :ticks="catchup.ticks" :capped="catchup.capped"
                  @close="catchup = null" />
  </div>
</template>

<script>
import data from '../data/index.js'
import { createWorld } from './engine/engine.js'
import { computeTargets } from './stage/positions.js'
import { loadSave, writeSave, clearSave } from './game/save.js'
import StoneStage from './components/StoneStage.vue'
import LogPanel from './components/LogPanel.vue'
import CharacterCard from './components/CharacterCard.vue'
import CatchUpModal from './components/CatchUpModal.vue'

const TICK_MS = 1000
const BUBBLE_MS = 3200
const MAX_BUBBLES = 2
const FEED_MAX = 400
const SAVE_EVERY_MS = 60 * 1000

export default {
  name: 'App',
  components: { StoneStage, LogPanel, CharacterCard, CatchUpModal },
  data() {
    return {
      snapshot: null,
      positions: {},
      bubbles: [],
      feed: [],
      diary: [],
      speed: 1,
      speeds: [{ v: 0, label: '일시정지' }, { v: 1, label: '1x' }, { v: 3, label: '3x' }],
      selectedId: null,
      catchup: null,
      sheetOpen: false,
      reducedMotion: false,
      uiScale: 1,
      roomLabels: Object.fromEntries(data.places.rooms.map((r) => [r.id, r.label])),
    }
  },
  computed: {
    selected() { return this.snapshot?.chars.find((c) => c.id === this.selectedId) ?? null },
    outsideNames() {
      return this.snapshot.chars.filter((c) => c.node === 'outside').map((c) => `${c.short}(${c.activity?.label ?? '외출'})`).join(', ')
    },
  },
  created() {
    // 엔진은 반응형으로 만들지 않는다 (스냅샷만 화면에 넘긴다)
    this.world = null
    this.prev = {}
    this.cur = {}
    this.acc = 0
    this.lastTs = 0
    this.walkFrame = 0
    this.boot()
  },
  mounted() {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    this.reducedMotion = !!mq?.matches
    this.onResize = () => { this.uiScale = window.innerWidth < 760 ? 1.15 : 1 }
    this.onResize()
    window.addEventListener('resize', this.onResize)
    // 모바일: 무대를 가로로 넓게 두고 가운데부터 보여 준다
    this.$nextTick(() => {
      const el = this.$refs.stageWrap
      if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
    })
    this.raf = requestAnimationFrame(this.frame)
    this.saveTimer = setInterval(this.save, SAVE_EVERY_MS)
    this.onVis = () => { if (document.visibilityState === 'hidden') this.save() }
    document.addEventListener('visibilitychange', this.onVis)
    window.addEventListener('pagehide', this.save)
  },
  beforeUnmount() {
    cancelAnimationFrame(this.raf)
    clearInterval(this.saveTimer)
    document.removeEventListener('visibilitychange', this.onVis)
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('pagehide', this.save)
  },
  methods: {
    boot(fresh = false) {
      const saved = fresh ? null : loadSave()
      let world
      let away = 0
      if (saved?.state) {
        try {
          world = createWorld({ data, seed: saved.seed })
          world.importState(saved.state)
          away = Date.now() - saved.savedAt
          this.speed = saved.speed ?? 1
        } catch {
          world = null
        }
      }
      if (!world) world = createWorld({ data, seed: `momo-${Date.now()}` })
      this.attach(world)
      if (away > 60 * 1000) this.runCatchUp(away)
    },
    attach(world) {
      this.world = world
      this.feed = world.logs.slice(-120)
      this.diary = [...world.diary]
      this.bubbles = []
      world.listeners.push((e, kind) => this.onLog(e, kind))
      this.snapshot = world.snapshot()
      this.cur = this.targets(this.snapshot)
      this.prev = this.cur
      this.positions = this.cur
    },
    runCatchUp(ms) {
      this.muted = true
      const res = this.world.catchUp(ms)
      this.muted = false
      this.feed = this.world.logs.slice(-120)
      this.diary = [...this.world.diary]
      this.snapshot = this.world.snapshot()
      this.cur = this.prev = this.positions = this.targets(this.snapshot)
      if (res.highlights.length) this.catchup = res
      this.save()
    },
    onLog(e, kind) {
      if (this.muted) return
      // 'speech' 는 이미 받은 로그 줄에 대사가 붙었다는 알림 → 말풍선만 띄운다
      if (kind !== 'speech') {
        this.feed.push(e)
        if (this.feed.length > FEED_MAX) this.feed.splice(0, this.feed.length - FEED_MAX)
      }
      if (e.speech) {
        const now = performance.now()
        this.bubbles = this.bubbles.filter((b) => b.until > now && b.speaker !== e.speech.speaker)
        if (this.bubbles.length < MAX_BUBBLES) this.bubbles.push({ ...e.speech, until: now + BUBBLE_MS * (this.speed === 3 ? 0.7 : 1) })
      }
    },
    targets(snap) {
      const t = computeTargets(snap)
      for (const id of Object.keys(t)) {
        const before = this.cur[id]
        t[id].facing = before && Math.abs(t[id].x - before.x) > 0.5 ? Math.sign(t[id].x - before.x) : before?.facing ?? 1
      }
      return t
    },
    step() {
      this.world.tick(1)
      const snap = this.world.snapshot()
      this.prev = this.cur
      this.cur = this.targets(snap)
      this.snapshot = snap
      if (this.diary.length !== this.world.diary.length) this.diary = [...this.world.diary]
    },
    frame(ts) {
      const dt = this.lastTs ? ts - this.lastTs : 0
      this.lastTs = ts
      // 탭이 오래 숨겨져 있었다면 부재 따라잡기
      if (dt > 60 * 1000 && this.speed > 0) {
        this.runCatchUp(dt * this.speed)
      } else if (this.speed > 0) {
        this.acc += Math.min(dt, 1000) * this.speed
        let n = 0
        while (this.acc >= TICK_MS && n < 10) { this.acc -= TICK_MS; this.step(); n++ }
        if (this.acc > TICK_MS) this.acc = 0
      }
      const alpha = this.speed > 0 ? Math.min(1, this.acc / TICK_MS) : 1
      this.walkFrame = Math.floor(ts / 260) % 2
      const pos = {}
      for (const id of Object.keys(this.cur)) {
        const a = this.prev[id] ?? this.cur[id]
        const b = this.cur[id]
        const far = Math.abs(a.x - b.x) > 300 || a.hidden !== b.hidden
        pos[id] = {
          ...b,
          x: far ? b.x : a.x + (b.x - a.x) * alpha,
          y: far ? b.y : a.y + (b.y - a.y) * alpha,
          frame: b.pose === 'walk' ? this.walkFrame : 0,
        }
      }
      this.positions = pos
      const now = performance.now()
      if (this.bubbles.some((b) => b.until <= now)) this.bubbles = this.bubbles.filter((b) => b.until > now)
      this.follow(ts)
      this.raf = requestAnimationFrame(this.frame)
    },
    userPanned() { this.lastPan = performance.now(); this.camX = null },
    // 모바일: 손을 떼고 6초가 지나면 깨어 있는 캐릭터들 쪽으로 천천히 따라간다
    follow(ts) {
      const el = this.$refs.stageWrap
      if (!el || el.scrollWidth <= el.clientWidth + 4) return
      if (ts - (this.lastPan ?? -1e9) < 6000) return
      const all = Object.values(this.positions).filter((p) => !p.hidden)
      const awake = all.filter((p) => p.pose !== 'lie')
      const sel = this.selected && this.positions[this.selectedId] && !this.positions[this.selectedId].hidden
        ? [this.positions[this.selectedId]] : awake.length ? awake : all
      if (!sel.length) return
      const cx = sel.reduce((a, p) => a + p.x, 0) / sel.length
      const max = el.scrollWidth - el.clientWidth
      const target = Math.max(0, Math.min(max, (cx / 1000) * el.scrollWidth - el.clientWidth / 2))
      // scrollLeft 는 정수로 반올림되므로 소수 위치를 따로 들고 간다
      this.camX = this.camX ?? el.scrollLeft
      const d = target - this.camX
      if (Math.abs(d) < 1) return
      this.camX += d * 0.05
      el.scrollLeft = Math.round(this.camX)
    },
    setSpeed(v) {
      this.speed = v
      this.acc = 0
      this.save()
    },
    save() {
      if (this.world) writeSave(this.world, this.speed)
    },
    resetWorld() {
      clearSave()
      this.selectedId = null
      this.catchup = null
      this.boot(true)
      this.save()
    },
  },
}
</script>
