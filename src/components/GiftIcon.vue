<template>
  <!-- 선물 픽셀 아이콘. standalone 이면 <svg> 로 감싸서 글 사이에 넣고, 아니면 무대 SVG 안의 <g> (가운데 = 0,0) -->
  <svg v-if="standalone && gift" class="gift-icon" :width="size" :height="size" :viewBox="`0 0 ${N} ${N}`"
       shape-rendering="crispEdges" role="img" :aria-label="gift.label">
    <title>{{ gift.label }}</title>
    <rect v-for="(r, i) in gift.runs" :key="i" :x="r.x" :y="r.y" :width="r.w" height="1" :fill="r.c" />
  </svg>
  <g v-else-if="gift" shape-rendering="crispEdges" :transform="`translate(${-N * cell / 2},${-N * cell / 2})`">
    <rect v-for="(r, i) in gift.runs" :key="i" :x="r.x * cell" :y="r.y * cell" :width="r.w * cell" :height="cell" :fill="r.c" />
  </g>
</template>

<script>
import { giftById, GIFT_CELLS } from '../stage/gifts.js'

export default {
  name: 'GiftIcon',
  props: {
    id: { type: String, default: null },
    cell: { type: Number, default: 2 }, // 무대에서 1칸 = 몇 px
    standalone: { type: Boolean, default: false },
    size: { type: Number, default: 24 }, // standalone 일 때 px
  },
  data: () => ({ N: GIFT_CELLS }),
  computed: { gift() { return giftById(this.id) } },
}
</script>

<style scoped>
.gift-icon { display: inline-block; vertical-align: -6px; image-rendering: pixelated; margin: 0 2px; }
</style>
