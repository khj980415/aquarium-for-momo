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
//   onHeard(w, self, p, speaker, speech)    → 같은 방 사람이 말했을 때
//   callName(w, self, p, other, name)       → 상대를 부르는 이름({nickname})을 바꿔서 돌려준다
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
      w.recordEpisode('fall', [self], { knownBy: w.everyoneHome() })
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
      // 모임·저녁 차리기처럼 때와 사람이 맞아야 하는 일에는 꽂히지 않는다 (꽂힘은 시간대를 안 본다)
      const def = w.actions.get(act.id)
      if (act.host || def?.gather || def?.then || def?.noDisturb) return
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
      w.say(self, 'old_flirt', { target: other.short, _to: other.id }, 1)
    },
  },

  soft_spot: {
    // 지킬 대상: 대상이 지쳤거나 풀 죽었을 때 더 잘 챙기고, 대상이 건 상호작용은 거절하지 않는다
    scoreMul(w, self, p, cand) {
      const t = cand.target
      if (!t || t.id !== p.target) return
      if (cand.def.id === 'check_on_momo') return needsCare(w, t, p) ? p.checkMul : 0.1
      if (cand.def.requiresOverworker || cand.def.requires?.targetOverworking) return p.helpMul
    },
    acceptMin: (w, self, p, { initiator }) => (initiator.id === p.target ? 1 : null),
    outcomeWeights(w, self, p, ctx) {
      if (ctx.other.id !== p.target) return
      ctx.weights.fight = 0
    },
  },

  // ─── 모모 ───
  prankster: {
    scoreMul(w, self, p, cand) {
      if (cand.kind === 'interaction' && (cand.def.tags ?? []).includes('장난')) return p.teaseMul
    },
    outcomeWeights(w, self, p, ctx) {
      if (ctx.role !== 'initiator' || !(ctx.interaction.tags ?? []).includes('장난')) return
      if ((p.welcomedBy ?? []).includes(ctx.other.id)) {
        ctx.weights.fight *= 0.4
        ctx.weights.good += 0.15
      } else ctx.weights.fight += p.fightBonus
    },
  },

  nicknamer: {
    // 대사 {nickname}: 첫 번째 별명을 주로, 나머지는 가끔
    callName(w, self, p, other, name) {
      const list = self.def.nicknames?.[other.id] ?? []
      if (!list.length || !w.rng.chance(p.chance)) return name
      return list.length === 1 || w.rng.chance(0.75) ? list[0] : w.rng.pick(list.slice(1))
    },
  },

  mimic: {
    onHeard(w, self, p, speaker, speech) {
      if (speech.style !== 'say' || w.isAsleep(self)) return
      if ((self.flags.mimicUntil ?? 0) > w.time || !w.rng.chance(p.chance)) return
      self.flags.mimicUntil = w.time + p.cooldownMinutes
      w.stat(self, 'mimics')
      w.log({ kind: 'mimic', importance: 2, actors: [self.id, speaker.id], intensity: 1.5, key: 'mimic',
        text: '{name}이(가) {target}의 말투를 흉내 낸다', tokens: { name: self.short, target: speaker.short } })
      w.say(self, 'mimic', { target: speaker.short, item: speech.text, _to: speaker.id }, 1)
    },
  },

  crush: {
    scoreMul(w, self, p, cand) {
      if (cand.kind === 'interaction' && cand.target?.id === p.target) return p.initiateMul
      if (cand.def.whenTargetOut === p.target) return p.waitMul
    },
    outcomeWeights(w, self, p, ctx) {
      if (ctx.other.id === p.target) ctx.weights.awkward += p.awkwardBonus // 괜히 당황
    },
    needDecayMul(w, self, p, need) {
      if (need === '교류' && !w.isHome(w.chars[p.target])) return p.socialDecayMulWhenTargetOut
    },
  },

  fear_of_abandonment: {
    memoryDurationMul: (w, self, p, mem) => (mem.kind === 'refused' ? p.refusedMemoryMul : 1),
    // 집에 깨어 있는 사람이 자기뿐이면 즐거움이 빨리 준다
    needDecayMul(w, self, p, need) {
      if (need !== '즐거움' || !w.isHome(self) || w.isAsleep(self)) return
      if (!w.list.some((o) => o !== self && w.isHome(o) && !w.isAsleep(o))) return p.funDecayMulWhenAlone
    },
  },

  restless: {
    onActionStart(w, self, p, act) {
      if (act.kind !== 'action' || !act.duration) return
      const d = Math.max(3, Math.round(act.duration * p.durationMul))
      act.endTick = act.startTick + d
    },
    scoreMul(w, self, p, cand) {
      if ((cand.def.tags ?? []).includes('가만히 있기')) return p.stillMul
    },
    snapshot: (w, self, p) => ({ idleMotionMul: p.idleMotionMul }),
  },

  surprise_mage: {
    // 흑마법 연습을 처음 본 사람은 한 번 깜짝 놀란다
    onTick(w, self, p) {
      const a = self.activity
      if (!a || a.phase !== 'do' || a.id !== p.action && !(a.tags ?? []).includes('마법')) return
      const seen = (self.flags.magicSeen ??= [])
      for (const o of w.occupants(self.node, self)) {
        if (seen.includes(o.id) || w.isAsleep(o)) continue
        seen.push(o.id)
        w.stat(self, 'magicSurprises')
        w.log({ kind: 'surprise', importance: 3, actors: [o.id, self.id], intensity: 2.5, key: 'surprise_mage',
          text: '{name}이(가) {target}의 흑마법을 처음 보고 눈이 휘둥그레진다', tokens: { name: o.short, target: self.short } })
        w.say(o, 'surprise_mage', { target: self.short, _to: self.id }, 1)
        return
      }
    },
  },
}

/** 지킬 대상을 챙겨야 할 상태인가: 지침 · 언짢음 · 최근 거절당함 */
function needsCare(w, t, p) {
  if (!w.isHome(t) || w.isAsleep(t)) return false
  if (t.needs.기력 < p.energyBelow) return true
  const mood = w.mood(t).label
  if (mood === '언짢음' || mood === '외로움') return true
  return t.memories.some((m) => m.kind === 'refused' && m.until > w.time)
}

export const QUIRK_IDS = Object.keys(QUIRKS)
