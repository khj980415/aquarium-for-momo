# 어항 — 돌의 집

**보러 가기:** https://aquarium-for-momo.vercel.app
(예전 GitHub Pages 주소도 열리지만, AI 대사는 Vercel 주소에서만 나온다)

캐릭터들이 각자 성격대로 먹고 자고 놀고 부딪히는 모습을 어항처럼 지켜보는 개인용 웹게임.
기획·설계 문서: [`docs/spec.md`](docs/spec.md)

## 진행 상황

| 단계 | 내용 | 상태 |
|---|---|---|
| 1 | 엔진 + CLI 시뮬레이터 | ✅ |
| 2 | JSON 분리 + 검증기 + 테스트 | ✅ |
| 3 | 무대 렌더링 (Vue) | ✅ |
| 4 | 로그 피드 · 캐릭터 카드 · 일기 | ✅ |
| 5 | 저장 · 부재 중 요약 | ✅ |
| 6 | 그림 · 대사 교체, 밸런스 | ⏳ |
| C | 모모 추가 (다락방 · 특성 7개 · 페어 상호작용) | ✅ |

## 명령

```bash
npm install                        # 처음 한 번
npm run dev                        # 개발 서버 (브라우저에서 보기)
npm run build                      # dist/ 에 배포용 빌드
node sim.js [seed] [days]          # 텍스트 로그 + 통계 + 완료 기준 점검 (기본: momo 7, 테스트 기준 시드는 c)
node sim.js momo 7 --quiet         # 통계만
node sim.js momo 1 --min-importance=2   # 중요한 로그만
npm test                           # node:test
npm run validate                   # 데이터 검증
npm run lines-todo                 # 써야 할 대사 목록 → lines-todo.md
node scripts/gen-lines-skeleton.js # 새 상황 키를 lines.json 에 "(임시)"로 추가
npm run lines:pull                 # 노션 "어항 대사" → data/lines.json (docs/notion-lines.md)
npm run lines:push                 # lines.json 에만 있는 줄을 노션에 추가
```

## 구조

```
src/App.vue      게임 루프(1x=1초 1틱, 3x), 저장, 부재 따라잡기
src/components/  StoneStage(무대) · LogPanel(로그·일기) · CharacterCard · CatchUpModal · SettingsPanel(설정)
src/game/        save.js(세이브·내보내기/가져오기) · settings.js(화면 설정, 세이브와 따로 저장) · specialLines.js(특별한 순간 AI 대사 호출)
api/             Vercel 함수 — line.js(특별한 순간 AI 대사, docs/ai-lines.md)
src/stage/       무대 좌표(layout.js) · 스냅샷→좌표·포즈(positions.js) · 바닥·계단 이동 경로(routes.js) · 아이콘 글자
src/sprites.js   캐릭터 그림 설정 — 그림이 생기면 public/sprites/{id}/{pose}.png 에 넣고 여기 등록
src/engine/      순수 JS (DOM·Vue·window 참조 없음)
  engine.js      createWorld — tick / snapshot / logs / exportState / importState / catchUp
  clock.js rng.js needs.js brain.js movement.js social.js events.js log.js
  lines.js       대사 선택 · 토큰 · 조사 교정
  quirks/        특성 규칙 레지스트리 (id → 훅)
  validate.js    데이터 검증기
  lineKeys.js    엔진이 쓰는 대사 상황 키 목록
  stats.js       통계 요약 · 완료 기준 점검
data/            characters / actions / interactions / places / events / lines / conversations .json · voices.json(AI 대사용 말투)
```

## 스펙에 없어서 구현하며 정한 것

나중에 바꾸기 쉬운 것들이다. 바꾸고 싶으면 알려 주세요.

- **데이터 필드 추가**
  - 캐릭터: `short`(로그용 짧은 이름), `gender`(산크레드 `old_flirt` 대상 판정용), `nicknames`(상대 id → 별명 목록, 대사 토큰 `{nickname}`)
  - 행동: `log`(로그 서술 문장, 대사가 아님), `icon`, `mods`(상황 보정: time/weather/company), `effectsPerMin`(잠), `listenerEffects`(노래 듣는 사람), `returnLines`/`returnItem`(외출 귀가), `roomOwnersOnly`(세면대는 키체·테이 방 사람만), `requiresFlag`(린 편지), `whenTargetOut`(테이 창가 대기), `weight`, `cooldown`
  - 상호작용: `pairMode`(`ordered`=pair[0]만 시작 / `either`), `replaces`(산크레드→테이는 `chat` 대신 `one_way_talk`), `fixedOutcome`, `requires`, `sleep`/`outside`, `triggerOnly`
  - events.json 은 `{ perDay, events: [...] }` (하루 평균 사건 수 3)
- **특수 장소**: `@room`(자기 방) `@here`(지금 있는 곳) `@target:id`(그 캐릭터가 있는 곳) `@overworker`(무리하는 사람 있는 곳) `outside`
- **욕구 감소량**(게임 1분당): 기력 0.07 · 배부름 0.13 · 즐거움 0.11 · 교류 0.09, 자는 동안 기력 외 ×0.3
- **기분 라벨**: 기억 보정 ≤ -8 또는 점수 < 35 → 언짢음 / 가장 낮은 욕구 < 25 → 졸림·출출·심심·외로움 / 점수 ≥ 72 → 신남 / 나머지 평온
- **관계 라벨**: 스펙 표에 없는 구간(친숙 70↑·호감 -20~59 등)은 `아는 사이`
- **수락 판정**: 기분·호감·예민함·바쁨으로 수락 확률 p, 남은 확률의 40%는 `건성`, 나머지 거절
- **키체 낙상** `chanceAlone`은 **잠든 1시간마다** 굴리는 확률로 해석. 테이가 같은 방에서 자고 있으면 낙상 없음
- **키체·테이 같이 자기**: 테이가 자러 가면 집에 있는 키체는 무조건 같이 눕고, 키체가 자러 가면 테이는 졸리면 무조건, 안 졸려도 85% 확률로 같이 눕는다 (`interactions.json` 의 `joinChance`)
- **테이 neverDo(harm)**: 스펙대로 **테이가 건 상호작용**에서만 투닥거림 0. 키체가 건 상호작용에서 테이와 투닥거릴 수는 있음
- **산크레드 `stop_overworking_then_help`**: 누군가 `일` 태그 행동을 기력 25 미만으로 하고 있을 때 그 사람에게 가서 거드는 행동. 키체와는 페어 `stop_each_other`도 따로 있음
- **테이 `repeat_obsession`**: 꽂힌 행동이 있을 때만 후보에 오르는 가상 행동. 고르면 꽂힌 행동을 한다
- **낮에 지쳐 잠들면** 1.5~3시간만 잔다. 밤잠은 루틴의 기상 시각까지
- **부재 중 따라잡기**: 1x 기준 실제 8시간 = 28,800틱(게임 20일)까지 돌린다 (스펙 그대로)

## 1단계 완료 기준 (시드 `b`, 7일)

`node sim.js b 7 --quiet` 끝부분에서 19개 항목 점검 (모모 4개 포함) → 현재 19/19 통과.
확률 항목(린 편지 하루 40%, 낙상 확률)이라 시드에 따라 한두 개가 빠질 수 있다.

## 화면 메모

- 무대: viewBox `0 -150 1000 790` SVG (다락방 때문에 위로 150 늘림). 방·가구 좌표는 `src/stage/layout.js`.
- 캐릭터는 그림이 생기기 전까지 색 사각형 + 이름표. 서기/걷기 2프레임/앉기/눕기, 숨쉬기·눈 깜박임 (키체는 꼼지락 특성으로 2배 빠름).
- 아이콘 풍선은 지금 짧은 글자(`src/stage/icons.js`). 그림 아이콘이 생기면 교체.
- 말풍선 최대 2개, 약 3초. 나머지는 로그로만.
- 저장: `localStorage['aquarium-save-v1']`, 1분마다 + 탭 숨김 + 페이지 떠날 때. 저장은 브라우저마다 따로라서 친구 화면과 내 화면의 어항은 서로 다르게 흐른다.
- 모바일: 무대를 화면 높이에 맞추고 좌우로 넘겨 본다. 손 떼고 6초 지나면 깨어 있는 캐릭터 쪽으로 카메라가 따라간다.

## 배포

**Vercel (기본)** — 기본 브랜치(`claude/eloquent-johnson-l1ywck`)에 머지되면 Vercel 이 알아서 빌드·배포한다. PR 마다 미리보기 주소도 생긴다.
AI 대사 함수(`api/line.js`)는 Vercel 에서만 돈다. 설정은 [`docs/ai-lines.md`](docs/ai-lines.md).

**GitHub Pages (예비)** — `.github/workflows/deploy-pages.yml` — `main` 또는 `claude/eloquent-johnson-l1ywck` 에 푸시하면 검증 → 테스트 → 빌드 → Pages 배포.
저장소 Settings → Pages → Source 가 **GitHub Actions** 여야 한다. Actions 탭에서 수동 실행(workflow_dispatch)도 된다.
`vite.config.js` 의 `base: './'` (상대 경로) 덕분에 `/aquarium-for-momo/` 하위 경로에서도 그대로 돈다.
