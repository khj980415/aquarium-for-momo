<template>
  <div class="card-wrap" @click.self="$emit('close')">
    <article class="card" role="dialog" aria-modal="false" :aria-label="`${c.short} 상태`" :style="{ '--who': color }">
      <header :class="{ 'has-portrait': portrait }">
        <img v-if="portrait" class="portrait" :src="portrait" alt="" width="128" height="128" @error="onPortraitError">
        <span v-else class="swatch" aria-hidden="true"></span>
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

      <template v-if="c.crafts">
        <h3>만든 작품 <span class="gift-count">모두 {{ c.crafts.total }}점</span></h3>
        <ul class="crafts">
          <li v-for="k in c.crafts.items" :key="k.id"><span class="ck">{{ k.label }}</span> <strong>{{ k.n }}</strong>{{ k.unit }}</li>
        </ul>
        <p v-if="c.crafts.making" class="craft-making">지금 만드는 중: {{ c.crafts.making.label }} ({{ c.crafts.making.pct }}%)</p>
      </template>

      <h3>받은 선물 <span class="gift-count">{{ gifts.length }} / {{ giftTotal }}</span></h3>
      <ul v-if="gifts.length" class="gift-shelf">
        <li v-for="g in gifts" :key="g.id">
          <button type="button" :class="{ on: giftPick === g.id }" :aria-label="giftCaption(g)" :title="giftCaption(g)"
                  @click="giftPick = giftPick === g.id ? null : g.id">
            <GiftIcon :id="g.id" standalone :size="36" />
          </button>
        </li>
      </ul>
      <p v-if="picked" class="gift-caption">{{ giftCaption(picked) }}</p>
      <p v-if="!gifts.length" class="gift-empty">아직 받은 선물이 없다.</p>
    </article>
  </div>
</template>

<script>
import { CARD_COLORS, CHAR_COLORS, portraitPath } from '../sprites.js'
import GiftIcon from './GiftIcon.vue'
import { giftById, GIFT_IDS } from '../stage/gifts.js'

export default {
  name: 'CharacterCard',
  components: { GiftIcon },
  props: { c: { type: Object, required: true } },
  emits: ['close', 'touch'],
  data: () => ({ portraitBroken: false, moodFaceBroken: false, giftPick: null, giftTotal: GIFT_IDS.length }),
  computed: {
    gifts() { return this.c.giftsGot ?? [] },
    picked() { return this.gifts.find((g) => g.id === this.giftPick) ?? null },
    color() { return CARD_COLORS[this.c.id] ?? CHAR_COLORS[this.c.id] ?? '#e8e2d8' },
    portrait() {
      if (this.portraitBroken) return null
      return this.moodFaceBroken ? portraitPath(this.c.id) : portraitPath(this.c.id, this.c.mood, this.c.emote?.kind)
    },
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
    // 막힌 버튼의 이유를 한 줄로 (터치 화면에선 title이 안 보이니까)
    note() {
      return [...new Set(this.buttons.filter((x) => x.why).map((x) => x.why))].join(' · ')
    },
    extras() {
      const out = []
      if (this.c.obsession) out.push(`요즘 '${this.c.obsession}'에 꽂혀 있다`)
      if (this.c.carrying === 'food') out.push('사 온 음식을 들고 있다')
      if (this.c.wearing) {
        const name = giftById(this.c.wearing)?.label ?? this.c.wearing
        const josa = (name.charCodeAt(name.length - 1) - 0xac00) % 28 ? '을' : '를'
        out.push(`오늘은 ${name}${josa} 하고 있다`)
      }
      return out.join(' · ')
    },
  },
  methods: {
    // 기분 표정 그림이 없으면 기본 초상화로, 기본도 없으면 색 사각형으로
    onPortraitError() {
      if (!this.moodFaceBroken && this.portrait !== portraitPath(this.c.id)) this.moodFaceBroken = true
      else this.portraitBroken = true
    },
    giftCaption(g) { return `${giftById(g.id)?.label ?? g.id} · ${g.fromName}에게서 · ${g.day}일째` },
  },
  mounted() {
    this.$refs.close?.focus()
    this.onKey = (e) => { if (e.key === 'Escape') this.$emit('close') }
    window.addEventListener('keydown', this.onKey)
  },
  beforeUnmount() { window.removeEventListener('keydown', this.onKey) },
}
</script>
