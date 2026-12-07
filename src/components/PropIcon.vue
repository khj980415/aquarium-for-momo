<template>
  <!-- 활동 픽셀 아이콘 (풍선 안). 무대 SVG 안의 <g>, 가운데 = (0,0) -->
  <g v-if="runs" shape-rendering="crispEdges" :transform="`translate(${-N * cell / 2},${-N * cell / 2})`">
    <rect v-for="(r, i) in runs" :key="i" :x="r.x * cell" :y="r.y * cell" :width="r.w * cell" :height="cell" :fill="r.c" />
  </g>
</template>

<script>
import { propRuns } from '../stage/propIcons.js'
import { PROP_CELLS } from '../stage/props.js'

export default {
  name: 'PropIcon',
  props: {
    icon: { type: String, required: true },
    cell: { type: Number, default: 2 }, // 선물 아이콘과 같은 크기
  },
  data: () => ({ N: PROP_CELLS }),
  computed: { runs() { return propRuns(this.icon) } },
}
</script>
