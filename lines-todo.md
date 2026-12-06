# 대사 작성 목록 (lines-todo)

> `npm run lines-todo` 로 다시 만들 수 있습니다. 문장은 `data/lines.json` 에 씁니다.

- 형식: `"상황 키": { "캐릭터id": ["문장1", "문장2"], "default": ["..."] }` — 여러 문장을 넣으면 그중 하나가 무작위로 나옵니다.
- 토큰: `{name}` 말하는 사람, `{target}` 상대, `{item}` 물건 (꽂힌 행동 이름 등)
- 조사 자동 교정: `이(가)` `을(를)` `은(는)` `와(과)` `(으)로` 로 쓰면 받침에 맞게 바뀝니다.
- 테이는 기본값이 `"…"` 입니다. 그대로 두거나 짧은 말을 넣어도 되고, 엔진이 일정 확률로 `…`/제스처로 바꿉니다 (acts_not_words 특성).
- ☐ = 아직 `(임시)` / ☑ = 작성됨. 지금 채울 곳: **2칸**

| 상황 키 | 언제 나오나 | 말하는 캐릭터 |
|---|---|---|
| `sleep` | 행동 시작: 잠자기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `nap` | 행동 시작: 낮잠 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `eat_meal` | 행동 시작: 밥 먹기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `snack` | 행동 시작: 간식 먹기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `cook` | 행동 시작: 요리하기 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `read_book` | 행동 시작: 책 읽기 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `tidy_storage` | 행동 시작: 창고 정리 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `sit_by_fire` | 행동 시작: 벽난로 쬐기 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `look_outside` | 행동 시작: 창밖 보기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `wash` | 행동 시작: 씻기 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `train` | 행동 시작: 훈련하기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `stretch` | 행동 시작: 몸 풀기 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `study_map` | 행동 시작: 지도 살펴보기 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `go_walk` | 행동 시작: 산책 나가기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `return_walk` | 외출 귀가: 산책 나가기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `chin_on_hand_window` | 행동 시작: 창가에 턱 괴기 | ☑ 키체 |
| `sew_clothes` | 행동 시작: 옷 짓기 | ☑ 키체 |
| `sew_clothes_done` | 완성: 옷 짓기 | ☑ 키체 |
| `sing` | 행동 시작: 노래하기 | ☑ 키체 |
| `play_lute` | 행동 시작: 혼자 연주하기 | ☑ 키체 |
| `bring_back_food` | 행동 시작: 먹을 것 사러 나가기 | ☑ 키체 |
| `return_food` | 외출 귀가: 먹을 것 사러 나가기 | ☑ 키체 |
| `long_bath` | 행동 시작: 온천 다녀오기 | ☑ 키체 |
| `return_hotspring` | 외출 귀가: 온천 다녀오기 | ☑ 키체 |
| `gaze_khice` | 행동 시작: 키체 바라보기 | ☑ 테이 |
| `wait_window` | 행동 시작: 창가에서 기다리기 | ☑ 테이 |
| `polish_lance` | 행동 시작: 창 손질하기 | ☐ 테이 |
| `swing_lance` | 행동 시작: 창 휘두르기 | ☑ 테이 |
| `wear_random_clothes` | 행동 시작: 아무 옷이나 걸쳐 보기 | ☑ 테이 |
| `big_gesture` | 행동 시작: 과한 제스처 | ☑ 테이 |
| `repeat_obsession` | 행동 시작: 꽂힌 것 반복하기 | ☑ 테이 |
| `zone_out` | 행동 시작: 멍때리기 | ☑ 테이 |
| `polish_gunblade` | 행동 시작: 건블레이드 손질 | ☑ 산크레드 |
| `solo_training` | 행동 시작: 혼자 훈련 | ☑ 산크레드 |
| `watch_window` | 행동 시작: 창가에서 경계하기 | ☑ 산크레드 |
| `write_letter_ryne` | 행동 시작: 린에게 편지 쓰기 | ☑ 산크레드 |
| `stop_overworking_then_help` | 행동 시작: 무리하는 사람 말리고 돕기 | ☑ 산크레드 |
| `scout_outing` | 행동 시작: 주변 정찰 | ☑ 산크레드 |
| `return_news` | 외출 귀가: 주변 정찰<br>외출 귀가 (바깥 소식) | ☑ 산크레드 |
| `draw_picture` | 행동 시작: 그림 그리기 | ☑ 모모 |
| `magic_practice` | 행동 시작: 흑마법 연습 | ☑ 모모 |
| `waterside_outing` | 행동 시작: 물가 다녀오기 | ☑ 모모 |
| `return_waterside` | 외출 귀가: 물가 다녀오기 | ☑ 모모 |
| `wait_thancred` | 행동 시작: 창가에서 산크레드 기다리기 | ☑ 모모 |
| `chat_start` | 상호작용 수다 떨기 (start) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `chat_good` | 상호작용 수다 떨기 (good) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `chat_awkward` | 상호작용 수다 떨기 (awkward) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `chat_fight` | 상호작용 수다 떨기 (fight) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `chat_refuse` | 상호작용 수다 떨기 (refuse) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `tease_start` | 상호작용 장난치기 (start) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `tease_good` | 상호작용 장난치기 (good) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `tease_awkward` | 상호작용 장난치기 (awkward) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `tease_fight` | 상호작용 장난치기 (fight) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `tease_refuse` | 상호작용 장난치기 (refuse) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `help_start` | 상호작용 거들기 (start) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `help_good` | 상호작용 거들기 (good) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `help_awkward` | 상호작용 거들기 (awkward) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `help_fight` | 상호작용 거들기 (fight) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `help_refuse` | 상호작용 거들기 (refuse) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `gift_start` | 상호작용 선물하기 (start) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `gift_good` | 상호작용 선물하기 (good) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `gift_awkward` | 상호작용 선물하기 (awkward) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `gift_fight` | 상호작용 선물하기 (fight) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `gift_refuse` | 상호작용 선물하기 (refuse) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `spar_start` | 상호작용 대련 (start) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `spar_good` | 상호작용 대련 (good) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `spar_awkward` | 상호작용 대련 (awkward) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `spar_fight` | 상호작용 대련 (fight) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `spar_refuse` | 상호작용 대련 (refuse) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `eat_together_start` | 상호작용 같이 먹기 (start) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `eat_together_good` | 상호작용 같이 먹기 (good) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `eat_together_awkward` | 상호작용 같이 먹기 (awkward) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `eat_together_fight` | 상호작용 같이 먹기 (fight) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `eat_together_refuse` | 상호작용 같이 먹기 (refuse) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `sleep_together_start` | 상호작용 같이 자기 (start) | ☑ 키체 · ☑ 테이 |
| `sleep_together_good` | 상호작용 같이 자기 (good) | ☑ 키체 · ☑ 테이 |
| `sleep_together_refuse` | 상호작용 같이 자기 (refuse) | ☑ 키체 · ☐ 테이 |
| `listen_song_start` | 상호작용 노래 들려주기 (start) | ☑ 키체 · ☐ 테이 |
| `listen_song_good` | 상호작용 노래 들려주기 (good) | ☑ 키체 · ☑ 테이 |
| `listen_song_awkward` | 상호작용 노래 들려주기 (awkward) | ☑ 키체 · ☐ 테이 |
| `listen_song_refuse` | 상호작용 노래 들려주기 (refuse) | ☑ 키체 · ☐ 테이 |
| `lift_up_start` | 상호작용 번쩍 들어 올리기 (start) | ☑ 테이 · ☑ 키체 |
| `lift_up_good` | 상호작용 번쩍 들어 올리기 (good) | ☑ 테이 · ☑ 키체 |
| `lift_up_awkward` | 상호작용 번쩍 들어 올리기 (awkward) | ☐ 테이 · ☑ 키체 |
| `lift_up_refuse` | 상호작용 번쩍 들어 올리기 (refuse) | ☐ 테이 · ☑ 키체 |
| `share_food_start` | 상호작용 사 온 음식 나눠 먹기 (start) | ☑ 키체 · ☐ 테이 |
| `share_food_good` | 상호작용 사 온 음식 나눠 먹기 (good) | ☑ 키체 · ☑ 테이 |
| `share_food_awkward` | 상호작용 사 온 음식 나눠 먹기 (awkward) | ☑ 키체 · ☐ 테이 |
| `share_food_refuse` | 상호작용 사 온 음식 나눠 먹기 (refuse) | ☑ 키체 · ☐ 테이 |
| `outing_together_start` | 상호작용 같이 외출 (start) | ☑ 키체 · ☑ 테이 |
| `outing_together_good` | 상호작용 같이 외출 (good) | ☑ 키체 · ☑ 테이 |
| `outing_together_refuse` | 상호작용 같이 외출 (refuse) | ☑ 키체 · ☐ 테이 |
| `return_together` | 상호작용 같이 외출 (return) | ☑ 키체 · ☑ 테이 |
| `stop_each_other_start` | 상호작용 말리다가 같이 하기 (start) | ☑ 산크레드 · ☑ 키체 |
| `stop_each_other_good` | 상호작용 말리다가 같이 하기 (good) | ☑ 산크레드 · ☑ 키체 |
| `stop_each_other_refuse` | 상호작용 말리다가 같이 하기 (refuse) | ☑ 산크레드 · ☑ 키체 |
| `one_way_talk_start` | 상호작용 일방적으로 말 걸기 (start) | ☑ 산크레드 · ☐ 테이 |
| `one_way_talk_reply` | 상호작용 일방적으로 말 걸기 (awkward) | ☑ 산크레드 · ☑ 테이 |
| `one_way_talk_refuse` | 상호작용 일방적으로 말 걸기 (refuse) | ☑ 산크레드 · ☐ 테이 |
| `witness_fall_start` | 상호작용 떨어진 키체 살피기 (start) | ☑ 산크레드 · ☐ 키체 |
| `witness_fall_good` | 상호작용 떨어진 키체 살피기 (good) | ☑ 산크레드 · ☑ 키체 |
| `sister_chat_start` | 상호작용 언니 동생 수다 (start) | ☑ 모모 · ☑ 키체 |
| `sister_chat_good` | 상호작용 언니 동생 수다 (good) | ☑ 모모 · ☑ 키체 |
| `sister_chat_awkward` | 상호작용 언니 동생 수다 (awkward) | ☑ 모모 · ☑ 키체 |
| `sister_chat_fight` | 상호작용 언니 동생 수다 (fight) | ☑ 모모 · ☑ 키체 |
| `sister_chat_refuse` | 상호작용 언니 동생 수다 (refuse) | ☑ 모모 · ☑ 키체 |
| `learn_from_master_start` | 상호작용 끼 사부에게 배우기 (start) | ☑ 모모 · ☑ 키체 |
| `learn_from_master_good` | 상호작용 끼 사부에게 배우기 (good) | ☑ 모모 · ☑ 키체 |
| `learn_from_master_awkward` | 상호작용 끼 사부에게 배우기 (awkward) | ☑ 모모 · ☑ 키체 |
| `learn_from_master_fight` | 상호작용 끼 사부에게 배우기 (fight) | ☑ 모모 · ☑ 키체 |
| `learn_from_master_refuse` | 상호작용 끼 사부에게 배우기 (refuse) | ☑ 모모 · ☑ 키체 |
| `tease_tei_start` | 상호작용 테이에게 장난 걸기 (start) | ☑ 모모 · ☐ 테이 |
| `tease_tei_good` | 상호작용 테이에게 장난 걸기 (good) | ☑ 모모 · ☑ 테이 |
| `tease_tei_awkward` | 상호작용 테이에게 장난 걸기 (awkward) | ☑ 모모 · ☑ 테이 |
| `tease_tei_fight` | 상호작용 테이에게 장난 걸기 (fight) | ☑ 모모 · ☐ 테이 |
| `tease_tei_refuse` | 상호작용 테이에게 장난 걸기 (refuse) | ☑ 모모 · ☐ 테이 |
| `follow_thancred_start` | 상호작용 산크레드 졸졸 따라다니기 (start) | ☑ 모모 · ☑ 산크레드 |
| `follow_thancred_good` | 상호작용 산크레드 졸졸 따라다니기 (good) | ☑ 모모 · ☑ 산크레드 |
| `follow_thancred_awkward` | 상호작용 산크레드 졸졸 따라다니기 (awkward) | ☑ 모모 · ☑ 산크레드 |
| `follow_thancred_fight` | 상호작용 산크레드 졸졸 따라다니기 (fight) | ☑ 모모 · ☑ 산크레드 |
| `follow_thancred_refuse` | 상호작용 산크레드 졸졸 따라다니기 (refuse) | ☑ 모모 · ☑ 산크레드 |
| `show_off_thancred_start` | 상호작용 산크레드 앞에서 실력 뽐내기 (start) | ☑ 모모 · ☑ 산크레드 |
| `show_off_thancred_good` | 상호작용 산크레드 앞에서 실력 뽐내기 (good) | ☑ 모모 · ☑ 산크레드 |
| `show_off_thancred_awkward` | 상호작용 산크레드 앞에서 실력 뽐내기 (awkward) | ☑ 모모 · ☑ 산크레드 |
| `show_off_thancred_fight` | 상호작용 산크레드 앞에서 실력 뽐내기 (fight) | ☑ 모모 · ☑ 산크레드 |
| `show_off_thancred_refuse` | 상호작용 산크레드 앞에서 실력 뽐내기 (refuse) | ☑ 모모 · ☑ 산크레드 |
| `check_on_momo_start` | 상호작용 모모 슬쩍 챙기기 (start) | ☑ 산크레드 · ☐ 모모 |
| `check_on_momo_good` | 상호작용 모모 슬쩍 챙기기 (good) | ☑ 산크레드 · ☑ 모모 |
| `check_on_momo_awkward` | 상호작용 모모 슬쩍 챙기기 (awkward) | ☑ 산크레드 · ☑ 모모 |
| `check_on_momo_refuse` | 상호작용 모모 슬쩍 챙기기 (refuse) | ☑ 산크레드 · ☑ 모모 |
| `event_parcel` | 사건 알림: 택배 도착 | ☑ 공통(default) |
| `event_parcel_react` | 사건 반응: 택배 도착 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_strange_noise` | 사건 알림: 이상한 소리 | ☑ 공통(default) |
| `event_strange_noise_react` | 사건 반응: 이상한 소리 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_snack_left` | 사건 알림: 누가 두고 간 간식 | ☑ 공통(default) |
| `event_snack_left_react` | 사건 반응: 누가 두고 간 간식 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_roof_leak` | 사건 알림: 비 새는 곳 | ☑ 공통(default) |
| `event_roof_leak_react` | 사건 반응: 비 새는 곳 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_stray_cat` | 사건 알림: 길고양이 | ☑ 공통(default) |
| `event_stray_cat_react` | 사건 반응: 길고양이 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_xmas_tree` | 사건 알림: 크리스마스 트리 꾸미기 | ☑ 공통(default) |
| `event_xmas_tree_react` | 사건 반응: 크리스마스 트리 꾸미기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_xmas_presents` | 사건 알림: 트리 밑 선물 | ☑ 공통(default) |
| `event_xmas_presents_react` | 사건 반응: 트리 밑 선물 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_snowman` | 사건 알림: 눈사람 만들기 | ☑ 공통(default) |
| `event_snowman_react` | 사건 반응: 눈사람 만들기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_snowball_fight` | 사건 알림: 눈싸움 | ☑ 공통(default) |
| `event_snowball_fight_react` | 사건 반응: 눈싸움 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_snow_window` | 사건 알림: 창밖 눈 구경 | ☑ 공통(default) |
| `event_snow_window_react` | 사건 반응: 창밖 눈 구경 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_hot_cocoa` | 사건 알림: 코코아 끓이기 | ☑ 공통(default) |
| `event_hot_cocoa_react` | 사건 반응: 코코아 끓이기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_rainy_boardgame` | 사건 알림: 비 오는 날 보드게임 | ☑ 공통(default) |
| `event_rainy_boardgame_react` | 사건 반응: 비 오는 날 보드게임 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_rainy_fort` | 사건 알림: 담요 요새 | ☑ 공통(default) |
| `event_rainy_fort_react` | 사건 반응: 담요 요새 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_spring_flowers` | 사건 알림: 벚꽃 가지 꽂기 | ☑ 공통(default) |
| `event_spring_flowers_react` | 사건 반응: 벚꽃 가지 꽂기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_spring_cleaning` | 사건 알림: 봄맞이 대청소 | ☑ 공통(default) |
| `event_spring_cleaning_react` | 사건 반응: 봄맞이 대청소 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_blossom_window` | 사건 알림: 벚꽃 구경 | ☑ 공통(default) |
| `event_blossom_window_react` | 사건 반응: 벚꽃 구경 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_summer_windchime` | 사건 알림: 풍경 달기 | ☑ 공통(default) |
| `event_summer_windchime_react` | 사건 반응: 풍경 달기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_watermelon` | 사건 알림: 수박 쪼개기 | ☑ 공통(default) |
| `event_watermelon_react` | 사건 반응: 수박 쪼개기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_heat_wave` | 사건 알림: 찜통더위 | ☑ 공통(default) |
| `event_heat_wave_react` | 사건 반응: 찜통더위 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_fireflies` | 사건 알림: 반딧불이 | ☑ 공통(default) |
| `event_fireflies_react` | 사건 반응: 반딧불이 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_harvest_basket` | 사건 알림: 가을 수확 | ☑ 공통(default) |
| `event_harvest_basket_react` | 사건 반응: 가을 수확 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_sweet_potato` | 사건 알림: 군고구마 | ☑ 공통(default) |
| `event_sweet_potato_react` | 사건 반응: 군고구마 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_sweep_leaves` | 사건 알림: 낙엽 쓸기 | ☑ 공통(default) |
| `event_sweep_leaves_react` | 사건 반응: 낙엽 쓸기 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `event_halloween` | 사건 알림: 핼러윈 호박 등불 | ☑ 공통(default) |
| `event_halloween_react` | 사건 반응: 핼러윈 호박 등불 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `fall_off_bed` | 침대에서 떨어짐 | ☑ 키체 |
| `witness_fall_partner_there` | 낙상 보러 왔는데 짝꿍이 옆에 있음 | ☑ 산크레드 · ☑ 모모 |
| `burst_laugh` | 웃음 터짐 | ☑ 키체 |
| `obsession_start` | 무언가에 꽂힘 | ☑ 테이 |
| `old_flirt` | 옛 버릇 칭찬 | ☑ 산크레드 |
| `mimic` | 같은 방 사람 말투 흉내 ({item}=원래 대사, {target}=말한 사람) | ☑ 모모 |
| `surprise_mage` | 모모의 흑마법을 처음 보고 놀람 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 |
| `conv_kt_day_recap_1` | 대화 "하루 이야기" 1번째 (꺼내는 쪽) | ☑ 키체 |
| `conv_kt_day_recap_2` | 대화 "하루 이야기" 2번째 (받는 쪽) | ☑ 테이 |
| `conv_kt_day_recap_3` | 대화 "하루 이야기" 3번째 (꺼내는 쪽) | ☑ 키체 |
| `conv_tk_gaze_1` | 대화 "빤히 보기" 1번째 (꺼내는 쪽) | ☑ 테이 |
| `conv_tk_gaze_2` | 대화 "빤히 보기" 2번째 (받는 쪽) | ☑ 키체 |
| `conv_tk_gaze_3` | 대화 "빤히 보기" 3번째 (꺼내는 쪽) | ☑ 테이 |
| `conv_kt_meal_talk_1` | 대화 "밥상 이야기" 1번째 (꺼내는 쪽) | ☑ 키체 |
| `conv_kt_meal_talk_2` | 대화 "밥상 이야기" 2번째 (받는 쪽) | ☑ 테이 |
| `conv_kt_meal_talk_3` | 대화 "밥상 이야기" 3번째 (꺼내는 쪽) | ☑ 키체 |
| `conv_kt_meal_talk_4` | 대화 "밥상 이야기" 4번째 (받는 쪽) | ☑ 테이 |
| `conv_km_sisters_1` | 대화 "언니 동생 수다" 1번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_km_sisters_2` | 대화 "언니 동생 수다" 2번째 (받는 쪽) | ☑ 키체 |
| `conv_km_sisters_3` | 대화 "언니 동생 수다" 3번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_km_sisters_4` | 대화 "언니 동생 수다" 4번째 (받는 쪽) | ☑ 키체 |
| `conv_km_feed_momo_1` | 대화 "밥은 먹었어?" 1번째 (꺼내는 쪽) | ☑ 키체 |
| `conv_km_feed_momo_2` | 대화 "밥은 먹었어?" 2번째 (받는 쪽) | ☑ 모모 |
| `conv_km_feed_momo_3` | 대화 "밥은 먹었어?" 3번째 (꺼내는 쪽) | ☑ 키체 |
| `conv_mt_follow_1` | 대화 "졸졸 따라가기" 1번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_mt_follow_2` | 대화 "졸졸 따라가기" 2번째 (받는 쪽) | ☑ 산크레드 |
| `conv_mt_follow_3` | 대화 "졸졸 따라가기" 3번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_mt_follow_4` | 대화 "졸졸 따라가기" 4번째 (받는 쪽) | ☑ 산크레드 |
| `conv_mt_show_off_1` | 대화 "칭찬받기" 1번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_mt_show_off_2` | 대화 "칭찬받기" 2번째 (받는 쪽) | ☑ 산크레드 |
| `conv_mt_show_off_3` | 대화 "칭찬받기" 3번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_tm_check_1` | 대화 "잠은 잘 자나" 1번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_tm_check_2` | 대화 "잠은 잘 자나" 2번째 (받는 쪽) | ☑ 모모 |
| `conv_tm_check_3` | 대화 "잠은 잘 자나" 3번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_tm_check_4` | 대화 "잠은 잘 자나" 4번째 (받는 쪽) | ☑ 모모 |
| `conv_st_one_way_1` | 대화 "혼자 하는 대화" 1번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_st_one_way_2` | 대화 "혼자 하는 대화" 2번째 (받는 쪽) | ☑ 테이 |
| `conv_st_one_way_3` | 대화 "혼자 하는 대화" 3번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_sk_overwork_1` | 대화 "반씩 하기" 1번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_sk_overwork_2` | 대화 "반씩 하기" 2번째 (받는 쪽) | ☑ 키체 |
| `conv_sk_overwork_3` | 대화 "반씩 하기" 3번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_sk_overwork_4` | 대화 "반씩 하기" 4번째 (받는 쪽) | ☑ 키체 |
| `conv_mt_tease_tei_1` | 대화 "포즈 대결" 1번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_mt_tease_tei_2` | 대화 "포즈 대결" 2번째 (받는 쪽) | ☑ 테이 |
| `conv_mt_tease_tei_3` | 대화 "포즈 대결" 3번째 (꺼내는 쪽) | ☑ 모모 |
| `conv_st_spar_1` | 대화 "대련 뒤" 1번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_st_spar_2` | 대화 "대련 뒤" 2번째 (받는 쪽) | ☑ 테이 |
| `conv_st_spar_3` | 대화 "대련 뒤" 3번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_makeup_1` | 대화 "화해" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_makeup_2` | 대화 "화해" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_gift_thanks_1` | 대화 "선물 고마워" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_gift_thanks_2` | 대화 "선물 고마워" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_fall_worry_1` | 대화 "또 떨어졌다며" 1번째 (꺼내는 쪽) | ☑ 모모 · ☑ 산크레드 · ☑ 테이 |
| `conv_fall_worry_2` | 대화 "또 떨어졌다며" 2번째 (받는 쪽) | ☑ 키체 |
| `conv_fall_worry_3` | 대화 "또 떨어졌다며" 3번째 (꺼내는 쪽) | ☑ 모모 · ☑ 산크레드 · ☑ 테이 |
| `conv_cat_again_1` | 대화 "그 고양이" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_cat_again_2` | 대화 "그 고양이" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_roof_again_1` | 대화 "비 샌 날" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_roof_again_2` | 대화 "비 샌 날" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_where_been_1` | 대화 "어디 다녀왔어?" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_where_been_2` | 대화 "어디 다녀왔어?" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_where_been_3` | 대화 "어디 다녀왔어?" 3번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_fun_again_1` | 대화 "아까 재밌었지" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_fun_again_2` | 대화 "아까 재밌었지" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_ryne_letter_1` | 대화 "린 이야기" 1번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_ryne_letter_2` | 대화 "린 이야기" 2번째 (받는 쪽) | ☑ 키체 · ☑ 모모 |
| `conv_ryne_letter_3` | 대화 "린 이야기" 3번째 (꺼내는 쪽) | ☑ 산크레드 |
| `conv_new_clothes_1` | 대화 "새 옷" 1번째 (꺼내는 쪽) | ☑ 테이 · ☑ 모모 · ☑ 산크레드 |
| `conv_new_clothes_2` | 대화 "새 옷" 2번째 (받는 쪽) | ☑ 키체 |
| `conv_new_clothes_3` | 대화 "새 옷" 3번째 (꺼내는 쪽) | ☑ 테이 · ☑ 모모 · ☑ 산크레드 |
| `conv_rainy_day_1` | 대화 "비 오는 날" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_rainy_day_2` | 대화 "비 오는 날" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_late_night_1` | 대화 "늦은 밤" 1번째 (꺼내는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `conv_late_night_2` | 대화 "늦은 밤" 2번째 (받는 쪽) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `npc_tataru` | 바깥에서 타타루 만남 (타타루의 말, {target}=만난 사람) | ☑ tataru |
| `npc_lyse` | 바깥에서 리세 만남 (리세의 말, {target}=만난 사람) | ☑ lyse |
| `npc_krile` | 바깥에서 쿠루루 만남 (쿠루루의 말, {target}=만난 사람) | ☑ krile |
| `npc_yshtola` | 바깥에서 야슈톨라 만남 (야슈톨라의 말, {target}=만난 사람) | ☑ yshtola |
| `npc_erenville` | 바깥에서 에렌빌 만남 (에렌빌의 말, {target}=만난 사람) | ☑ erenville |
| `npc_urianger` | 바깥에서 위리앙제 만남 (위리앙제의 말, {target}=만난 사람) | ☑ urianger |
| `npc_graha` | 바깥에서 그라하 만남 (그라하의 말, {target}=만난 사람) | ☑ graha |
| `npc_estinien` | 바깥에서 에스티니앙 만남 (에스티니앙의 말, {target}=만난 사람) | ☑ estinien |
| `npc_meet_reply` | 바깥 인물에게 대꾸 ({target}=인물 이름) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `note_read` | 혈맹 쪽지를 읽고 ({target}=보낸 사람) | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `petted` | 플레이어가 쓰다듬음 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `petted_asleep` | 자는 중에 쓰다듬음 | ☑ 공통(default) |
| `snack_given` | 플레이어가 간식을 줌 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `toy_given` | 플레이어가 장난감을 줌 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `woken` | 플레이어가 자는 걸 깨움 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `return_default` | 외출 귀가 (기본) | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `thought_신남` | 캐릭터 카드 속마음: 신남 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `thought_평온` | 캐릭터 카드 속마음: 평온 | ☑ 키체 · ☑ 테이 · ☑ 산크레드 · ☑ 모모 |
| `thought_심심` | 캐릭터 카드 속마음: 심심 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `thought_졸림` | 캐릭터 카드 속마음: 졸림 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `thought_출출` | 캐릭터 카드 속마음: 출출 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `thought_외로움` | 캐릭터 카드 속마음: 외로움 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
| `thought_언짢음` | 캐릭터 카드 속마음: 언짢음 | ☑ 키체 · ☐ 테이 · ☑ 산크레드 · ☑ 모모 |
