<template>
  <!-- 머리 위 감정 아이콘. 무대 SVG 안의 <g>, 아래 가운데 = (0,0). key 가 바뀌면 다시 톡 튀어나온다 -->
  <g v-if="runs" class="emote" :class="[`emote-${kind}`, { calm }]" shape-rendering="crispEdges">
    <g :transform="`translate(${-N * cell / 2},${-N * cell})`">
      <rect v-for="(r, i) in runs" :key="i" :x="r.x * cell" :y="r.y * cell" :width="r.w * cell" :height="cell" :fill="r.c" />
    </g>
  </g>
</template>

<script>
import { emoteRuns, EMOTE_CELLS, EMOTE_CELL_PX } from '../stage/emotes.js'

export default {
  name: 'EmoteIcon',
  props: {
    kind: { type: String, required: true },
    cell: { type: Number, default: EMOTE_CELL_PX }, // 무대에서 아이콘 1칸 = 몇 px (캐릭터 그림 1칸 = 1px)
    calm: { type: Boolean, default: false },
  },
  data: () => ({ N: EMOTE_CELLS }),
  computed: { runs() { return emoteRuns(this.kind) } },
}
</script>

<style scoped>
.emote { pointer-events: none; transform-box: fill-box; transform-origin: 50% 100%; animation: emote-pop 0.35s steps(4) both, emote-float 1.6s 0.35s ease-in-out infinite; }
.emote-zzz { animation: emote-pop 0.35s steps(4) both, emote-drift 2.4s 0.35s steps(6) infinite; }
.emote-anger { animation: emote-pop 0.35s steps(4) both, emote-throb 0.7s 0.35s steps(2) infinite; }
.emote-heart { animation: emote-pop 0.35s steps(4) both, emote-beat 0.9s 0.35s steps(3) infinite; }
.calm, .calm.emote { animation: none; }
@keyframes emote-pop { 0% { transform: translateY(6px) scale(0.3); opacity: 0; } 70% { transform: translateY(-2px) scale(1.15); opacity: 1; } 100% { transform: none; opacity: 1; } }
@keyframes emote-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
@keyframes emote-drift { 0% { transform: translate(0, 0); opacity: 1; } 80% { transform: translate(3px, -6px); opacity: 1; } 100% { transform: translate(4px, -8px); opacity: 0; } }
@keyframes emote-throb { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.18); } }
@keyframes emote-beat { 0%, 100% { transform: scale(1); } 40% { transform: scale(1.15); } }
@media (prefers-reduced-motion: reduce) { .emote { animation: none; } }
</style>
