<template>
  <section class="panel" :class="{ open }" aria-label="기록">
    <button class="sheet-handle" type="button" :aria-expanded="open" @click="$emit('toggle')">
      <span class="grip" aria-hidden="true"></span>
      <span class="peek">{{ open ? '기록 접기' : peekText }}</span>
    </button>
    <div class="tabs" role="tablist">
      <button v-for="t in tabs" :key="t.id" type="button" role="tab" :aria-selected="tab === t.id"
              :class="{ on: tab === t.id }" @click="tab = t.id">{{ t.label }}</button>
    </div>

    <ol v-show="tab === 'log'" ref="list" class="log">
      <li v-for="e in shown" :key="e.id" :data-id="e.id" :class="`imp${e.importance}`">
        <time>{{ e.hhmm }}</time>
        <div>
          <p v-if="e.bundle" class="bundle">{{ e.bundle.join(' · ') }}</p>
          <p v-else><GiftIcon v-if="e.gift" :id="e.gift" standalone :size="24" />{{ e.text }}</p>
          <p v-if="e.speech" class="say" :class="e.speech.style">{{ speechText(e.speech) }}<span v-if="e.speech.ai" class="ai" title="AI 가 쓴 대사" aria-label="AI 대사">✦</span></p>
        </div>
      </li>
      <li v-if="!bundled.length" class="empty">{{ minImportance > 1 ? '아직 눈에 띄는 일은 없다.' : '아직 조용하다.' }}</li>
      <li v-if="bundled.length > limit" class="more">
        <button type="button" @click="limit += PAGE">이전 기록 더보기</button>
      </li>
    </ol>

    <div v-show="tab === 'diary'" class="diary">
      <article v-for="d in diaryDesc" :key="d.day">
        <h3>{{ d.day }}일째의 일기</h3>
        <ul><li v-for="(it, i) in d.items" :key="i"><time>{{ it.hhmm }}</time> <GiftIcon v-if="it.gift" :id="it.gift" standalone :size="24" />{{ it.text }}</li></ul>
      </article>
      <p v-if="!diary.length" class="empty">하루가 끝나면 그날의 하이라이트 세 가지가 여기 적힌다.</p>
    </div>

    <div v-show="tab === 'notes'" class="notes">
      <article v-for="n in notesDesc" :key="n.key" class="note-card">
        <h3>{{ n.from }} <span>→ {{ n.to }}</span></h3>
        <p>{{ n.text }}</p>
        <footer><time>{{ n.day }}일째 {{ n.hhmm }}</time><span v-if="n.readBy.length"> · 읽음: {{ n.readBy.join(', ') }}</span></footer>
      </article>
      <p v-if="!notes.length" class="empty">혈맹 사람들이 가끔 쪽지를 보낸다. 받은 쪽지는 여기 모인다.</p>
    </div>

    <p class="sr-only" aria-live="polite">{{ announce }}</p>
  </section>
</template>

<script>
import { bundleEntries } from '../engine/log.js'
import GiftIcon from './GiftIcon.vue'

const PAGE = 30 // 로그를 한 번에 보여 주는 줄 수 (더보기마다 이만큼 더)

export default {
  name: 'LogPanel',
  components: { GiftIcon },
  props: {
    entries: { type: Array, required: true },
    diary: { type: Array, required: true },
    notes: { type: Array, default: () => [] },
    open: { type: Boolean, default: false },
    minImportance: { type: Number, default: 1 },
  },
  emits: ['toggle'],
  data() {
    return {
      tab: 'log',
      tabs: [{ id: 'log', label: '로그' }, { id: 'diary', label: '일기' }, { id: 'notes', label: '쪽지' }],
      PAGE,
      limit: PAGE,
      announce: '',
      lastAnnounced: 0,
    }
  },
  computed: {
    notesDesc() { return [...this.notes].reverse() },
    bundled() {
      const min = this.minImportance
      return bundleEntries(this.entries.filter((e) => (e.kind !== 'speech' || e.speech) && (e.importance ?? 1) >= min))
    },
    // 최신이 맨 위
    shown() { return this.bundled.slice(-this.limit).reverse() },
    diaryDesc() { return [...this.diary].reverse() },
    peekText() {
      const last = [...this.entries].reverse().find((e) => e.kind !== 'speech')
      return last ? `${last.hhmm} ${last.text}` : '기록 펼치기'
    },
  },
  watch: {
    // feed 는 push/splice 로 바뀌어서 entries 자체는 같은 배열이다. bundled 는 바뀔 때마다 새 배열이라 이걸 본다.
    bundled(now, before) {
      // 새 기록은 맨 위에 생긴다. 아래쪽을 읽는 중이면 보던 줄이 그 자리에 있게 맞춘다
      const el = this.$refs.list
      if (el && el.scrollTop > 8) {
        // 보던 줄이 30줄 창 밖으로 밀려나지 않게 새로 온 만큼 창을 늘린다
        const lastId = before?.[before.length - 1]?.id
        const i = now.findIndex((e) => e.id === lastId)
        if (i >= 0) this.limit += now.length - 1 - i
        const box = el.getBoundingClientRect().top
        const anchor = [...el.querySelectorAll('li[data-id]')].find((li) => li.getBoundingClientRect().bottom > box)
        if (anchor) {
          const id = anchor.dataset.id
          const top = anchor.getBoundingClientRect().top
          this.$nextTick(() => {
            const same = [...el.querySelectorAll('li[data-id]')].find((li) => li.dataset.id === id)
            if (same) el.scrollTop += same.getBoundingClientRect().top - top
          })
        }
      }
      // 화면 읽기: 중요한 일만, 15초에 한 번까지
      const last = this.entries[this.entries.length - 1]
      const t = Date.now()
      if (last && last.importance >= 3 && t - this.lastAnnounced > 15000) {
        this.announce = `${last.hhmm} ${last.text}`
        this.lastAnnounced = t
      }
    },
  },
  methods: {
    speechText(s) {
      if (s.style === 'note') return `✉ ${s.text}`
      return s.style === 'gesture' ? `(${s.text})` : `「${s.text}」`
    },
  },
}
</script>
