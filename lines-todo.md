# 대사 작성 목록 (lines-todo)

> `npm run lines-todo` 로 다시 만들 수 있습니다. 문장은 `data/lines.json` 에 씁니다.

- 형식: `"상황 키": { "캐릭터id": ["문장1", "문장2"], "default": ["..."] }` — 여러 문장을 넣으면 그중 하나가 무작위로 나옵니다.
- 토큰: `{name}` 말하는 사람, `{target}` 상대, `{item}` 물건 (꽂힌 행동 이름 등)
- 조사 자동 교정: `이(가)` `을(를)` `은(는)` `와(과)` `(으)로` 로 쓰면 받침에 맞게 바뀝니다.
- 테이는 기본값이 `"…"` 입니다. 그대로 두거나 짧은 말을 넣어도 되고, 엔진이 일정 확률로 `…`/제스처로 바꿉니다 (acts_not_words 특성).
- ☐ = 아직 `(임시)` / ☑ = 작성됨. 지금 채울 곳: **173칸**

| 상황 키 | 언제 나오나 | 말하는 캐릭터 |
|---|---|---|
| `sleep` | 행동 시작: 잠자기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `nap` | 행동 시작: 낮잠 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `eat_meal` | 행동 시작: 밥 먹기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `snack` | 행동 시작: 간식 먹기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `cook` | 행동 시작: 요리하기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `read_book` | 행동 시작: 책 읽기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `tidy_storage` | 행동 시작: 창고 정리 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `sit_by_fire` | 행동 시작: 벽난로 쬐기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `look_outside` | 행동 시작: 창밖 보기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `wash` | 행동 시작: 씻기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `train` | 행동 시작: 훈련하기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `stretch` | 행동 시작: 몸 풀기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `study_map` | 행동 시작: 지도 살펴보기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `go_walk` | 행동 시작: 산책 나가기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `return_walk` | 외출 귀가: 산책 나가기 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `chin_on_hand_window` | 행동 시작: 창가에 턱 괴기 | ☐ 키체 |
| `sew_clothes` | 행동 시작: 옷 짓기 | ☐ 키체 |
| `sew_clothes_done` | 완성: 옷 짓기 | ☐ 키체 |
| `sing` | 행동 시작: 노래하기 | ☐ 키체 |
| `play_lute` | 행동 시작: 혼자 연주하기 | ☐ 키체 |
| `bring_back_food` | 행동 시작: 먹을 것 사러 나가기 | ☐ 키체 |
| `return_food` | 외출 귀가: 먹을 것 사러 나가기 | ☐ 키체 |
| `long_bath` | 행동 시작: 온천 다녀오기 | ☐ 키체 |
| `return_hotspring` | 외출 귀가: 온천 다녀오기 | ☐ 키체 |
| `gaze_khice` | 행동 시작: 키체 바라보기 | ☐ 테이 |
| `wait_window` | 행동 시작: 창가에서 기다리기 | ☐ 테이 |
| `polish_lance` | 행동 시작: 창 손질하기 | ☐ 테이 |
| `swing_lance` | 행동 시작: 창 휘두르기 | ☐ 테이 |
| `wear_random_clothes` | 행동 시작: 아무 옷이나 걸쳐 보기 | ☐ 테이 |
| `big_gesture` | 행동 시작: 과한 제스처 | ☐ 테이 |
| `repeat_obsession` | 행동 시작: 꽂힌 것 반복하기 | ☐ 테이 |
| `zone_out` | 행동 시작: 멍때리기 | ☐ 테이 |
| `polish_gunblade` | 행동 시작: 건블레이드 손질 | ☐ 산크레드 |
| `solo_training` | 행동 시작: 혼자 훈련 | ☐ 산크레드 |
| `watch_window` | 행동 시작: 창가에서 경계하기 | ☐ 산크레드 |
| `write_letter_ryne` | 행동 시작: 린에게 편지 쓰기 | ☐ 산크레드 |
| `stop_overworking_then_help` | 행동 시작: 무리하는 사람 말리고 돕기 | ☐ 산크레드 |
| `scout_outing` | 행동 시작: 주변 정찰 | ☐ 산크레드 |
| `return_news` | 외출 귀가: 주변 정찰<br>외출 귀가 (바깥 소식) | ☐ 산크레드 |
| `chat_start` | 상호작용 수다 떨기 (start) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `chat_good` | 상호작용 수다 떨기 (good) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `chat_awkward` | 상호작용 수다 떨기 (awkward) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `chat_fight` | 상호작용 수다 떨기 (fight) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `chat_refuse` | 상호작용 수다 떨기 (refuse) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `tease_start` | 상호작용 장난치기 (start) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `tease_good` | 상호작용 장난치기 (good) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `tease_awkward` | 상호작용 장난치기 (awkward) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `tease_fight` | 상호작용 장난치기 (fight) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `tease_refuse` | 상호작용 장난치기 (refuse) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `help_start` | 상호작용 거들기 (start) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `help_good` | 상호작용 거들기 (good) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `help_awkward` | 상호작용 거들기 (awkward) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `help_fight` | 상호작용 거들기 (fight) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `help_refuse` | 상호작용 거들기 (refuse) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `gift_start` | 상호작용 선물하기 (start) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `gift_good` | 상호작용 선물하기 (good) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `gift_awkward` | 상호작용 선물하기 (awkward) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `gift_fight` | 상호작용 선물하기 (fight) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `gift_refuse` | 상호작용 선물하기 (refuse) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `spar_start` | 상호작용 대련 (start) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `spar_good` | 상호작용 대련 (good) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `spar_awkward` | 상호작용 대련 (awkward) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `spar_fight` | 상호작용 대련 (fight) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `spar_refuse` | 상호작용 대련 (refuse) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `eat_together_start` | 상호작용 같이 먹기 (start) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `eat_together_good` | 상호작용 같이 먹기 (good) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `eat_together_awkward` | 상호작용 같이 먹기 (awkward) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `eat_together_fight` | 상호작용 같이 먹기 (fight) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `eat_together_refuse` | 상호작용 같이 먹기 (refuse) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `sleep_together_start` | 상호작용 같이 자기 (start) | ☐ 키체 · ☐ 테이 |
| `sleep_together_good` | 상호작용 같이 자기 (good) | ☐ 키체 · ☐ 테이 |
| `sleep_together_refuse` | 상호작용 같이 자기 (refuse) | ☐ 키체 · ☐ 테이 |
| `listen_song_start` | 상호작용 노래 들려주기 (start) | ☐ 키체 · ☐ 테이 |
| `listen_song_good` | 상호작용 노래 들려주기 (good) | ☐ 키체 · ☐ 테이 |
| `listen_song_awkward` | 상호작용 노래 들려주기 (awkward) | ☐ 키체 · ☐ 테이 |
| `listen_song_refuse` | 상호작용 노래 들려주기 (refuse) | ☐ 키체 · ☐ 테이 |
| `lift_up_start` | 상호작용 번쩍 들어 올리기 (start) | ☐ 테이 · ☐ 키체 |
| `lift_up_good` | 상호작용 번쩍 들어 올리기 (good) | ☐ 테이 · ☐ 키체 |
| `lift_up_awkward` | 상호작용 번쩍 들어 올리기 (awkward) | ☐ 테이 · ☐ 키체 |
| `lift_up_refuse` | 상호작용 번쩍 들어 올리기 (refuse) | ☐ 테이 · ☐ 키체 |
| `share_food_start` | 상호작용 사 온 음식 나눠 먹기 (start) | ☐ 키체 · ☐ 테이 |
| `share_food_good` | 상호작용 사 온 음식 나눠 먹기 (good) | ☐ 키체 · ☐ 테이 |
| `share_food_awkward` | 상호작용 사 온 음식 나눠 먹기 (awkward) | ☐ 키체 · ☐ 테이 |
| `share_food_refuse` | 상호작용 사 온 음식 나눠 먹기 (refuse) | ☐ 키체 · ☐ 테이 |
| `outing_together_start` | 상호작용 같이 외출 (start) | ☐ 키체 · ☐ 테이 |
| `outing_together_good` | 상호작용 같이 외출 (good) | ☐ 키체 · ☐ 테이 |
| `outing_together_refuse` | 상호작용 같이 외출 (refuse) | ☐ 키체 · ☐ 테이 |
| `return_together` | 상호작용 같이 외출 (return) | ☐ 키체 · ☐ 테이 |
| `stop_each_other_start` | 상호작용 말리다가 같이 하기 (start) | ☐ 산크레드 · ☐ 키체 |
| `stop_each_other_good` | 상호작용 말리다가 같이 하기 (good) | ☐ 산크레드 · ☐ 키체 |
| `stop_each_other_refuse` | 상호작용 말리다가 같이 하기 (refuse) | ☐ 산크레드 · ☐ 키체 |
| `one_way_talk_start` | 상호작용 일방적으로 말 걸기 (start) | ☐ 산크레드 · ☐ 테이 |
| `one_way_talk_reply` | 상호작용 일방적으로 말 걸기 (awkward) | ☐ 산크레드 · ☐ 테이 |
| `one_way_talk_refuse` | 상호작용 일방적으로 말 걸기 (refuse) | ☐ 산크레드 · ☐ 테이 |
| `witness_fall_start` | 상호작용 떨어진 키체 살피기 (start) | ☐ 산크레드 · ☐ 키체 |
| `witness_fall_good` | 상호작용 떨어진 키체 살피기 (good) | ☐ 산크레드 · ☐ 키체 |
| `event_parcel` | 사건 알림: 택배 도착 | ☐ 공통(default) |
| `event_parcel_react` | 사건 반응: 택배 도착 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `event_strange_noise` | 사건 알림: 이상한 소리 | ☐ 공통(default) |
| `event_strange_noise_react` | 사건 반응: 이상한 소리 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `event_snack_left` | 사건 알림: 누가 두고 간 간식 | ☐ 공통(default) |
| `event_snack_left_react` | 사건 반응: 누가 두고 간 간식 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `event_roof_leak` | 사건 알림: 비 새는 곳 | ☐ 공통(default) |
| `event_roof_leak_react` | 사건 반응: 비 새는 곳 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `event_stray_cat` | 사건 알림: 길고양이 | ☐ 공통(default) |
| `event_stray_cat_react` | 사건 반응: 길고양이 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `fall_off_bed` | 침대에서 떨어짐 | ☐ 키체 |
| `witness_fall_partner_there` | 낙상 보러 왔는데 짝꿍이 옆에 있음 | ☐ 산크레드 |
| `burst_laugh` | 웃음 터짐 | ☐ 키체 |
| `obsession_start` | 무언가에 꽂힘 | ☐ 테이 |
| `old_flirt` | 옛 버릇 칭찬 | ☐ 산크레드 |
| `return_default` | 외출 귀가 (기본) | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `thought_신남` | 캐릭터 카드 속마음: 신남 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `thought_평온` | 캐릭터 카드 속마음: 평온 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `thought_심심` | 캐릭터 카드 속마음: 심심 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `thought_졸림` | 캐릭터 카드 속마음: 졸림 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `thought_출출` | 캐릭터 카드 속마음: 출출 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `thought_외로움` | 캐릭터 카드 속마음: 외로움 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
| `thought_언짢음` | 캐릭터 카드 속마음: 언짢음 | ☐ 키체 · ☐ 테이 · ☐ 산크레드 |
