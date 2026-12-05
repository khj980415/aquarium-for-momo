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

    <ol v-show="tab === 'log'" ref="list" class="log" @scroll="onScroll">
      <li v-for="e in bundled" :key="e.id" :class="`imp${e.importance}`">
        <time>{{ e.hhmm }}</time>
        <div>
          <p v-if="e.bundle" class="bundle">{{ e.bundle.join(' · ') }}</p>
          <p v-else>{{ e.text }}</p>
          <p v-if="e.speech" class="say" :class="e.speech.style">{{ speechText(e.speech) }}<span v-if="e.speech.ai" class="ai" title="AI 가 쓴 대사" aria-label="AI 대사">✦</span></p>
        </div>
      </li>
      <li v-if="!bundled.length" class="empty">{{ minImportance > 1 ? '아직 눈에 띄는 일은 없다.' : '아직 조용하다.' }}</li>
    </ol>

    <div v-show="tab === 'diary'" class="diary">
      <article v-for="d in diaryDesc" :key="d.day">
        <h3>{{ d.day }}일째의 일기</h3>
        <ul><li v-for="(it, i) in d.items" :key="i"><time>{{ it.hhmm }}</time> {{ it.text }}</li></ul>
      </article>
      <p v-if="!diary.length" class="empty">하루가 끝나면 그날의 하이라이트 세 가지가 여기 적힌다.</p>
    </div>

    <p class="sr-only" aria-live="polite">{{ announce }}</p>
  </section>
</template>

<script>
import { bundleEntries } from '../engine/log.js'

export default {
  name: 'LogPanel',
  props: {
    entries: { type: Array, required: true },
    diary: { type: Array, required: true },
    open: { type: Boolean, default: false },
    minImportance: { type: Number, default: 1 },
  },
  emits: ['toggle'],
  data() {
    return {
      tab: 'log',
      tabs: [{ id: 'log', label: '로그' }, { id: 'diary', label: '일기' }],
      stick: true,
      announce: '',
      lastAnnounced: 0,
    }
  },
  computed: {
    bundled() {
      const min = this.minImportance
      return bundleEntries(this.entries.filter((e) => (e.kind !== 'speech' || e.speech) && (e.importance ?? 1) >= min))
    },
    diaryDesc() { return [...this.diary].reverse() },
    peekText() {
      const last = [...this.entries].reverse().find((e) => e.kind !== 'speech')
      return last ? `${last.hhmm} ${last.text}` : '기록 펼치기'
    },
  },
  watch: {
    entries() {
      this.$nextTick(() => {
        const el = this.$refs.list
        if (el && this.stick) el.scrollTop = el.scrollHeight
      })
      // 화면 읽기: 중요한 일만, 15초에 한 번까지
      const last = this.entries[this.entries.length - 1]
      const now = Date.now()
      if (last && last.importance >= 3 && now - this.lastAnnounced > 15000) {
        this.announce = `${last.hhmm} ${last.text}`
        this.lastAnnounced = now
      }
    },
  },
  methods: {
    onScroll() {
      const el = this.$refs.list
      this.stick = el.scrollHeight - el.scrollTop - el.clientHeight < 40
    },
    speechText(s) {
      return s.style === 'gesture' ? `(${s.text})` : `「${s.text}」`
    },
  },
}
</script>
