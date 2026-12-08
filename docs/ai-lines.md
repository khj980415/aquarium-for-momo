# 특별한 순간 AI 대사

화해, 선물 고맙다는 말, 길고양이 이야기처럼 **최근에 있었던 일을 꺼내는 대화**(`data/conversations.json` 에서 `recall` 이 있는 대화)가 시작되면, AI 가 그 순간에 맞는 대사를 새로 쓴다.
짝마다 확률을 따로 둔다 (`src/engine/talk.js` 의 `AI_PAIRS`). AI 대사가 많은 순서: 테이·키체 > 모모·산크레드 > 키체·모모 > 테이·모모 > 키체·산크레드 > 테이·산크레드.
AI 를 못 쓰는 상황이면 지금처럼 정해 둔 대사가 나온다. 게임이 멈추거나 깨지는 일은 없다.

- 모델: Google Gemini API **무료 등급**의 `gemini-3.5-flash-lite` (Vercel 환경 변수 `GEMINI_MODEL` 로 바꿀 수 있음)
- 로그에서 AI 가 쓴 대사 끝에는 `✦` 가 붙는다
- 설정 → **특별한 순간 AI 대사** 에서 끌 수 있다

## 흐름

```
게임(브라우저)                           Vercel 함수 api/line.js              Gemini API
  일화를 꺼내는 대화 시작
  → 대화를 잠깐 멈춰 둠 (최대 게임 8분)
  → POST /api/line { 누가, 무슨 일, 시간대, 날씨, 기분 }
                                         데이터 파일로 프롬프트를 만듦
                                         (말투: data/voices.json,
                                          예시: lines.json 의 그 대화 대사)  →  Flash-Lite
                                         ← 2~4턴 JSON
  ← { turns: [{ speaker: 'a', text }, …] }
  → 그 대사로 대화 진행
  실패·늦음·꺼짐 → 정해 둔 대사로 진행
```

- 브라우저는 문장을 보내지 않는다. 그래서 주소를 누가 불러도 이 집 캐릭터 대사 말고는 만들 수 없다.
- API 키는 Vercel 환경 변수에만 있다. 게임 코드나 저장소에는 없다.
- 지난 시간을 따라잡을 때(부재 중 요약)는 AI 를 부르지 않는다.

## 말투 고치기

`data/voices.json` 의 `who`(어떤 사람인지)와 `voice`(말투)를 고치면 다음 배포부터 반영된다.
예시 대사는 노션 대사 DB 의 `conv_…` 줄이 그대로 쓰이니, 노션에서 대사를 고치면 AI 대사의 결도 따라간다.

## 비용과 한도

무료다. 결제 수단을 등록하지 않은 API 키는 Google 쪽 하루 한도를 넘으면 그날은 막힐 뿐(429) 돈이 나가지 않는다. 막히면 정해 둔 대사로 간다.

| 항목 | 값 |
|---|---|
| 무료 한도 (2026년 11월 기준) | Flash-Lite 분당 15번 · 하루 500번. Flash(`gemini-3.8-flash`)는 하루 20번뿐이라 기본값을 Flash-Lite 로 했다 |
| 얼마나 자주 부르나 | 게임 하루(1x 기준 현실 24분)에 2~3번. 1시간 보면 7번 안팎 |
| 우리 쪽 상한 | 브라우저마다 하루 30번, 서버도 하루 200번(`LINE_DAILY_CAP`) |

- 무료 등급에서는 보낸 내용과 답이 Google 제품 개선에 쓰일 수 있고 사람이 볼 수도 있다. 보내는 건 캐릭터 설정과 대사 예시뿐이라 괜찮지만, 개인 정보는 `voices.json` 에 넣지 말 것.
- 한도와 모델 이름은 Google 이 자주 바꾼다. 404(모델 없음)가 나면 AI Studio 의 모델 목록에서 무료 Flash-Lite 이름을 찾아 `GEMINI_MODEL` 에 넣는다.

## 설정 (처음 한 번)

### 1. Gemini API 키 (무료)

1. https://aistudio.google.com 에 Google 계정으로 로그인
2. 왼쪽 **Get API key** → **Create API key** → 새 프로젝트로 만들기
3. 키(`AIza…`) 복사. **채팅이나 저장소에 붙여 넣지 말 것**
4. 결제(Billing)는 설정하지 않는다. 그래야 무료 등급으로 남는다

### 2. Vercel 에 올리기

1. https://vercel.com 에 GitHub 계정으로 가입 (Hobby, 무료)
2. Add New → Project → `aquarium-for-momo` 저장소 Import
3. Framework 는 Vite 로 자동 인식된다. Production Branch 는 저장소 기본 브랜치
4. Environment Variables 에 추가
   - `GEMINI_API_KEY` = 복사한 키
   - (선택) `GEMINI_MODEL` = 모델 이름, 기본 `gemini-3.5-flash-lite`
   - (선택) `LINE_DAILY_CAP` = 서버 하루 상한, 기본 200
5. Deploy → 나온 주소(`https://….vercel.app`)로 들어가면 끝

이후엔 기본 브랜치에 머지될 때마다 Vercel 이 알아서 다시 배포한다.
GitHub Pages 주소도 그대로 열리지만 거기엔 함수가 없어서 정해 둔 대사만 나온다.

### 확인

Vercel 주소에서 설정 → 특별한 순간 AI 대사가 **켜기** 인지 보고, 로그에 `✦` 가 붙은 대사가 나오는지 본다.
안 나오면 Vercel 프로젝트 → Logs 에서 `line:` 으로 시작하는 오류를 찾는다.
`403 FREE_TIER_VERIFICATION_REQUIRED` 가 보이면 AI Studio 에서 전화번호 인증을 한 번 하면 된다.

## 코드 위치

| 파일 | 하는 일 |
|---|---|
| `src/engine/talk.js` | 특별한 순간 판정(`isSpecial`), 요청 만들기, 기다렸다가 AI 대사 또는 정해 둔 대사로 진행 |
| `src/game/specialLines.js` | 브라우저: 서버 호출, 하루 상한, 서버가 없으면 그만 묻기 |
| `api/line.js` | Vercel 함수 (Gemini 호출) |
| `api/_lib/special.js` | 요청 검사, 프롬프트, 응답 꺼내기 |
| `data/voices.json` | 캐릭터 말투 설명 |

대화 하나를 AI 대상에서 빼려면 `conversations.json` 의 그 대화에 `"special": false` 를 넣는다.

## 키체의 하루 일기 (`/api/diary`)

게임 하루가 끝나면(자정) 그날 있었던 일 최대 8개로 일기 한 편을 묶고, **키체 시점**으로 AI 가 일기를 쓴다 (기록 → 일기 탭).
같은 `GEMINI_API_KEY` 를 쓴다. 하루 상한은 `DIARY_DAILY_CAP` (기본 50, 게임 하루 = 1번).

- 게임은 문장 없이 id 만 보낸다: `{ 날짜, 날씨, 키체 기분, 외출 여부, facts: [{ kind, key, actors, outcome, gift, hhmm, heard }] }`.
  문장은 `api/_lib/diary.js` 의 `describeFact` 가 데이터 파일로 만든다 (모르는 id 는 버림).
- 키체가 밖에 있는 동안 집에서 생긴 일은 `heard` → "돌아와 보니 ~했대" 처럼 쓰게 한다.
- 테이는 일기에서 "그이" 라고 부른다. 200~500자, 한두 문단.
- 못 쓰면(서버 없음·실패·설정에서 끔·상한) 그날은 "오늘은 피곤해서 정리만." 과 그날 있었던 일 목록.
- 비운 동안 지나간 날은 부탁하지 않고, 돌아왔을 때 가장 최근 하루만 부탁한다.
- 날짜: 1일째 = 그 세이브를 시작한 현실 날짜를 에오르제아 달력으로 (1월 → 별빛 1월, 2월 → 그림자 1월 … 12월 → 그림자 6월), 그 뒤로 게임 하루마다 +1 (한 달 32일). 이전 세이브는 오늘 현실 날짜가 지금 게임 날짜가 되도록 맞춘다.
