<template>
  <!-- 픽셀 말풍선. (0,0) = 풍선 아래 가운데. 테두리·모서리·꼬리를 P 단위 네모로만 그려 계단 모양을 낸다 -->
  <g class="px-bubble" shape-rendering="crispEdges">
    <template v-if="part !== 'body' && tailOn">
      <rect v-for="(r, i) in tail.outline" :key="`to${i}`" :x="r.x" :y="r.y" :width="r.w" :height="P" :fill="C.line" />
      <rect v-for="(r, i) in tail.fill" :key="`tf${i}`" :x="r.x" :y="r.y" :width="r.w" :height="P" :fill="C.fill" />
    </template>
    <template v-if="part !== 'tail'">
      <!-- 테두리 (모서리 2칸 깎기) -->
      <rect :x="x0 + 2 * P" :y="y0" :width="W - 4 * P" :height="H" :fill="C.line" />
      <rect :x="x0 + P" :y="y0 + P" :width="W - 2 * P" :height="H - 2 * P" :fill="C.line" />
      <rect :x="x0" :y="y0 + 2 * P" :width="W" :height="H - 4 * P" :fill="C.line" />
      <!-- 속 -->
      <rect :x="x0 + 2 * P" :y="y0 + P" :width="W - 4 * P" :height="H - 2 * P" :fill="C.fill" />
      <rect :x="x0 + P" :y="y0 + 2 * P" :width="W - 2 * P" :height="H - 4 * P" :fill="C.fill" />
      <!-- 아래쪽 그늘 한 줄 + 위쪽 빛 한 점 -->
      <rect :x="x0 + 2 * P" :y="-2 * P" :width="W - 4 * P" :height="P" :fill="C.shade" />
      <rect :x="x0 + P" :y="-3 * P" :width="P" :height="P" :fill="C.shade" />
      <rect :x="x0 + W - 2 * P" :y="-3 * P" :width="P" :height="P" :fill="C.shade" />
      <rect :x="x0 + 2 * P" :y="y0 + 2 * P" :width="P" :height="P" :fill="C.shine" />
      <!-- 꼬리가 붙는 자리는 테두리를 지운다 -->
      <rect v-if="tailOn" :x="tail.join.x" :y="-2 * P" :width="tail.join.w" :height="2 * P" :fill="C.fill" />
      <text v-for="(ln, i) in lines" :key="i" x="0" :y="y0 + pad + 15 + i * LH" text-anchor="middle"
            class="px-bubble-text" :class="[styleName, variant]">{{ ln }}</text>
    </template>
  </g>
</template>

<script>
// 무대 1칸 = P 무대 px. 집 배경은 1:1, 바깥 배경은 약 2.9 배라서 그 사이인 2 로 맞춘다
const P = 2
export const BUBBLE_LH = 18
export const BUBBLE_FONT_W = 14

/** 글줄 → 풍선 크기 (P 의 배수로 맞춤) */
export function bubbleSize(lines) {
  // 한글은 글자 폭 그대로, 띄어쓰기·영문·문장부호는 그 절반쯤
  const width = (l) => [...l].reduce((a, ch) => a + (ch === ' ' ? 5 : /[\u3131-\uD7A3]/.test(ch) ? BUBBLE_FONT_W : 8), 0)
  const longest = Math.max(...lines.map(width))
  const snap = (v) => Math.ceil(v / P) * P
  return { w: snap(Math.max(40, longest + 24)), h: snap(lines.length * BUBBLE_LH + 14) }
}

export default {
  name: 'PixelBubble',
  props: {
    w: { type: Number, required: true },
    h: { type: Number, required: true },
    lines: { type: Array, default: () => [] },
    styleName: { type: String, default: '' },
    tx: { type: Number, default: 0 }, // 꼬리 끝 (말하는 사람 머리) — 풍선 아래 가운데 기준
    ty: { type: Number, default: 9 },
    base: { type: Number, default: 0 }, // 꼬리 뿌리의 가운데 x
    part: { type: String, default: 'all' }, // all | tail | body
    tailOn: { type: Boolean, default: true },
    variant: { type: String, default: 'speech' }, // speech | tag(어두운 이름표) | guest(밝은 이름표)
  },
  data: () => ({ P, LH: BUBBLE_LH }),
  computed: {
    C() {
      if (this.variant === 'tag') return { line: '#0e0906', fill: '#2b1e16', shade: '#1c130d', shine: '#4a3526' }
      if (this.variant === 'guest') return { line: '#3a2a20', fill: '#efe2c8', shade: '#d6c4a2', shine: '#fff8ea' }
      return { line: '#3a2a20', fill: '#fff6e2', shade: '#e8d4b0', shine: '#ffffff' }
    },
    pad() { return Math.round((this.H - this.lines.length * BUBBLE_LH) / 2) },
    W() { return Math.round(this.w / P) * P },
    H() { return Math.round(this.h / P) * P },
    x0() { return -this.W / 2 },
    y0() { return -this.H },
    // 꼬리: 뿌리(폭 5칸)에서 끝(1칸)까지 한 줄씩 좁아지며 비스듬히 내려간다
    tail() {
      const snap = (v) => Math.round(v / P) * P
      const rows = Math.max(4, Math.round(this.ty / P))
      const b = snap(this.base)
      const t = snap(this.tx)
      const outline = []
      const fill = []
      for (let k = 0; k < rows; k++) {
        const f = k / (rows - 1)
        const cx = snap(b + (t - b) * f)
        const left = rows - 1 - k
        const half = (k < 2 ? 2 : left >= 2 ? 1 : 0) * P // 뿌리 5칸 → 기둥 3칸 → 끝 1칸
        const y = k * P
        outline.push({ x: cx - half - P, y, w: half * 2 + P * 3 })
        fill.push({ x: cx - half, y, w: half * 2 + P })
      }
      outline.push({ x: t, y: rows * P, w: P }) // 뾰족한 끝
      const top = fill[0]
      return { outline, fill, join: { x: top.x, w: top.w } }
    },
  },
}
</script>
