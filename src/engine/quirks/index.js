// 특성(quirk) 규칙 레지스트리.
// 데이터의 { id, params } 에서 id로 여기의 규칙을 찾는다. 규칙은 엔진의 훅에 끼어든다.
//
// 훅 목록 (모두 선택)
//   scoreMul(w, self, p, cand)              → 행동 점수에 곱할 수
//   ignoreRepeat(w, self, p, cand)          → true면 반복 감점 무시
//   acceptMin(w, self, p, { initiator, interaction }) → 최소 수락 확률
//   outcomeWeights(w, self, p, ctx)         → ctx.weights 를 직접 고친다
//   memoryDurationMul(w, self, p, memory)   → 기억 지속 배율
//   needDecayMul(w, self, p, need)          → 욕구 감소 배율
//   ignoreCritical(w, self, p, need)        → true면 '욕구 10 이하 중단'을 무시
//   eventScore(w, self, p, event, score)    → 사건 반응 점수를 바꿔서 돌려준다
//   onTick / onDayStart(w, self, p)
//   onActionStart(w, self, p, activity)
//   onInteraction(w, self, p, { other, role, interaction, outcome })
//   onInjury(w, self, p, victim)
//   returnLines(w, self, p, activity, key)  → 귀가 대사 키를 바꿔서 돌려준다
//   lineFilter(w, self, p, speech)          → 말풍선을 바꿔서 돌려준다
//   initRelation(w, self, p, other, relation)
//   snapshot(w, self, p)                    → 화면용 추가 정보

const GESTURES = ['엄지척', '팔 벌리기', '고개 끄덕', '가슴 탕탕', '손 흔들기']

const matchesType = (other, p) =>
  other.def.traits.다정함 <= p.targetKindnessMax && other.def.traits.예민함 >= p.targetSensitivityMin

export const QUIRKS = {
  // ─── 키체 ───
  shy_with_strangers: {
    scoreMul(w, self, p, cand) {
      if (cand.kind === 'interaction' && w.rel(self, cand.target).familiarity < p.familiarityBelow) return p.initiateMul
    },
    outcomeWeights(w, self, p, ctx) {
      if (w.rel(self, ctx.other).familiarity < p.familiarityBelow) ctx.weights.awkward += p.awkwardBonus
    },
  },

  takes_over: {
    ignoreCritical(w, self, p, need) {
      return p.ignoresLowEnergy && need === '기력' && (self.activity?.tags ?? []).includes('일')
    },
  },

  fidget: {
    snapshot: (w, self, p) => ({ idleMotionMul: p.idleMotionMul }),
  },

  sings_for_listener: {
    scoreMul(w, self, p, cand) {
      const others = cand.dest ? w.occupants(cand.dest, self).length : 0
      if (cand.def.id === 'sing') return others > 0 ? p.singMulWithOthers : p.soloOnlyInstrument ? 0 : 1
      if (cand.def.id === 'play_lute' && p.soloOnlyInstrument) return others > 0 ? 0 : 1
      if (cand.kind === 'interaction' && (cand.def.tags ?? []).includes('노래')) return p.singMulWithOthers
    },
  },

  falls_off_bed: {
    // 자는 동안 1시간마다 굴림 (혼자/옆에 짝꿍 있음에 따라 확률이 다르다)
    onTick(w, self, p) {
      const a = self.activity
      if (!a || a.kind !== 'sleep' || a.phase !== 'do') return
      if ((w.time - a.startTick) % 60 !== 30) return
      const partner = w.chars[p.partner]
      const beside = partner && w.isAsleep(partner) && partner.node === self.node
      if (!w.rng.chance(beside ? p.chanceWithPartner : p.chanceAlone)) return
      w.stat(self, 'falls', beside ? 'withPartner' : 'alone')
      w.log({ kind: 'fall', importance: 3, actors: [self.id], intensity: 3, key: 'fall_off_bed',
        text: `{name}이(가) 침대에서 굴러떨어졌다${beside ? ' (옆에서 막아줬는데도)' : ''}`, tokens: { name: self.short } })
      w.say(self, 'fall_off_bed', {}, 1)
      w.addMemory(self, 'fall', null, -3)
      w.injury(self)
    },
  },

  burst_laugh: {
    onInteraction(w, self, p, { outcome }) {
      if (outcome !== 'great' || !w.rng.chance(p.onGreatResult)) return
      w.log({ kind: 'laugh', importance: 2, actors: [self.id], intensity: 2, key: 'burst_laugh',
        text: '{name}이(가) 웃음을 크게 터뜨린다', tokens: { name: self.short } })
      w.say(self, 'burst_laugh', {}, 1)
      for (const o of w.occupants(self.node, self)) {
        const mul = w.quirkParam(o, 'hearty_laugh')?.laughReactionMul ?? 1
        w.addNeeds(o, { 즐거움: 5 * mul })
      }
    },
  },

  dislikes_type: {
    initRelation(w, self, p, other, relation) {
      if (!relation.explicit && matchesType(other, p)) relation.affection = p.startAffection
    },
    outcomeWeights(w, self, p, ctx) {
      if (matchesType(ctx.other, p)) ctx.weights.fight *= p.fightMul
    },
  },

  // ─── 테이 ───
  gaze_at: {
    scoreMul(w, self, p, cand) {
      const target = w.chars[p.target]
      if (cand.def.place === `@target:${p.target}`) {
        if (!w.isHome(target)) return 0
        return p.whenIdleSameRoom && target.node === self.node ? 3 : 1.3
      }
      if (cand.def.whenTargetOut === p.target) return p.waitAtWindowWhenTargetOut ? 4 : 1
    },
    needDecayMul(w, self, p, need) {
      if (need === '교류' && !w.isHome(w.chars[p.target])) return p.socialDecayMulWhenTargetOut
    },
  },

  acts_not_words: {
    scoreMul(w, self, p, cand) {
      if (cand.kind === 'interaction' && (cand.def.tags ?? []).includes('몸')) return p.physicalInteractionMul
    },
    lineFilter(w, self, p, speech) {
      if (p.lineStyle !== 'silent_or_gesture') return speech
      if (w.rng.chance(0.45)) return { text: w.rng.pick(GESTURES), style: 'gesture' }
      if (speech.text !== '…' && w.rng.chance(0.7)) return { text: '…', style: 'silent' }
      return { ...speech, style: speech.text === '…' ? 'silent' : speech.style }
    },
  },

  never_refuses: {
    acceptMin: (w, self, p) => p.minAccept,
  },

  zone_out: {
    needDecayMul(w, self, p, need) {
      const a = self.activity
      if (need === '즐거움' && a?.id === 'zone_out' && !self.listening && w.time - a.startTick > 6) return p.funDrainMulIfLong
    },
  },

  obsession: {
    onActionStart(w, self, p, act) {
      if (act.kind !== 'action' || self.tried.includes(act.id)) return
      self.tried.push(act.id)
      const exclude = p.excludeTags ?? ['잠', '먹기', '씻기', '멍']
      if ((act.tags ?? []).some((t) => exclude.includes(t))) return
      if (self.obsession && self.obsession.until > w.time) return
      if (!w.rng.chance(p.chanceOnFirstTry)) return
      const [lo, hi] = p.durationMinutes
      self.obsession = { id: act.id, label: act.label, until: w.time + w.rng.int(lo, hi) }
      w.stat(self, 'obsessions')
      w.log({ kind: 'obsession', importance: 3, actors: [self.id], intensity: 2.5, key: 'obsession_start',
        text: `{name}이(가) '${act.label}'에 꽂혔다`, tokens: { name: self.short } })
      w.say(self, 'obsession_start', { item: act.label }, 1)
    },
    scoreMul(w, self, p, cand) {
      const ob = self.obsession
      if (ob && ob.until > w.time && cand.def.id === ob.id) return p.scoreMul
    },
    ignoreRepeat(w, self, p, cand) {
      const ob = self.obsession
      return p.noRepeatPenalty && ob && ob.until > w.time && (cand.def.id === ob.id || cand.def.virtual === 'obsession')
    },
    snapshot: (w, self) => (self.obsession && self.obsession.until > w.time ? { obsession: self.obsession.label } : {}),
  },

  hearty_laugh: {
    // burst_laugh 쪽에서 laughReactionMul 을 읽어 쓴다.
  },

  // ─── 산크레드 ───
  work_to_cope: {
    scoreMul(w, self, p, cand) {
      if (w.mood(self).label !== p.moodAtOrBelow) return
      const tags = cand.def.tags ?? []
      if (tags.includes('일') || tags.includes('훈련')) return p.workMul
      if (tags.includes('휴식')) return p.restMul
    },
  },

  self_blame: {
    memoryDurationMul: (w, self, p, mem) => (mem.value < 0 ? p.badMemoryDurationMul : 1),
  },

  protector: {
    scoreMul(w, self, p, cand) {
      if (cand.def.requiresOverworker || cand.def.requires?.targetOverworking) {
        const t = cand.target
        if (t && t.needs.기력 < p.energyBelow) return 3
      }
    },
    onInjury(w, self, p, victim) {
      if (!p.onInjuryEvent || victim === self || !w.isHome(self) || w.isAsleep(self)) return
      if (self.activity?.kind === 'outside') return
      w.respondToInjury(self, victim, p.interruptCurrent)
    },
  },

  gruff_kindness: {
    outcomeWeights(w, self, p, ctx) {
      if (p.helpAlwaysPositive && ctx.role === 'initiator' && (ctx.interaction.tags ?? []).includes('도움')) {
        ctx.weights.awkward = 0
        ctx.weights.fight = 0
      }
    },
  },

  scout_outing: {
    returnLines: (w, self, p, act, key) => (p.returnWith === 'news' ? 'return_news' : key),
  },

  thinks_of_ryne: {
    onDayStart(w, self, p) {
      if (w.rng.chance(p.letterChancePerDay)) self.flags.ryneLetter = true
    },
  },

  vigilant: {
    eventScore(w, self, p, ev, score) {
      let s = score
      if (p.ignoresCuriosity) s -= (ev.react?.traits?.호기심 ?? 0) * (self.def.traits.호기심 / 100)
      if (p.firstToReactToEvents) s += 1000
      return s
    },
  },

  old_flirt: {
    onInteraction(w, self, p, { other, role }) {
      if (role !== 'initiator' || other.def.gender !== '여') return
      if ((p.excludeTargets ?? []).includes(other.id) || !w.rng.chance(p.chance)) return
      w.log({ kind: 'flirt', importance: 2, actors: [self.id, other.id], intensity: 1.5, key: 'old_flirt',
        text: '{name}이(가) 옛 버릇대로 {target}에게 칭찬을 건넨다', tokens: { name: self.short, target: other.short } })
      w.say(self, 'old_flirt', { target: other.short }, 1)
    },
  },
}

export const QUIRK_IDS = Object.keys(QUIRKS)
