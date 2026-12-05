<template>
  <div class="modal-wrap">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="catchup-title">
      <h2 id="catchup-title">그동안 있었던 일</h2>
      <p class="sub">{{ awayText }}</p>
      <ol>
        <li v-for="h in highlights" :key="h.id">
          <time>{{ h.day }}일째 {{ h.hhmm }}</time>
          <span><GiftIcon v-if="h.gift" :id="h.gift" standalone :size="24" />{{ h.text }}</span>
        </li>
      </ol>
      <button ref="ok" type="button" class="primary" @click="$emit('close')">계속 지켜보기</button>
    </div>
  </div>
</template>

<script>
import GiftIcon from './GiftIcon.vue'

export default {
  name: 'CatchUpModal',
  components: { GiftIcon },
  props: { highlights: { type: Array, required: true }, ticks: { type: Number, required: true }, capped: Boolean },
  emits: ['close'],
  computed: {
    awayText() {
      const d = Math.floor(this.ticks / 1440), h = Math.floor((this.ticks % 1440) / 60), m = this.ticks % 60
      const parts = [d && `${d}일`, h && `${h}시간`, !d && m && `${m}분`].filter(Boolean)
      const span = `게임 시간으로 ${parts.join(' ') || '잠깐'}`
      return this.capped ? `오래 비운 사이 ${span}이 흘렀다 (최대 실제 8시간까지만 따라잡음)` : `자리를 비운 사이 ${span}이 흘렀다`
    },
  },
  mounted() { this.$refs.ok?.focus() },
}
</script>
