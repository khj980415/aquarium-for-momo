// 감정 아이콘(이모트)·기분별 걸음 빠르기. 엔진 쪽 규칙만 (그림은 stage/emotes.js).
//
// 다른 기능(관계 이벤트, 계절 행사 등)에서 감정을 띄우려면:
//   w.emote(c 또는 id, 'heart')             // 기본 4분(1x 기준 약 4초)
//   w.emote('khice', 'anger', { minutes: 6 })
// 같은 캐릭터에 새 감정을 띄우면 앞의 것을 바꾼다. 자는 중엔 잠(zzz)이 우선이라 화면에 안 보일 수 있다.

export const EMOTE_KINDS = ['heart', 'anger', 'zzz', 'note', 'sparkle', 'sweat', 'exclaim', 'question', 'gloom', 'dots', 'hungry']
export const EMOTE_MINUTES = 4

// 상호작용 결과 → 두 사람에게 띄울 감정
export const OUTCOME_EMOTE = { great: 'heart', good: 'note', awkward: 'sweat', fight: 'anger' }
// 플레이어 손길 → 감정
export const TOUCH_EMOTE = { pet: 'heart', snack: 'sparkle', toy: 'note', wake: 'exclaim' }

// 기분에 따른 걷는 시간 배율 (1보다 크면 느릿느릿)
export const MOOD_WALK_MUL = { 신남: 0.8, 평온: 1, 심심: 1, 언짢음: 0.9, 출출: 1.2, 외로움: 1.25, 졸림: 1.4 }
export const walkMinutesFor = (base, mood) => Math.max(1, Math.round(base * (MOOD_WALK_MUL[mood] ?? 1)))
