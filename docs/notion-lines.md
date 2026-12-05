# 대사를 노션에서 고치기

대사는 노션 데이터베이스 **어항 대사**에서 고치고, 게임의 `data/lines.json` 으로 가져온다.

- 노션: https://app.notion.com/p/42de98903cbc81a9a6daf09caeacee9f
- 한 줄 = 대사 한 문장. 같은 상황 키·캐릭터에 줄이 여러 개면 그중 하나가 무작위로 나온다.

## 노션에서 하는 일

| 하고 싶은 것 | 방법 |
|---|---|
| 어색한 대사 고치기 | `대사` 칸을 고치고 `상태` 를 **확인함** 으로 |
| 대사 빼기 | `상태` 를 **사용 안 함** 으로 (지우지 않아도 됨) |
| 대사 추가 | 같은 `상황 키`·`캐릭터` 줄을 복제해서 문장만 바꾸기 |
| 특정 상대에게만 하는 말 | `상대` 를 고르기 (예: 테이 → 키체 에게만 반말) |
| 아직 안 본 초안만 보기 | `상태` = **Claude 초안** 으로 필터 |

- `상황 키` 는 게임 내부 이름이라 바꾸면 안 된다 (바꾸면 가져올 때 경고가 뜬다).
- 토큰: `{name}` 말하는 사람, `{target}` 상대, `{item}` 물건, `{nickname}` 별명.
- 조사: `이(가)` `을(를)` `은(는)` `와(과)` `(으)로` 로 쓰면 받침에 맞게 바뀐다.

## 게임으로 가져오기

방법은 셋 중 편한 것.

1. **Claude 에게 부탁** — "노션 대사 가져와 줘" 라고 하면 노션을 읽어서 `lines.json` 을 고친 PR 을 만든다. 설정 필요 없음.
2. **GitHub Actions** — 저장소 Actions 탭 → "노션 대사 동기화" → Run workflow → mode 에서 pull. 고른 브랜치에 커밋된다 (push 를 고르면 반대 방향). (아래 토큰 설정 한 번 필요)
3. **내 컴퓨터에서** — `npm run lines:pull` (확인만: `npm run lines:pull -- --dry`)

`npm run lines:push` 는 반대로 `lines.json` 에만 있는 줄을 노션에 추가한다 (이미 있는 줄은 건드리지 않음). 새 상황 키가 생겼을 때 쓴다.

## 토큰 설정 (처음 한 번)

처음에 대사 724줄을 노션에 올릴 때와, 2·3번 방법으로 가져올 때 필요하다.

1. https://www.notion.so/profile/integrations → 새 통합 만들기 (내부, 이름 예: 어항 대사) → **내부 통합 시크릿** 복사
2. 노션에서 **어항 대사** 페이지 → 오른쪽 위 `…` → 연결(Connections) → 방금 만든 통합 추가
3. 값 넣기
   - GitHub: 저장소 Settings → Secrets and variables → Actions → New repository secret
     - `NOTION_TOKEN` = 복사한 시크릿
     - `NOTION_LINES_DB` = `42de98903cbc81a9a6daf09caeacee9f`
   - 내 컴퓨터: 저장소 루트에 `.env` 파일 (git 에 안 올라감)
     ```
     NOTION_TOKEN=secret_...
     NOTION_LINES_DB=42de98903cbc81a9a6daf09caeacee9f
     ```

## 초안 기록

`data/drafts/*.json` 은 Claude 가 쓴 초안 목록이다. 이미 `lines.json` 에 합쳐져 있고, `lines:push` 가 노션에 올릴 때 이 목록에 있는 줄을 **Claude 초안** 상태로 표시하는 데만 쓴다.
