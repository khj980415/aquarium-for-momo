<template>
  <div class="card-wrap" @click.self="$emit('close')">
    <article class="card" role="dialog" aria-modal="false" :aria-label="`${c.short} 상태`" :style="{ '--who': color }">
      <header>
        <span class="swatch" aria-hidden="true"></span>
        <div>
          <h2>{{ c.name }}</h2>
          <p class="mood">기분 <strong>{{ c.mood }}</strong></p>
        </div>
        <button ref="close" type="button" class="x" aria-label="닫기" @click="$emit('close')">×</button>
      </header>
      <p class="doing">{{ doing }}</p>
      <p v-if="c.thought" class="thought">“{{ c.thought }}”</p>
      <p v-if="extras" class="extras">{{ extras }}</p>

      <div class="touch" role="group" aria-label="손 내밀기">
        <button v-for="b in buttons" :key="b.kind" type="button" :disabled="!!b.why" :title="b.why ?? ''" @click="$emit('touch', b.kind)">{{ b.label }}</button>
        <span v-if="note" class="touch-note">{{ note }}</span>
      </div>

      <h3>욕구</h3>
      <ul class="needs">
        <li v-for="(v, k) in c.needs" :key="k">
          <span class="nk">{{ k }}</span>
          <span class="bar" role="meter" :aria-valuenow="v" aria-valuemin="0" aria-valuemax="100" :aria-label="k">
            <span :style="{ width: v + '%' }" :class="{ low: v < 25 }"></span>
          </span>
          <span class="nv">{{ v }}</span>
        </li>
      </ul>

      <h3>관계</h3>
      <ul class="rels">
        <li v-for="r in c.relations" :key="r.to">
          <strong>{{ r.name }}</strong> <span class="label">{{ r.label }}</span>
          <span class="nums">호감 {{ r.affection }} · 친숙 {{ r.familiarity }}</span>
        </li>
      </ul>
    </article>
  </div>
</template>

<script>
import { CHAR_COLORS } from '../sprites.js'

export default {
  name: 'CharacterCard',
  props: { c: { type: Object, required: true } },
  emits: ['close', 'touch'],
  computed: {
    color() { return CHAR_COLORS[this.c.id] ?? '#e8e2d8' },
    doing() {
      const c = this.c
      if (c.node === 'outside') return `지금 밖에 나가 있다 (${c.activity?.label ?? '외출'})`
      if (c.asleep) return '지금 자는 중'
      if (!c.activity) return '뭘 할지 고르는 중'
      if (c.activity.phase === 'walk') return `${c.activity.label} — 가는 중`
      return `지금: ${c.activity.label}`
    },
    // 자는 중이면 쓰다듬기·깨우기, 깨어 있으면 쓰다듬기·간식·장난감
    buttons() {
      const t = this.c.touch ?? {}
      const kinds = this.c.asleep ? [['pet', '쓰다듬기'], ['wake', '깨우기']] : [['pet', '쓰다듬기'], ['snack', '간식 주기'], ['toy', '장난감 주기']]
      return kinds.map(([kind, label]) => ({ kind, label, why: t[kind] ?? null }))
    },
    // 보이는 버튼이 모두 막혔을 때만 이유를 한 줄로 (밖·쿨다운)
    note() {
      const b = this.buttons
      if (!b.every((x) => x.why)) return ''
      return [...new Set(b.map((x) => x.why))].join(' · ')
    },
    extras() {
      const out = []
      if (this.c.obsession) out.push(`요즘 '${this.c.obsession}'에 꽂혀 있다`)
      if (this.c.carrying === 'food') out.push('사 온 음식을 들고 있다')
      if (this.c.outfit) out.push(`직접 지은 옷 ${this.c.outfit}벌째`)
      return out.join(' · ')
    },
  },
  mounted() {
    this.$refs.close?.focus()
    this.onKey = (e) => { if (e.key === 'Escape') this.$emit('close') }
    window.addEventListener('keydown', this.onKey)
  },
  beforeUnmount() { window.removeEventListener('keydown', this.onKey) },
}
</script>
