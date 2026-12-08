# 어항 게임 — 기획·설계 인계 문서 (Claude Code용)

> 이 문서만 보고 처음부터 구현할 수 있도록 정리했다. 모르는 부분은 추측하지 말고 "미정" 항목으로 남긴 뒤 질문할 것.

---

## 0. 작업 원칙

- 답변·주석·커밋 메시지는 한국어.
- 스택: **Vue 3 Options API + SCSS + Vite + JavaScript**. Vuex/Pinia, UI 라이브러리 쓰지 않음. 게임 상태는 엔진이 갖고, 화면은 엔진의 스냅샷을 그리기만 한다.
- 엔진은 **순수 JS 모듈**로 분리해서 Node와 브라우저에서 똑같이 돈다. DOM, Vue, `window`를 엔진 안에서 참조하지 않는다.
- 캐릭터·행동·장소·사건·대사는 전부 **JSON 데이터**. 코드 수정 없이 데이터만 추가해 확장할 수 있어야 한다.
- 데이터 검증기를 만든다. 잘못된 키, 없는 장소 참조, 범위를 벗어난 수치는 한국어 오류 메시지로 알려준다.
- **대사(lines.json)의 문장은 사용자가 직접 쓴다.** AI는 상황 키와 `"(임시)"` 수준의 짧은 자리표시 문장만 넣는다. 캐릭터 말투를 대신 확정하지 않는다.
- 난수는 시드 고정 가능한 PRNG를 쓴다 (같은 시드 → 같은 결과).
- 테스트는 `node:test`.

---

## 1. 게임 개요

- 한 줄 컨셉: 파이널판타지14의 **돌의 집**(새벽의 혈맹 거점) 단면 안에서 캐릭터들이 각자 성격대로 먹고 자고 놀고 부딪히는 모습을 어항처럼 지켜보는 개인용 웹게임.
- **보는 사람은 조작하지 않는다.** 화면을 열면 바로 시간이 흐른다.
- 허용하는 입력은 관찰용뿐이다.
  - 시간 속도: 일시정지 / 1x / 3x
  - 캐릭터 클릭 → 상태 카드 열기 (읽기 전용)
  - 로그·일기 스크롤
- 엔딩 없음. 계속 흐른다.
- 개인 팬 게임. 배포·수익화 계획 없음.

---

## 2. 시스템 구조

```
src/engine/            순수 JS. Node/브라우저 공용
  clock.js             게임 시계, 시간대, 날씨
  rng.js               시드 PRNG
  needs.js             욕구 감소·회복
  brain.js             행동 선택 (유틸리티 AI)
  movement.js          방 단위 지점 그래프 이동
  social.js            상호작용 판정, 관계·기억 갱신
  events.js            랜덤 사건
  log.js               로그·하이라이트·일기
  engine.js            createWorld(opts) — 위 모듈을 묶는 진입점
  validate.js          데이터 검증기
data/
  characters.json
  actions.json
  interactions.json
  places.json
  events.json
  lines.json
src/App.vue, src/components/*.vue
src/styles/main.scss
sim.js                 CLI 시뮬레이터 (텍스트 로그 + 통계)
tests/
```

엔진 API (최소):

```js
const world = createWorld({ data, seed, startTime })
world.tick(n)          // n틱 진행
world.snapshot()       // 화면용 읽기 전용 상태
world.logs             // 로그 배열
world.exportState()    // 저장용 JSON
world.importState(s)
world.catchUp(ms)      // 부재 시간 따라잡기 → 요약 반환
```

---

## 3. 시간

```
1틱 = 게임 1분
1x 속도: 실제 1초 = 1틱 → 게임 하루 = 실제 24분
3x: 실제 1초 = 3틱
엔진은 틱 단위로만 계산하고, 화면은 틱 사이를 보간해 부드럽게 이동시킨다
시간대: 아침(06–11) / 낮(11–17) / 저녁(17–21) / 밤(21–06)
날씨: 맑음 / 흐림 / 비 / 눈 — 하루 1~2회 바뀜
```

부재 중 진행:

- 다시 열면 닫혀 있던 시간을 빠르게 돌린다. **최대 8시간(게임 480분이 아니라 실제 8시간 분량)까지만** 따라잡는다.
- 따라잡은 구간의 하이라이트 3~5개를 "그동안 있었던 일"로 보여준다.

---

## 4. 캐릭터 모델

### 4-1. 성격 7축 (0~100, 50이 보통)

| 축 | 높으면 | 영향 |
|---|---|---|
| 활력 | 계속 움직임 | 기력 감소 속도, 활동적 행동 선호 |
| 사교성 | 먼저 말 걸고 무리에 낌 | 교류 감소 속도, 말 걸기 확률 |
| 다정함 | 챙기고 양보함 | 돕기·선물, 호감 상승 폭 |
| 장난기 | 놀리고 엉뚱함 | 장난 행동, 다툼 확률 소폭 상승 |
| 성실함 | 루틴·일을 지킴 | 루틴 준수율, 집안일·훈련 선호 |
| 예민함 | 기분 변동 크고 거절 잦음 | 기분 변동 폭, 거절 확률 |
| 호기심 | 새것·사건에 먼저 반응 | 이벤트 반응, 안 해본 행동 선호 |

### 4-2. 욕구 (0~100, 시간에 따라 감소)

- `기력` 잠·휴식으로 회복
- `배부름` 먹기로 회복
- `즐거움` 놀기·취미로 회복
- `교류` 대화·같이 하기로 회복

캐릭터마다 감소 배율(`needRates`, 기본 1.0)이 있다.

기분 = 욕구 평균 + 최근 기억 보정 → 상태 라벨:
`신남 / 평온 / 심심 / 졸림 / 출출 / 외로움 / 언짢음`

### 4-3. 특성 (quirks)

7축으로 표현이 안 되는 성격은 **특성**으로 따로 둔다. 특성은 엔진의 훅(점수 계산, 수락 판정, 기억 지속 시간, 이벤트 반응)에 끼어드는 규칙이다. 특성은 `id`와 파라미터를 가진 데이터로 두고, 각 `id`에 대응하는 규칙 함수는 엔진의 `quirks/` 레지스트리에 둔다.

### 4-4. 취향 · 루틴 · 시그니처

- `likes` / `dislikes`: 행동 태그, 장소, 다른 캐릭터
- `routine`: 기상·취침 경향, 고정 습관
- `signature`: 그 캐릭터만 하는 행동 id 목록 (actions.json의 `owner` 필드로 연결)

---

## 5. 행동 선택 (유틸리티 AI)

현재 행동이 끝났거나 중단되면, 할 수 있는 행동마다 점수를 매긴다.

```
점수 = 욕구 긴급도 × 성격 적합도 × 취향 보정 × 상황 보정 × 반복 감점 × 흔들림 × 특성 보정

욕구 긴급도  행동이 회복시키는 욕구 기준. (1 - 욕구/100)^2 를 합산, 최소 0.05
성격 적합도  1 + Σ(행동의 traits 가중치 × (성격값 - 50) / 50), 최소 0.1
취향 보정    좋아하는 태그 ×1.3, 싫어하는 태그 ×0.4
상황 보정    시간대·날씨·같은 방 인원 (예: 밤 산책 ×0.2)
반복 감점    최근 5개 행동에 있으면 ×0.5
흔들림       0.85 ~ 1.15
특성 보정    해당 캐릭터 특성 규칙이 곱함

→ 상위 3개 중 점수 비례로 뽑는다 (1등 고정 금지, 완전 랜덤 금지)
```

중단 규칙:

- 어떤 욕구든 10 이하면 하던 일을 멈추고 회복 행동을 우선한다.
- 누가 말을 걸면 현재 행동의 `interruptible`과 수락 판정으로 받을지 정한다.

### actions.json 예시

```json
{
  "id": "read_book",
  "label": "책 읽기",
  "place": "hall",
  "object": "sofa",
  "duration": [30, 90],
  "effects": { "즐거움": 15, "기력": -2 },
  "traits": { "호기심": 0.6, "활력": -0.4 },
  "tags": ["조용함", "혼자"],
  "time": ["아침", "낮", "저녁"],
  "interruptible": true,
  "owner": null,
  "lines": "read_book"
}
```

- `owner`가 있으면 그 캐릭터 전용(시그니처) 행동.
- `place`가 `"outside"`면 외출 행동 (7절 참고).
- 여러 날에 걸친 행동(`multiDay: true`, `progress` 누적)도 지원한다. 예: 키체의 옷 짓기.

---

## 6. 상호작용 · 관계

### 6-1. 관계

방향이 있는 관계(A→B와 B→A가 다를 수 있음).

```
호감    -100 ~ 100
친숙도     0 ~ 100   같이 보낸 시간. 오래 안 만나면 천천히 감소
라벨 (계산으로 결정)
  친숙 < 30                  → 낯섦
  친숙 30~69, 호감 -20~59    → 아는 사이
  친숙 ≥ 70, 호감 ≥ 60       → 단짝
  친숙 ≥ 70, 호감 < -20      → 앙숙
  수동 지정 라벨(부부 등)은 계산보다 우선
```

### 6-2. 판정

```
1) 거는 쪽: 사교성 · 교류 욕구 · 상대에 대한 호감 → 말 걸기 점수
   (행동 후보 중 하나로 같이 경쟁)
2) 받는 쪽 수락 확률: 기분 · 하던 일 · 호감 · 예민함 · 특성
   → 수락 / 건성으로 받음 / 거절
3) 결과: 즐거웠음 / 어색했음 / 투닥거림
   호감 변화 = 상호작용 기본값 × 궁합 × 결과 배율
   친숙도는 결과와 상관없이 소폭 증가
```

- 궁합은 성격 거리로 자동 계산하고, `pairOverrides`로 덮어쓴다.
- 거절·다툼도 로그에 남긴다 (볼거리).
- **기억**: 상호작용 결과는 일정 시간 기억으로 남아 기분과 다음 상호작용 점수에 영향을 준다. 기본 지속 3시간(게임), 특성으로 배율 조정.

### interactions.json 예시

```json
{
  "id": "chat",
  "label": "수다 떨기",
  "duration": [10, 30],
  "base": { "호감": 3, "친숙도": 2 },
  "effects": { "교류": 20 },
  "traits": { "사교성": 0.7 },
  "pair": null,
  "lines": { "start": "chat_start", "good": "chat_good", "awkward": "chat_awkward", "fight": "chat_fight", "refuse": "chat_refuse" }
}
```

`pair`가 있으면 그 둘만 하는 페어 전용 상호작용.

---

## 7. 세계

### 7-1. 무대: 돌의 집 (재구성)

원작 내부 구조를 그대로 옮기지 않고, 측면 단면(인형의 집 구도)으로 보기 좋게 재구성한다.

```
[ 2층 ]   키체·테이 방 | 산크레드 방
[ 1층 ]   중앙 홀 | 회의실 | 부엌·식탁
[ 지하 ]  창고 | 훈련 공간
[ 출입구 ] → 외출 지점 (화면 밖)
```

places.json:

```json
{
  "rooms": [
    { "id": "room_couple", "label": "키체·테이 방", "floor": 2, "objects": ["bed_double", "sewing_table", "wash_basin"] },
    { "id": "room_thancred", "label": "산크레드 방", "floor": 2, "objects": ["bed", "desk"] },
    { "id": "hall", "label": "중앙 홀", "floor": 1, "objects": ["sofa", "fireplace", "window"] },
    { "id": "meeting", "label": "회의실", "floor": 1, "objects": ["map_table", "desk"] },
    { "id": "kitchen", "label": "부엌", "floor": 1, "objects": ["stove", "dining_table"] },
    { "id": "storage", "label": "창고", "floor": 0, "objects": ["crates", "weapon_rack"] },
    { "id": "training", "label": "훈련 공간", "floor": 0, "objects": ["dummy"] },
    { "id": "entrance", "label": "출입구", "floor": 1, "objects": ["door"] }
  ],
  "links": [
    ["room_couple", "stairs_up"], ["room_thancred", "stairs_up"],
    ["stairs_up", "hall"], ["hall", "meeting"], ["hall", "kitchen"], ["hall", "entrance"],
    ["hall", "stairs_down"], ["stairs_down", "storage"], ["stairs_down", "training"]
  ]
}
```

이동은 방 단위 지점 그래프(BFS)로 충분하다. 타일 길찾기·내비메시 쓰지 않는다. 방 안에서는 오브젝트 위치로 걸어간다.

### 7-2. 외출

- `place: "outside"` 행동은 출입구로 걸어가서 화면 밖으로 나간다.
- 외출 시간 60~240분.
- **동시에 밖에 있을 수 있는 인원은 1명.** 예외는 페어 전용 "같이 외출"뿐.
- 돌아오면 로그에 한 줄을 남긴다 (가져온 물건·음식 또는 바깥 소식). 문장은 lines.json.

### 7-3. 랜덤 사건

events.json으로 정의. 예: 택배 도착, 이상한 소리, 누가 간식 두고 감, 비 새는 곳 발견.

```json
{
  "id": "parcel",
  "label": "택배 도착",
  "weight": 1,
  "time": ["낮"],
  "place": "entrance",
  "react": { "traits": { "호기심": 1.0 }, "max": 2 },
  "lines": "event_parcel"
}
```

반응할 캐릭터는 반응 점수(성격·특성) 상위 `max`명.

---

## 8. 캐릭터 데이터

등장 캐릭터는 4명이다 (키체·테이·산크레드 + 모모). 모모는 [`plan.md`](plan.md) C절에서 추가했다.

| id | 캐릭터 | 누구의 캐릭터 |
|---|---|---|
| khice | 키체 레부 | 사용자(제작자)의 OC |
| tei | 테이 | 친구(이 게임을 보는 사람)의 OC |
| thancred | 산크레드 | 친구가 좋아하는 FF14 원작 캐릭터 |

이 게임은 친구가 보는 어항이다. 테이와 산크레드가 나오는 장면이 충분히 자주, 잘 보이도록 밸런스를 잡는다.

### 8-1. 키체 레부 (khice)

- FF14 미코테(달의 수호자) 여성, 음유시인. 테이의 아내.
- 원작 기반 OC. 호기심 많은 전형적 모험가, 저돌적, 즉흥적, 정 많고 책임감 강함(혼자 떠맡음), 사람을 좋아하지만 낯을 가림. 평소 말투는 담담하고 웃음이 터지면 크게 웃음. 먹는 걸 매우 좋아함. 손을 가만히 못 둠. 잠버릇이 나빠 침대에서 자주 떨어짐(옆에서 막아주는 사람이 있으면 덜함). 들어주는 사람이 생긴 뒤로는 늘 노래함. 옷을 직접 지어 입기도 함. 꽉 막힌 사람, 남을 막 대하는 사람과는 사이가 나쁨.

```json
{
  "id": "khice",
  "name": "키체 레부",
  "room": "room_couple",
  "traits": { "활력": 80, "사교성": 55, "다정함": 85, "장난기": 45, "성실함": 30, "예민함": 35, "호기심": 90 },
  "needRates": { "기력": 1.2, "배부름": 1.4, "즐거움": 1.3, "교류": 1.0 },
  "likes": ["먹기", "새 음식", "노래", "옷 짓기", "씻기"],
  "dislikes": [],
  "routine": { "wake": [7, 10], "sleep": [23, 1] },
  "quirks": [
    { "id": "shy_with_strangers", "params": { "familiarityBelow": 40, "initiateMul": 0.4, "awkwardBonus": 0.2 } },
    { "id": "takes_over", "params": { "ignoresLowEnergy": true } },
    { "id": "fidget", "params": { "idleMotionMul": 2 } },
    { "id": "sings_for_listener", "params": { "singMulWithOthers": 2.5, "soloOnlyInstrument": true } },
    { "id": "falls_off_bed", "params": { "chanceAlone": 0.25, "chanceWithPartner": 0.04, "partner": "tei" } },
    { "id": "burst_laugh", "params": { "onGreatResult": 0.3 } },
    { "id": "dislikes_type", "params": { "targetKindnessMax": 30, "targetSensitivityMin": 70, "startAffection": -15, "fightMul": 1.5 } }
  ],
  "signature": ["chin_on_hand_window", "sew_clothes", "sing", "bring_back_food", "long_bath"],
  "neverDo": []
}
```

- `sew_clothes`(바느질)는 여러 날에 걸친 행동. 앉을 때마다 crafts(옷·인형·자수 손수건) 중 다음 작품을 골라 이어 만들고, 완성하면 종류별 개수(`crafts.counts`)가 하나 오른다. 지은 옷 수가 옷차림(`outfit`).
- `bring_back_food`는 외출 행동. 돌아오면 음식을 들고 오고, 이후 `share_food` 페어 상호작용 점수가 오른다.
- 온천은 무대에 없다. 외출에서 "온천에 다녀왔다"는 결과로만 처리한다.

### 8-2. 테이 (tei, 본명 김태희)

- 친구의 OC. FF14 기반, 남성 용기사. 키체의 남편.
- 과묵(말하는 모습을 거의 볼 수 없음), 낙천적·온화, 화를 거의 안 냄, 거절도 잘 안 함. 엉뚱하고 제스처가 민망할 정도로 과함. 말보다 행동. 호탕하게 자주 웃음. 멍때릴 때가 많지만 가만히 있는 건 싫어함. 호기심이 많고 하나에 꽂히면 집착하듯 반복. 아침형, 잘 먹음, 잘 씻음, 매우 건강. 키체를 좋아하고 자주 응시함. 산크레드에게는 큰 관심 없음. 키체를 해치는 행동은 절대 하지 않음.

```json
{
  "id": "tei",
  "name": "테이",
  "room": "room_couple",
  "traits": { "활력": 75, "사교성": 30, "다정함": 70, "장난기": 65, "성실함": 50, "예민함": 10, "호기심": 85 },
  "needRates": { "기력": 0.8, "배부름": 1.4, "즐거움": 1.3, "교류": 0.7 },
  "likes": ["키체", "몸 쓰는 일", "멋있어 보이는 것", "먹기"],
  "dislikes": ["가만히 있기"],
  "routine": { "wake": [5, 7], "sleep": [22, 23], "wash": ["아침", "훈련 후"] },
  "quirks": [
    { "id": "gaze_at", "params": { "target": "khice", "whenIdleSameRoom": true, "waitAtWindowWhenTargetOut": true, "socialDecayMulWhenTargetOut": 1.5 } },
    { "id": "acts_not_words", "params": { "lineStyle": "silent_or_gesture", "physicalInteractionMul": 1.5 } },
    { "id": "never_refuses", "params": { "minAccept": 0.9 } },
    { "id": "zone_out", "params": { "duration": [3, 10], "funDrainMulIfLong": 2 } },
    { "id": "obsession", "params": { "chanceOnFirstTry": 0.3, "durationMinutes": [1440, 2880], "scoreMul": 2, "noRepeatPenalty": true } },
    { "id": "hearty_laugh", "params": { "laughReactionMul": 2 } }
  ],
  "signature": ["gaze_khice", "polish_lance", "swing_lance", "wear_random_clothes", "big_gesture", "repeat_obsession"],
  "neverDo": [{ "type": "harm", "target": "khice", "note": "테이→키체 상호작용 결과에서 '투닥거림'이 나오지 않게 한다" }]
}
```

- 대사는 대부분 `"…"` 또는 제스처 아이콘. 말풍선 대신 아이콘 풍선을 쓰는 비율을 높인다.
- 키체 노래를 들을 때는 가만히 있어도 즐거움이 줄지 않는다 (`zone_out`·`dislikes: 가만히 있기`의 유일한 예외).

### 8-3. 산크레드 (thancred, Thancred Waters)

- FF14 원작 캐릭터, 새벽의 혈맹. 건브레이커.
- 기준 시점: **칠흑의 반역자 후반 ~ 효월의 종언** (칠흑 초반의 날 선 시기 제외).
- 말 잘하고 무표정한 농담이 많음. 겉은 퉁명스러워도 행동은 보호적. 힘들면 일에 파묻혀 버팀. 실수하면 오래 자책함. 린에게는 무뚝뚝하지만 속 깊은 아버지 같은 존재. 경계심이 몸에 배어 있음. 여성에게 칭찬을 잘하던 옛 버릇이 남아 있음(아주 드물게만, 기혼인 키체에게는 꺼둠).
- 무대에 나오지 않는 관련 인물: 린, 가이아 (이름으로만 언급).

```json
{
  "id": "thancred",
  "name": "산크레드",
  "nameEn": "Thancred Waters",
  "room": "room_thancred",
  "traits": { "활력": 70, "사교성": 55, "다정함": 65, "장난기": 55, "성실함": 75, "예민함": 35, "호기심": 40 },
  "needRates": { "기력": 0.9, "배부름": 0.9, "즐거움": 0.8, "교류": 0.8 },
  "likes": ["훈련", "무기 손질", "조용한 밤", "린 소식"],
  "dislikes": ["손 놓고 있기", "누가 혼자 무리하는 것"],
  "routine": { "wake": [6, 7], "sleep": [0, 2] },
  "quirks": [
    { "id": "work_to_cope", "params": { "moodAtOrBelow": "언짢음", "workMul": 2, "restMul": 0.5 } },
    { "id": "self_blame", "params": { "badMemoryDurationMul": 2 } },
    { "id": "protector", "params": { "energyBelow": 20, "onInjuryEvent": true, "interruptCurrent": true } },
    { "id": "gruff_kindness", "params": { "helpLineStyle": "gruff", "helpAlwaysPositive": true } },
    { "id": "scout_outing", "params": { "returnWith": "news" } },
    { "id": "thinks_of_ryne", "params": { "letterChancePerDay": 0.4 } },
    { "id": "vigilant", "params": { "firstToReactToEvents": true, "ignoresCuriosity": true } },
    { "id": "old_flirt", "params": { "chance": 0.03, "excludeTargets": ["khice"] } }
  ],
  "signature": ["polish_gunblade", "solo_training", "watch_window", "write_letter_ryne", "stop_overworking_then_help"],
  "neverDo": []
}
```

### 8-4. 시작 관계 · 페어 보정

```json
{
  "relations": [
    { "from": "khice", "to": "tei", "affection": 95, "familiarity": 100, "label": "부부" },
    { "from": "tei", "to": "khice", "affection": 95, "familiarity": 100, "label": "부부" },
    { "from": "thancred", "to": "khice", "affection": 60, "familiarity": 70 },
    { "from": "khice", "to": "thancred", "affection": 60, "familiarity": 70 },
    { "from": "thancred", "to": "tei", "affection": 50, "familiarity": 60 },
    { "from": "tei", "to": "thancred", "affection": 30, "familiarity": 60, "initiateMul": 0.3 }
  ],
  "pairInteractions": [
    { "id": "sleep_together", "pair": ["khice", "tei"], "note": "같은 침대에서 자기. 키체 낙상 확률 감소" },
    { "id": "listen_song", "pair": ["khice", "tei"], "note": "키체 노래 + 테이 듣기" },
    { "id": "lift_up", "pair": ["tei", "khice"], "note": "테이가 키체를 들어올림" },
    { "id": "share_food", "pair": ["khice", "tei"], "note": "키체가 사 온 음식 나눠 먹기" },
    { "id": "outing_together", "pair": ["khice", "tei"], "note": "낮은 확률, 긴 외출. 외출 인원 제한의 유일한 예외" },
    { "id": "stop_each_other", "pair": ["thancred", "khice"], "note": "한쪽이 무리하면 다른 쪽이 말리다가 결국 같이 함" },
    { "id": "one_way_talk", "pair": ["thancred", "tei"], "note": "산크레드가 말 걸면 테이는 수락하지만 반응은 '…'나 과한 제스처뿐. 산크레드는 어깨 으쓱하고 끝" },
    { "id": "witness_fall", "pair": ["thancred", "khice"], "note": "키체 낙상 시 산크레드가 깨어 있으면 보호자 특성 발동. 테이가 이미 옆에 있으면 그냥 돌아감" }
  ]
}
```

---

## 9. 화면 (UI)

### 9-1. 레이아웃

```
PC      [ 무대 70% ][ 로그 30% ]
모바일  [ 무대 ]
        [ 로그 — 아래에서 끌어올리는 시트 ]
```

### 9-2. 구성 요소

- **무대**: 돌의 집 단면. 캐릭터는 방 사이를 걸어 다닌다.
- **말풍선**: 2~4초, 동시에 최대 2개. 나머지는 로그로만.
- **아이콘 풍선**: 행동 중 머리 위 작은 아이콘(책, 컵, 음표, 창 등). 포즈 수를 줄이는 대신 쓴다.
- **로그 피드**: `07:42 테이가 창을 손질한다` 형식. 중요도 3단계. 사소한 행동은 묶어서 한 줄로.
- **캐릭터 카드**(클릭): 지금 하는 일, 속마음 한 줄, 욕구 막대(숫자 함께 표시), 기분 라벨, 관계 목록.
- **오늘의 일기**: 게임 하루가 끝나면 하이라이트 3개 자동 선정. 점수 = 상호작용 결과 강도 + 행동 희귀도.
- **그동안 있었던 일**: 재접속 시 모달 1회.
- **컨트롤**: 일시정지 / 1x / 3x. 화면을 열면 자동 재생.

### 9-3. 저장

- `localStorage`에 `exportState()` 결과 저장. 키: `aquarium-save-v1`.
- 1분(실제)마다, 그리고 `visibilitychange`로 숨겨질 때 저장.
- 저장 시각도 같이 남겨서 재접속 시 `catchUp`에 쓴다.

---

## 10. 디자인 지침

### 10-1. 원칙

- 주인공은 무대. UI는 가장자리, 접을 수 있게.
- 배경 채도는 낮게, 캐릭터가 화면에서 가장 채도 높게.
- 돌 건물: 바탕은 차갑고 어둡게, 사람이 있는 곳(램프 주변)만 따뜻하게.

### 10-2. 캐릭터 그림

```
2~2.5등신, 모든 캐릭터 같은 캔버스 (64×96)
필수 포즈: 서기 / 걷기 2프레임 / 앉기 / 눕기
나머지 행동은 아이콘 풍선으로 대체
대기 모션: 숨쉬기 1~2px 위아래, 가끔 눈 깜박임
키체는 꼼지락 특성으로 대기 모션 빈도 2배
```

그림이 없는 동안은 **캐릭터별 색 사각형 + 이름표**로 시작한다. 그림 교체는 `sprites/{id}/{pose}.png` 경로만 바꾸면 되게 만든다.

### 10-3. 조명 · 색

```scss
$stone-base:    #5b5650;                    // 벽·바닥
$warm-lamp:     rgba(255, 196, 120, 0.25);  // 램프 주변만 밝히는 레이어
$light-morning: rgba(255, 236, 190, 0.18);
$light-day:     transparent;
$light-evening: rgba(255, 170, 110, 0.22);
$light-night:   rgba(20, 25, 50, 0.55);
// 지하(창고·훈련 공간)는 낮에도 $light-night의 절반 + 램프 레이어
```

시간대 변화는 1층 창문과 출입구 쪽 빛으로 주로 보여준다.

### 10-4. 글자

```
로그 본문  15~16px, 행간 1.6
말풍선    13~14px, 한 줄 최대 16자 안팎
시각 표시  font-variant-numeric: tabular-nums
```

### 10-5. 접근성

- `prefers-reduced-motion`이면 숨쉬기·흔들림 끄고 이동만 남긴다.
- 욕구 막대는 색만으로 구분하지 않는다 (숫자·라벨 함께).
- 로그 영역은 `aria-live="polite"`, 단 묶음 처리로 너무 자주 읽히지 않게.

---

## 11. 대사 (lines.json)

```json
{
  "read_book": { "khice": ["(임시)"], "tei": ["…"], "thancred": ["(임시)"] },
  "chat_refuse": { "default": ["(임시)"] },
  "event_parcel": { "default": ["(임시)"] }
}
```

- 상황 키 → 캐릭터 id(없으면 `default`) → 문장 배열.
- 토큰: `{name}`(말하는 사람), `{target}`(상대), `{item}`.
- 한국어 조사 자동 교정: `이(가)`, `을(를)`, `은(는)`, `와(과)`, `(으)로` 표기를 받침에 맞게 바꾼다.
- **문장은 사용자가 채운다.** 구현 후 필요한 상황 키 목록을 `lines-todo.md`로 뽑아 줄 것.

---

## 12. 구현 순서

1. **엔진 + CLI 시뮬레이터** (텍스트 로그만)
   - `node sim.js [seed] [days]`
   - 끝에 캐릭터별 통계 출력: 행동 분포 상위 10개, 혼자/같이 있는 시간 비율, 방별 체류 비율, 외출 횟수, 상호작용 결과 분포
2. **JSON 분리 + 검증기 + 테스트**
3. **무대 렌더링** (색 사각형 + 이름표, 방 단위 이동, 보간)
4. **로그 피드 · 캐릭터 카드 · 일기**
5. **저장 · 부재 중 요약**
6. 그림 · 대사 교체, 밸런스 조정

## 13. 완료 기준 (1단계)

시드 고정으로 7일을 돌렸을 때:

- 키체: 외출·먹기·노래 비중이 셋 중 가장 높다. 혼자 잘 때 낙상 로그가 나오고, 테이와 같이 잘 때는 없다.
- 테이: 이른 아침에 일어나고, 키체와 같은 방에 있는 시간이 가장 길다. 대사 대부분이 `…` 또는 제스처. 꽂힘 상태가 최소 1회 발생한다.
- 산크레드: 훈련·무기 손질·창가 경계 비중이 가장 높다. 랜덤 사건에 가장 먼저 반응한다. 린에게 편지 쓰기가 7일 중 2회 이상.
- 산크레드→테이 상호작용은 있지만 테이→산크레드 시작은 드물다.
- 모모: 건 상호작용 중 장난 비중이 가장 높다. 산크레드에게 먼저 거는 상호작용이 다른 사람보다 많다. 그림 그리기와 물가 외출이 일어난다.
- 산크레드↔모모 사이에는 투닥거림이 없다.
- 무대가 비는 시간(전원 외출)이 0이다.
- 같은 시드 → 같은 로그.

---

## 14. 미정 항목

- 캐릭터 그림: 아직 없음.
- 대사 본문: 사용자가 작성 예정.
- 키체 옷 짓기 완성 시 바뀌는 옷 종류: 그림 수에 맞춰 결정.
