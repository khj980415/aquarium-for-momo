<template>
  <section ref="sheet" class="panel" :class="{ open, dragging: drag?.moved }" aria-label="기록">
    <button class="sheet-handle" type="button" :aria-expanded="open" @click="onHandleClick"
            @pointerdown="dragStart" @pointermove="dragMove" @pointerup="dragEnd" @pointercancel="dragEnd">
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
      <article v-for="(d, di) in diaryDesc" :key="d.day">
        <h3>{{ d.date ?? `${d.day}일째` }}<small v-if="d.date"> · {{ d.day }}일째</small><small v-if="d.weather?.length"> · {{ d.weather.join(' → ') }}</small></h3>
        <template v-if="d.v === 2">
          <p v-if="d.kiche?.text" class="kiche-diary">{{ d.kiche.text }}</p>
          <p v-else-if="diaryPending.includes(d.day)" class="kiche-diary writing">키체가 일기를 쓰는 중…</p>
          <p v-else class="kiche-diary tired">오늘은 피곤해서 정리만.</p>
          <details :open="!d.kiche?.text && !diaryPending.includes(d.day)">
            <summary>그날 있었던 일 {{ d.items.length }}가지</summary>
            <ul><li v-for="(it, i) in d.items" :key="i"><time>{{ it.hhmm }}</time> <GiftIcon v-if="it.gift" :id="it.gift" standalone :size="24" />{{ it.text }}</li></ul>
          </details>
        </template>
        <ul v-else><li v-for="(it, i) in d.items" :key="i"><time>{{ it.hhmm }}</time> <GiftIcon v-if="it.gift" :id="it.gift" standalone :size="24" />{{ it.text }}</li></ul>
      </article>
      <p v-if="!diary.length" class="empty">하루가 끝나면 키체가 그날 일기를 쓴다.</p>
    </div>

    <div v-show="tab === 'talks'" class="talks">
      <section v-for="g in talksByDay" :key="g.day" class="talk-day">
        <h3>{{ g.day }}일째</h3>
        <article v-for="t in g.list" :key="t.id" class="talk-card">
          <header>
            <span class="who">{{ nameOf(t.a) }} · {{ nameOf(t.b) }}</span>
            <span v-if="t.topic" class="topic">{{ t.topic }} 이야기</span>
            <time>{{ t.hhmm }}</time>
          </header>
          <ol>
            <li v-for="(l, i) in t.lines" :key="i" :style="{ '--who': colorOf(l.who) }">
              <img class="face" :src="faceOf(l.who)" alt="" width="32" height="32" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
              <div>
                <b>{{ nameOf(l.who) }}</b>
                <p :class="l.style">{{ l.style === 'gesture' ? `(${l.text})` : l.text }}</p>
              </div>
            </li>
          </ol>
        </article>
      </section>
      <p v-if="!aiTalks.length" class="empty">특별한 순간에 나눈 대화는 지나가도 여기 모인다. (설정에서 AI 대사가 켜져 있을 때)</p>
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
import { CHAR_COLORS, portraitPath } from '../sprites.js'

const PAGE = 30 // 로그를 한 번에 보여 주는 줄 수 (더보기마다 이만큼 더)
const DRAG_SLOP = 6 // 이만큼(px) 움직여야 끌기로 본다. 덜 움직이면 탭
const FLICK = 0.5 // px/ms 이상으로 튕기면 방향대로 열고 닫는다

export default {
  name: 'LogPanel',
  components: { GiftIcon },
  props: {
    entries: { type: Array, required: true },
    diary: { type: Array, required: true },
    diaryPending: { type: Array, default: () => [] }, // 키체가 일기를 쓰는 중인 날
    notes: { type: Array, default: () => [] },
    aiTalks: { type: Array, default: () => [] }, // 지나간 AI 대화 [{ id, day, hhmm, a, b, topic, lines: [{ who, text, style }] }]
    names: { type: Object, default: () => ({}) }, // id → 짧은 이름
    open: { type: Boolean, default: false },
    minImportance: { type: Number, default: 1 },
  },
  emits: ['toggle'],
  data() {
    return {
      tab: 'log',
      tabs: [{ id: 'log', label: '로그' }, { id: 'diary', label: '일기' }, { id: 'talks', label: '대화' }, { id: 'notes', label: '쪽지' }],
      PAGE,
      limit: PAGE,
      announce: '',
      lastAnnounced: 0,
      drag: null, // 모바일 시트 끌기 { y, h, moved, lastY, lastT, v, range }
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
    // 날짜별로, 최신이 맨 위
    talksByDay() {
      const out = []
      for (let i = this.aiTalks.length - 1; i >= 0; i--) {
        const t = this.aiTalks[i]
        if (!t.lines?.length) continue
        const last = out[out.length - 1]
        if (last?.day === t.day) last.list.push(t)
        else out.push({ day: t.day, list: [t] })
      }
      return out
    },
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
    // ── 모바일: 손잡이를 위아래로 끌어 시트를 열고 닫는다 (탭하면 그대로 열고 닫기) ──
    dragStart(e) {
      if (e.button > 0 || !window.matchMedia('(max-width: 760px)').matches) return
      const h = this.$refs.sheet.getBoundingClientRect().height
      this.drag = { y: e.clientY, h, moved: false, lastY: e.clientY, lastT: e.timeStamp, v: 0, range: this.sheetRange() }
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    dragMove(e) {
      const d = this.drag
      if (!d) return
      const dy = e.clientY - d.y
      if (!d.moved && Math.abs(dy) < DRAG_SLOP) return
      d.moved = true
      const dt = e.timeStamp - d.lastT
      if (dt > 0) d.v = (e.clientY - d.lastY) / dt // px/ms, 아래로 +
      d.lastY = e.clientY
      d.lastT = e.timeStamp
      const { min, max } = d.range
      this.$refs.sheet.style.height = `${Math.max(min, Math.min(max, d.h - dy))}px`
    },
    dragEnd(e) {
      const d = this.drag
      if (!d) return
      this.drag = null
      if (!d.moved) return
      this.justDragged = true
      setTimeout(() => { this.justDragged = false }, 0)
      const el = this.$refs.sheet
      const { min, max } = d.range
      const h = el.getBoundingClientRect().height
      // 빠르게 튕기면 그 방향으로, 아니면 절반을 넘었는지로 정한다
      if (e && e.timeStamp - d.lastT > 120) d.v = 0 // 멈췄다가 놓으면 튕긴 게 아니다
      const wantOpen = Math.abs(d.v) > FLICK ? d.v < 0 : h > (min + max) / 2
      el.style.height = '' // 클래스 높이로 돌아가며 부드럽게 마저 움직인다
      if (wantOpen !== this.open) this.$emit('toggle')
      e?.preventDefault?.()
    },
    onHandleClick() {
      if (this.justDragged) return
      this.$emit('toggle')
    },
    // 접힌 높이(--sheet-h, 홈 막대 자리 포함)와 펼친 높이(화면의 62%, .panel.open 과 같음)
    sheetRange() {
      const probe = document.createElement('div')
      probe.style.cssText = 'position:fixed;visibility:hidden;height:var(--sheet-h, 64px)'
      this.$refs.sheet.parentElement.appendChild(probe)
      const min = probe.getBoundingClientRect().height
      probe.remove()
      return { min, max: Math.max(min, document.documentElement.clientHeight * 0.62) }
    },
    nameOf(id) { return this.names[id] ?? id },
    colorOf(id) { return CHAR_COLORS[id] ?? 'currentColor' },
    faceOf(id) { return portraitPath(id) },
    speechText(s) {
      if (s.style === 'note') return `✉ ${s.text}`
      return s.style === 'gesture' ? `(${s.text})` : `「${s.text}」`
    },
  },
}
</script>
