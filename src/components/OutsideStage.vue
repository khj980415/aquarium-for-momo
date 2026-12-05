<template>
  <svg class="stage outside-stage" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="xMidYMid meet" role="img"
       :aria-label="`${spot.label}. ${time.slot}, ${time.weather}. ${here.length ? here.map((c) => c.short).join(', ') + ' 있음' : '아무도 없음'}`">
    <defs>
      <linearGradient :id="`sky-${spot.id}`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="sky[0]" />
        <stop offset="1" :stop-color="sky[1]" />
      </linearGradient>
      <linearGradient id="spa-water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#9fd6d2" stop-opacity="0.7" />
        <stop offset="1" stop-color="#4f9aa0" stop-opacity="0.95" />
      </linearGradient>
    </defs>

    <!-- 하늘 -->
    <rect x="0" y="0" :width="W" :height="GROUND" :fill="`url(#sky-${spot.id})`" />
    <g v-if="night" class="stars">
      <circle v-for="s in stars" :key="s.i" :cx="s.x" :cy="s.y" :r="s.r" fill="#fff" :opacity="s.o" />
    </g>

    <!-- 장소별 배경 -->
    <template v-if="spot.id === 'spa'">
      <!-- 먼 산 -->
      <path :d="`M0 ${GROUND - 120} L140 ${GROUND - 210} L260 ${GROUND - 140} L420 ${GROUND - 250} L600 ${GROUND - 130} L760 ${GROUND - 220} L1000 ${GROUND - 120} V${GROUND} H0Z`" :fill="shade('#55606a')" />
      <rect x="0" :y="GROUND" :width="W" :height="H - GROUND" :fill="shade('#5b5148')" />
      <!-- 나무 울타리 -->
      <g :fill="shade('#7a5a3c')">
        <rect v-for="i in 26" :key="`f${i}`" :x="i * 40 - 30" :y="GROUND - 70" width="16" height="72" rx="3" />
        <rect x="0" :y="GROUND - 54" :width="W" height="8" />
      </g>
      <!-- 탕 -->
      <ellipse :cx="POOL.cx" :cy="POOL.cy" :rx="POOL.rx + 26" :ry="POOL.ry + 18" :fill="shade('#6e6a64')" />
      <ellipse v-for="r in rocks" :key="`r${r.i}`" :cx="r.x" :cy="r.y" :rx="r.rx" :ry="r.ry" :fill="shade(r.c)" />
      <ellipse :cx="POOL.cx" :cy="POOL.cy" :rx="POOL.rx" :ry="POOL.ry" :fill="shade('#3e7f86')" />
      <!-- 등불 -->
      <g :transform="`translate(860,${GROUND - 20})`">
        <rect x="-6" y="-60" width="12" height="60" :fill="shade('#4a3a2c')" />
        <rect x="-18" y="-96" width="36" height="38" rx="6" :fill="night || time.slot === '저녁' ? '#ffcf86' : shade('#d9c7a6')" />
        <ellipse v-if="night || time.slot === '저녁'" cx="0" cy="-77" rx="70" ry="50" fill="#ffcf86" opacity="0.14" />
      </g>
    </template>

    <template v-else>
      <!-- 아직 단순한 장소: 땅 색과 몇 가지 모양만 (2단계에서 꾸민다) -->
      <rect x="0" :y="GROUND" :width="W" :height="H - GROUND" :fill="shade(plain.ground)" />
      <path :d="`M0 ${GROUND}H${W}`" :stroke="shade(plain.line)" stroke-width="4" />
      <template v-if="spot.id === 'lake'">
        <ellipse cx="500" :cy="GROUND + 90" rx="420" ry="70" :fill="shade('#4b86b0')" />
      </template>
      <template v-else-if="spot.id === 'forest'">
        <g v-for="t in trees" :key="`t${t.i}`" :transform="`translate(${t.x},${GROUND + 6})`">
          <rect x="-8" y="-60" width="16" height="60" :fill="shade('#4a3524')" />
          <polygon :points="`0,${-60 - t.h} ${-t.w},-50 ${t.w},-50`" :fill="shade('#2f5a3a')" />
        </g>
      </template>
      <template v-else-if="spot.id === 'market'">
        <g v-for="(st, i) in stalls" :key="`s${i}`" :transform="`translate(${st.x},${GROUND})`">
          <rect x="-70" y="-90" width="140" height="90" :fill="shade('#7a5a3c')" />
          <path d="M-84 -90 L84 -90 L70 -120 L-70 -120Z" :fill="shade(st.c)" />
          <rect x="-70" y="-46" width="140" height="10" :fill="shade('#5a4030')" />
        </g>
      </template>
      <template v-else>
        <g v-for="g in grass" :key="`g${g.i}`" :transform="`translate(${g.x},${g.y})`">
          <path d="M0 0 l-4 -14 M0 0 l0 -18 M0 0 l5 -13" :stroke="shade('#3f6e34')" stroke-width="3" stroke-linecap="round" />
        </g>
      </template>
    </template>

    <!-- 비·눈 -->
    <g v-if="drops.length" class="weather" :class="time.weather === '눈' ? 'snow' : 'rain'">
      <template v-for="d in drops" :key="d.i">
        <line v-if="time.weather === '비'" :x1="d.x" :y1="d.y" :x2="d.x - 4" :y2="d.y + 14" :style="{ animationDelay: d.delay }" />
        <circle v-else :cx="d.x" :cy="d.y" r="2.2" :style="{ animationDelay: d.delay }" />
      </template>
    </g>

    <!-- 캐릭터 -->
    <g v-for="c in actors" :key="c.id" class="actor" :class="{ calm: reducedMotion }" :transform="`translate(${c.x},${c.y})`"
       role="button" tabindex="0" :aria-label="`${c.short}: ${c.label}. 눌러서 상태 보기`"
       @click="$emit('select', c.id)" @keydown.enter.prevent="$emit('select', c.id)" @keydown.space.prevent="$emit('select', c.id)">
      <rect class="hit" x="-34" y="-110" width="68" height="130" fill="transparent" />
      <ellipse v-if="!c.inWater" cx="0" cy="1" rx="16" ry="4" fill="#000" opacity="0.28" />
      <g class="breathe">
        <image v-if="c.sprite" :href="c.sprite" style="image-rendering: pixelated" x="-32" y="-96" width="64" height="96" />
        <template v-else>
          <rect x="-15" y="-60" width="30" height="60" rx="9" :fill="c.color" />
          <g transform="translate(0,-44)"><ellipse cx="-4" cy="0" rx="1.8" ry="2.6" fill="#1a1410" /><ellipse cx="4" cy="0" rx="1.8" ry="2.6" fill="#1a1410" /></g>
        </template>
      </g>
    </g>
    <!-- 온천: 물이 몸을 가린다 + 김 -->
    <template v-if="spot.id === 'spa'">
      <path :d="waterFront" fill="url(#spa-water)" />
      <path :d="`M${POOL.cx - POOL.rx} ${POOL.cy} A${POOL.rx} ${POOL.ry} 0 0 1 ${POOL.cx + POOL.rx} ${POOL.cy}`" stroke="#d8f1ee" stroke-opacity="0.5" stroke-width="3" fill="none" />
      <g class="steam" :class="{ calm: reducedMotion }">
        <path v-for="s in steam" :key="`st${s.i}`" :d="`M${s.x} ${POOL.cy - 20} q-14 -30 0 -60 q14 -30 0 -60`" stroke="#fff" stroke-opacity="0.35"
              stroke-width="10" stroke-linecap="round" fill="none" :style="{ animationDelay: s.delay }" />
      </g>
    </template>

    <!-- 이름표 -->
    <g v-for="c in actors" :key="`tag-${c.id}`" :transform="`translate(${c.x},${c.y + 22 * uiScale}) scale(${uiScale})`" class="no-pointer">
      <rect :x="-c.tagW / 2" y="-12" :width="c.tagW" height="18" rx="9" fill="#14110f" opacity="0.78" />
      <text x="0" y="2" class="tag" text-anchor="middle">{{ c.short }}</text>
    </g>

  </svg>
</template>

<script>
import { spriteFor, CHAR_COLORS } from '../sprites.js'

const W = 1000
const H = 560
const GROUND = 380
const POOL = { cx: 500, cy: 450, rx: 300, ry: 62 }
const SKY = {
  아침: ['#f2c98f', '#a9c7d6'],
  낮: ['#7fb0d6', '#bcd6e4'],
  저녁: ['#d9774f', '#6c5a86'],
  밤: ['#0d1228', '#232a4a'],
}
const PLAIN = {
  meadow: { ground: '#5d8a46', line: '#76a356' },
  lake: { ground: '#6f8a54', line: '#88a364' },
  forest: { ground: '#3f5a36', line: '#557546' },
  market: { ground: '#8a7458', line: '#a08868' },
}
// 그때그때 같은 모양이 나오게 고정된 의사 난수
const seeded = (n, f) => Array.from({ length: n }, (_, i) => f(i, ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1))

export default {
  name: 'OutsideStage',
  props: {
    spot: { type: Object, required: true }, // { id, label }
    snapshot: { type: Object, required: true },
    uiScale: { type: Number, default: 1 },
    reducedMotion: { type: Boolean, default: false },
  },
  emits: ['select'],
  data() {
    return {
      W, H, GROUND, POOL,
      stars: seeded(40, (i, r) => ({ i, x: (i * 97) % W, y: 20 + r * (GROUND - 160), r: 0.8 + r * 1.4, o: 0.4 + r * 0.5 })),
      rocks: seeded(14, (i, r) => {
        const a = (i / 14) * Math.PI * 2
        return { i, x: POOL.cx + Math.cos(a) * (POOL.rx + 18), y: POOL.cy + Math.sin(a) * (POOL.ry + 12), rx: 22 + r * 18, ry: 12 + r * 8, c: r > 0.5 ? '#7d7770' : '#8a847c' }
      }),
      steam: seeded(5, (i, r) => ({ i, x: POOL.cx - 220 + i * 110 + r * 30, delay: `${(r * 3).toFixed(2)}s` })),
      trees: seeded(9, (i, r) => ({ i, x: 60 + i * 110 + r * 30, h: 70 + r * 60, w: 40 + r * 20 })),
      stalls: [{ x: 200, c: '#c0504a' }, { x: 500, c: '#4a7fc0' }, { x: 800, c: '#d0a040' }],
      grass: seeded(30, (i, r) => ({ i, x: (i * 37 + r * 20) % W, y: GROUND + 20 + r * (H - GROUND - 30) })),
    }
  },
  computed: {
    time() { return this.snapshot.time },
    night() { return this.time.slot === '밤' },
    sky() {
      const [a, b] = SKY[this.time.slot] ?? SKY.낮
      return this.time.weather === '비' || this.time.weather === '눈' ? [this.dim(a), this.dim(b)] : [a, b]
    },
    plain() { return PLAIN[this.spot.id] ?? PLAIN.meadow },
    here() { return this.snapshot.chars.filter((c) => c.where === this.spot.id) },
    actors() {
      const list = this.here
      const spa = this.spot.id === 'spa'
      const gap = spa ? 120 : 90
      return list.map((c, i) => {
        const x = W / 2 + (i - (list.length - 1) / 2) * gap
        return {
          id: c.id, short: c.short, activity: c.activity, label: c.activity?.label ?? '외출',
          x, y: spa ? POOL.cy + 4 : GROUND + 70, inWater: spa,
          sprite: spriteFor(c.id, 'stand', 0), color: CHAR_COLORS[c.id] ?? '#ccc',
          tagW: 16 + c.short.length * 13,
        }
      })
    },
    // 탕 앞쪽 절반 + 물에 잠긴 몸 (캐릭터 허리 아래를 가린다)
    waterFront() {
      const { cx, cy, rx, ry } = POOL
      const top = cy - 18 // 캐릭터 그림(64×96) 아래쪽에 몸이 있어서, 어깨 아래만 잠기게
      return `M${cx - rx} ${cy} L${cx - rx + 10} ${top} L${cx + rx - 10} ${top} L${cx + rx} ${cy} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy}Z`
    },
    drops() {
      if (this.reducedMotion || (this.time.weather !== '비' && this.time.weather !== '눈')) return []
      return seeded(60, (i, r) => ({ i, x: (i * 53) % W, y: r * GROUND, delay: `${(r * 2).toFixed(2)}s` }))
    },
  },
  methods: {
    dim(hex) {
      const p = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      return `rgb(${p.map((v) => Math.round(v * 0.7 + 110 * 0.3)).join(',')})`
    },
    // 밤이면 어둡게
    shade(hex) {
      if (!this.night) return hex
      const p = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      return `rgb(${p.map((v) => Math.round(v * 0.45 + 20)).join(',')})`
    },
  },
}
</script>
