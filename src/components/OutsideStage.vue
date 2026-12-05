<template>
  <svg class="stage outside-stage" :class="{ calm: reducedMotion }" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="xMidYMid meet" role="img"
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

    <!-- 호수: 먼 숲 능선, 넓은 물, 갈대, 작은 나무 잔교 -->
    <template v-else-if="spot.id === 'lake'">
      <path :d="hills(GROUND - 40, 60, 3)" :fill="shade('#55765a')" />
      <rect x="0" :y="GROUND" :width="W" :height="H - GROUND" :fill="shade('#6f8a54')" />
      <path :d="`M0 ${GROUND + 30} Q250 ${GROUND + 6} 500 ${GROUND + 24} T1000 ${GROUND + 20} V${GROUND + 95} Q700 ${GROUND + 112} 420 ${GROUND + 102} T0 ${GROUND + 95}Z`" :fill="shade('#4b86b0')" />
      <path v-for="r in ripples" :key="`rp${r.i}`" :d="`M${r.x} ${r.y} h${r.w}`" stroke="#cfe6f2" :stroke-opacity="night ? 0.25 : 0.55" stroke-width="2" stroke-linecap="round" />
      <ellipse v-if="night" cx="720" :cy="GROUND + 70" rx="26" ry="5" fill="#fff6c8" opacity="0.35" />
      <!-- 잔교 -->
      <g :fill="shade('#7a5a3c')">
        <rect x="150" :y="GROUND + 52" width="210" height="12" />
        <rect v-for="k in 4" :key="`pl${k}`" :x="150 + k * 48" :y="GROUND + 64" width="8" height="30" />
      </g>
      <!-- 갈대 -->
      <g v-for="g in reeds" :key="`rd${g.i}`" :transform="`translate(${g.x},${g.y})`">
        <path :d="`M0 0 q${g.b} -20 ${g.b * 1.5} -${g.h}`" :stroke="shade('#6d7f3a')" stroke-width="3" fill="none" stroke-linecap="round" />
        <ellipse :cx="g.b * 1.5" :cy="-g.h" rx="3" ry="8" :fill="shade('#7a5a3c')" />
      </g>
    </template>

    <!-- 숲: 겹겹의 나무, 어두운 바닥, 버섯, 오솔길 -->
    <template v-else-if="spot.id === 'forest'">
      <rect x="0" y="0" :width="W" :height="GROUND" :fill="shade('#2c4434')" opacity="0.45" />
      <g v-for="t in treesBack" :key="`tb${t.i}`" :transform="`translate(${t.x},${GROUND})`">
        <rect x="-6" y="-70" width="12" height="70" :fill="shade('#3a2c20')" />
        <polygon :points="`0,${-70 - t.h} ${-t.w},-40 ${t.w},-40`" :fill="shade('#2a4a33')" />
      </g>
      <rect x="0" :y="GROUND" :width="W" :height="H - GROUND" :fill="shade('#3f5a36')" />
      <path :d="`M380 ${H} Q470 ${GROUND + 80} 520 ${GROUND} L560 ${GROUND} Q560 ${GROUND + 80} 640 ${H}Z`" :fill="shade('#6b5a40')" />
      <g v-for="t in trees" :key="`t${t.i}`" :transform="`translate(${t.x},${GROUND + 30 + t.d})`">
        <rect x="-10" y="-90" width="20" height="90" :fill="shade('#4a3524')" />
        <polygon :points="`0,${-90 - t.h} ${-t.w},-60 ${t.w},-60`" :fill="shade('#2f5a3a')" />
        <polygon :points="`0,${-120 - t.h} ${-t.w * 0.75},-90 ${t.w * 0.75},-90`" :fill="shade('#3a6b45')" />
      </g>
      <g v-for="m in mushrooms" :key="`m${m.i}`" :transform="`translate(${m.x},${m.y})`">
        <rect x="-2" y="-8" width="4" height="8" fill="#e8dcc8" />
        <path d="M-7 -7 a7 6 0 0 1 14 0Z" :fill="shade('#c0504a')" />
      </g>
      <g v-if="night"><circle v-for="f in fireflies" :key="`ff${f.i}`" :cx="f.x" :cy="f.y" r="2.5" fill="#f4f0a0" class="firefly" :style="{ animationDelay: f.delay }" /></g>
    </template>

    <!-- 시장: 천막 노점, 등불 줄, 돌바닥 -->
    <template v-else-if="spot.id === 'market'">
      <g :fill="shade('#6b6258')">
        <rect v-for="b in buildings" :key="`bd${b.i}`" :x="b.x" :y="GROUND - b.h" :width="b.w" :height="b.h" />
      </g>
      <g :fill="night || time.slot === '저녁' ? '#ffd28a' : shade('#3a3a44')">
        <rect v-for="b in buildings" :key="`wd${b.i}`" :x="b.x + b.w / 2 - 10" :y="GROUND - b.h + 24" width="20" height="24" rx="3" />
      </g>
      <rect x="0" :y="GROUND" :width="W" :height="H - GROUND" :fill="shade('#8a7c68')" />
      <path v-for="k in 12" :key="`cb${k}`" :d="`M0 ${GROUND + k * 15} H${W}`" stroke="#000" stroke-opacity="0.08" />
      <path :d="`M0 ${GROUND - 150} Q250 ${GROUND - 110} 500 ${GROUND - 150} T1000 ${GROUND - 150}`" stroke="#3a2c20" stroke-width="2" fill="none" />
      <circle v-for="l in lanterns" :key="`ln${l.i}`" :cx="l.x" :cy="l.y" r="9" :fill="night || time.slot === '저녁' ? '#ffcf86' : shade(l.c)" />
      <g v-for="(st, i) in stalls" :key="`s${i}`" :transform="`translate(${st.x},${GROUND + 30})`">
        <rect x="-74" y="-100" width="148" height="100" :fill="shade('#7a5a3c')" />
        <rect x="-80" y="-56" width="160" height="14" :fill="shade('#5a4030')" />
        <path d="M-88 -100 L88 -100 L74 -134 L-74 -134Z" :fill="shade(st.c)" />
        <path d="M-88 -100 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0" :fill="shade(st.c)" />
        <circle v-for="k in 4" :key="`gd${k}`" :cx="-54 + k * 22" cy="-64" r="8" :fill="shade(st.goods)" />
      </g>
    </template>

    <!-- 풀밭: 완만한 언덕, 꽃, 나무 한 그루 -->
    <template v-else>
      <path :d="hills(GROUND - 30, 50, 2)" :fill="shade('#6f9a52')" />
      <rect x="0" :y="GROUND" :width="W" :height="H - GROUND" :fill="shade('#5d8a46')" />
      <g :transform="`translate(840,${GROUND + 20})`">
        <rect x="-12" y="-120" width="24" height="120" :fill="shade('#5a4030')" />
        <circle cx="0" cy="-150" r="70" :fill="shade('#3f7a3a')" />
        <circle cx="-40" cy="-120" r="44" :fill="shade('#4a8a42')" />
        <circle cx="42" cy="-124" r="46" :fill="shade('#468640')" />
      </g>
      <g v-for="g in grass" :key="`g${g.i}`" :transform="`translate(${g.x},${g.y})`">
        <path d="M0 0 l-4 -14 M0 0 l0 -18 M0 0 l5 -13" :stroke="shade('#3f6e34')" stroke-width="3" stroke-linecap="round" />
      </g>
      <g v-for="f in flowers" :key="`fl${f.i}`" :transform="`translate(${f.x},${f.y})`">
        <circle r="4" :fill="shade(f.c)" /><circle r="1.6" fill="#f4e27a" />
      </g>
      <g v-if="!night && time.weather === '맑음'">
        <path v-for="b in butterflies" :key="`bf${b.i}`" :d="`M${b.x} ${b.y} l-6 -5 l0 10Z M${b.x} ${b.y} l6 -5 l0 10Z`" fill="#fff3c4" class="butterfly" :style="{ animationDelay: b.delay }" />
      </g>
    </template>

    <!-- 비·눈 -->
    <g v-if="drops.length" class="weather" :class="time.weather === '눈' ? 'snow' : 'rain'">
      <template v-for="d in drops" :key="d.i">
        <line v-if="time.weather === '비'" :x1="d.x" :y1="d.y" :x2="d.x - 4" :y2="d.y + 14" :style="{ animationDelay: d.delay }" />
        <circle v-else :cx="d.x" :cy="d.y" r="2.2" :style="{ animationDelay: d.delay }" />
      </template>
    </g>

    <!-- 바깥 인물 (FF14): 2등신 실루엣 -->
    <g v-for="n in guests" :key="`npc-${n.id}`" class="npc" :class="{ calm: reducedMotion }" :transform="`translate(${n.x},${n.y})`"
       role="img" :aria-label="`${n.short}`">
      <ellipse v-if="!inWater" cx="0" cy="1" :rx="16 * n.s" :ry="4" fill="#000" opacity="0.28" />
      <g class="breathe" :transform="`scale(${n.s})`" :fill="n.fill">
        <!-- 뒷머리 -->
        <rect v-if="n.hair === 'long'" x="-17" y="-66" width="34" height="46" rx="12" />
        <ellipse v-if="n.hair === 'ponytail'" :cx="-18 * n.face" cy="-50" rx="7" ry="16" :transform="`rotate(${20 * n.face} ${-18 * n.face} -50)`" />
        <!-- 몸 (넉넉한 옷자락) -->
        <path d="M-13 -36 Q0 -40 13 -36 L19 0 L-19 0Z" />
        <!-- 머리 -->
        <circle cx="0" cy="-54" r="19" />
        <circle v-if="n.hair === 'bun'" cx="0" cy="-76" r="8" />
        <path v-if="n.hair === 'bob'" d="M-21 -54 Q-22 -78 0 -76 Q22 -78 21 -54 L21 -42 L-21 -42Z" />
        <path v-if="n.hair === 'hood'" d="M-22 -48 Q-24 -80 0 -82 Q24 -80 22 -48Z" />
        <template v-if="n.ears === 'cat'">
          <path d="M-16 -64 L-13 -84 L-3 -71Z" /><path d="M16 -64 L13 -84 L3 -71Z" />
        </template>
        <template v-if="n.ears === 'elf'">
          <path d="M-18 -56 L-30 -64 L-17 -49Z" /><path d="M18 -56 L30 -64 L17 -49Z" />
        </template>
        <!-- 눈만 살짝 -->
        <g :transform="`translate(${4 * n.face},-52)`" fill="#f4ead8" opacity="0.8">
          <ellipse cx="-5" cy="0" rx="1.8" ry="2.6" /><ellipse cx="5" cy="0" rx="1.8" ry="2.6" />
        </g>
      </g>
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
    <g v-for="n in guests" :key="`ntag-${n.id}`" :transform="`translate(${n.x},${n.y + 22 * uiScale}) scale(${uiScale})`" class="no-pointer">
      <rect :x="-n.tagW / 2" y="-12" :width="n.tagW" height="18" rx="9" fill="#efe6d4" opacity="0.85" />
      <text x="0" y="2" class="tag guest-tag" text-anchor="middle">{{ n.short }}</text>
    </g>

    <!-- 말풍선 -->
    <path v-for="b in bubbleLayer" :key="`t-${b.id}`" :d="b.tail" fill="#fffaf0" class="speech"
          :transform="`translate(${b.x},${b.bottom}) scale(${uiScale})`" />
    <g v-for="b in bubbleLayer" :key="`b-${b.id}`" :transform="`translate(${b.x},${b.bottom}) scale(${uiScale})`" class="speech">
      <rect :x="-b.w / 2" :y="-b.h" :width="b.w" :height="b.h" rx="10" fill="#fffaf0" :stroke="b.lift > 0 ? '#5a4a3c' : 'none'" stroke-opacity="0.35" />
      <text v-for="(ln, i) in b.lines" :key="i" x="0" :y="-b.h + 20 + i * 18" text-anchor="middle"
            class="speech-text" :class="b.style">{{ ln }}</text>
    </g>

  </svg>
</template>

<script>
import { spriteFor, CHAR_COLORS } from '../sprites.js'
import { placeBubbles } from '../stage/overlap.js'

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
// 바깥 인물이 서는 자리 (캐릭터는 가운데, 인물은 양옆)
const GUEST_X = [790, 210, 900]
function wrap(text, max = 16) {
  const out = []
  let line = ''
  for (const word of text.split(' ')) {
    if ((line + ' ' + word).trim().length > max && line) { out.push(line); line = word }
    else line = (line + ' ' + word).trim()
    while (line.length > max) { out.push(line.slice(0, max)); line = line.slice(max) }
  }
  if (line) out.push(line)
  return out.slice(0, 4)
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
    bubbles: { type: Array, default: () => [] },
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
      trees: seeded(6, (i, r) => ({ i, x: i < 3 ? 40 + i * 120 + r * 30 : 640 + (i - 3) * 130 + r * 30, h: 70 + r * 60, w: 46 + r * 20, d: r * 40 })),
      stalls: [{ x: 190, c: '#c0504a', goods: '#e0a040' }, { x: 810, c: '#4a7fc0', goods: '#8ac060' }],
      buildings: seeded(6, (i, r) => ({ i, x: i * 170 - 10, w: 150, h: 120 + r * 80 })),
      lanterns: seeded(9, (i, r) => ({ i, x: 60 + i * 110, y: GROUND - 140 + Math.sin(i) * 6, c: r > 0.5 ? '#c0504a' : '#d0a040' })),
      treesBack: seeded(14, (i, r) => ({ i, x: i * 75 + r * 20, h: 80 + r * 70, w: 34 + r * 16 })),
      mushrooms: seeded(8, (i, r) => ({ i, x: 40 + i * 125 + r * 30, y: GROUND + 60 + r * 100 })),
      fireflies: seeded(14, (i, r) => ({ i, x: (i * 71) % W, y: GROUND - 120 + r * 160, delay: `${(r * 3).toFixed(2)}s` })),
      ripples: seeded(12, (i, r) => ({ i, x: 80 + i * 75 + r * 20, y: GROUND + 36 + r * 52, w: 20 + r * 30 })),
      reeds: seeded(12, (i, r) => ({ i, x: i < 6 ? 20 + i * 18 : 880 + (i - 6) * 18, y: GROUND + 40 + r * 20, h: 40 + r * 30, b: r > 0.5 ? 4 : -4 })),
      flowers: seeded(26, (i, r) => ({ i, x: (i * 41 + r * 30) % W, y: GROUND + 30 + r * (H - GROUND - 40), c: ['#f08ab0', '#fff', '#a08af0'][i % 3] })),
      butterflies: seeded(3, (i, r) => ({ i, x: 200 + i * 220, y: GROUND - 40 - r * 60, delay: `${(r * 2).toFixed(2)}s` })),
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
    here() { return this.snapshot.chars.filter((c) => c.where === this.spot.id) },
    actors() {
      const list = this.here
      const spa = this.spot.id === 'spa'
      const gap = spa ? 120 : 90
      return list.map((c, i) => {
        const x = W / 2 + (i - (list.length - 1) / 2) * gap
        return {
          id: c.id, short: c.short, activity: c.activity, label: c.activity?.label ?? '외출',
          x, y: this.groundY, inWater: spa,
          sprite: spriteFor(c.id, 'stand', 0), color: CHAR_COLORS[c.id] ?? '#ccc',
          tagW: 16 + c.short.length * 13,
        }
      })
    },
    inWater() { return this.spot.id === 'spa' },
    groundY() { return this.inWater ? POOL.cy + 4 : this.spot.id === 'lake' ? GROUND + 150 : GROUND + 70 },
    guests() {
      const people = this.snapshot.npcs?.[this.spot.id]?.people ?? []
      return people.slice(0, GUEST_X.length).map((n, i) => {
        const x = GUEST_X[i]
        return {
          id: n.id, short: n.short, x, y: this.groundY, s: n.look?.size ?? 1, hair: n.look?.hair, ears: n.look?.ears,
          fill: this.shade(n.look?.color ?? '#3a3a44'), face: x > W / 2 ? -1 : 1, // 가운데(캐릭터 쪽)를 본다
          tagW: 16 + n.short.length * 13,
        }
      })
    },
    // 말풍선: 여기 있는 캐릭터와 인물의 말만
    bubbleLayer() {
      const s = this.uiScale
      const heads = [
        ...this.actors.map((c) => ({ id: c.id, x: c.x, top: c.y - 58 })),
        ...this.guests.map((n) => ({ id: n.id, x: n.x, top: n.y - 80 * n.s })),
      ]
      const by = {}
      for (const b of this.bubbles) by[b.speaker] = b
      const list = heads.filter((h) => by[h.id]).map((h) => {
        const b = by[h.id]
        const lines = wrap(b.style === 'gesture' ? `(${b.text})` : b.text)
        const w = Math.max(44, Math.max(...lines.map((l) => l.length)) * 14 + 22)
        return { id: h.id, ax: h.x, x: h.x, bottom: h.top - 14, w: w * s, h: (lines.length * 18 + 14) * s, lines, style: b.style }
      })
      return placeBubbles(list, { minX: 4, maxX: W - 4, minY: 4, pad: 4 * s }).map((b) => {
        const w = b.w / s
        const h = b.h / s
        const tx = (b.ax - b.x) / s
        const ty = b.lift / s + 9
        const base = Math.min(Math.max(tx, -w / 2 + 12), w / 2 - 12)
        return { id: b.id, x: b.x, bottom: b.bottom, lift: b.lift, w, h, lines: b.lines, style: b.style, tail: `M${base - 6} -1L${tx} ${ty}L${base + 6} -1Z` }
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
    // 완만한 언덕 실루엣 path (y: 밑선, amp: 높이, n: 봉우리 수)
    hills(y, amp, n) {
      let d = `M0 ${y}`
      for (let k = 0; k < n; k++) {
        const x0 = (W / n) * k
        d += ` Q${x0 + W / n / 2} ${y - amp * (k % 2 ? 0.7 : 1.2)} ${x0 + W / n} ${y}`
      }
      return `${d} V${GROUND + 2} H0Z`
    },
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

<style scoped>
.speech { pointer-events: none; }
.speech-text { font: 14px 'Gowun Dodum', sans-serif; fill: #231d18; }
.speech-text.gesture { font-style: italic; fill: #5a4a3c; }
.speech-text.silent { fill: #5a4a3c; letter-spacing: 0.1em; }
.tag { font: 13px 'Gowun Dodum', sans-serif; fill: #f6f1e8; }
.tag.guest-tag { fill: #2a221c; }
/* 비·눈 (무대와 같은 모양) */
.weather line { stroke: #cfd8e3; stroke-opacity: 0.55; stroke-width: 1.4; animation: out-fall 0.9s linear infinite; }
.weather circle { fill: #fff; opacity: 0.85; animation: out-drift 4s linear infinite; }
.calm .weather line, .calm .weather circle { animation: none; }
@keyframes out-fall { from { transform: translateY(-30px); } to { transform: translateY(40px); } }
@keyframes out-drift { from { transform: translate(0, -20px); } to { transform: translate(8px, 30px); } }
</style>
