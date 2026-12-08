// 캐릭터 그림 설정.
// 그림이 생기면 public/sprites/{id}/{pose}.png 에 넣고, 아래에 그 캐릭터의 포즈 이름을 적는다.
// 포즈: stand / walk1 / walk2 / sit / lie  (캔버스 64×96)
// 적혀 있지 않은 캐릭터는 색 사각형 + 이름표로 그린다.
const POSES = ['stand', 'walk1', 'walk2', 'sit', 'lie']
// stand·sit 은 정면, walk·lie 는 오른쪽을 본 그림 (왼쪽은 무대에서 좌우 반전)
export const SPRITES = {
  khice: POSES,
  tei: POSES,
  thancred: POSES,
  momo: POSES,
}

export const spritePath = (id, pose) => `sprites/${id}/${pose}.png`

// 행동별 앉은 포즈: 활동 id → 포즈 이름. 그림은 public/sprites/{id}/{포즈}1.png, {포즈}2.png (두 장을 천천히 번갈아 보여준다)
// 그 캐릭터 그림이 없으면 평소 앉기 그림을 쓴다. 조금씩 늘려 간다.
export const ACT_POSES = {
  read_book: 'read',
  study_map: 'read',
  draw_picture: 'draw',
  sew_clothes: 'sew',
  polish_gunblade: 'polish',
  eat_together: 'eat',
  eat_meal: 'eat',
  snack: 'eat',
  share_food: 'eat',
  join_dinner: 'eat',
  family_dinner: 'eat',
  snack_left: 'eat',
}
// 캐릭터마다 그려 둔 행동 포즈
export const ACT_SPRITES = {
  khice: ['read', 'sew', 'eat'],
  tei: ['read', 'eat'],
  momo: ['read', 'draw', 'eat'],
  thancred: ['read', 'polish', 'eat'],
}
export const ACT_FRAME_MS = 900

// 지금 활동에 맞는 행동 포즈 이름 (없으면 null). 앉아 있을 때만 쓴다.
export function actPoseFor(id, pose, activityId) {
  if (pose !== 'sit' || !activityId) return null
  const act = ACT_POSES[activityId]
  return act && ACT_SPRITES[id]?.includes(act) ? act : null
}

export function spriteFor(id, pose, frame, act = null) {
  const poses = SPRITES[id]
  if (!poses) return null
  if (act) return spritePath(id, `${act}${(frame ?? 0) + 1}`)
  const name = pose === 'walk' ? `walk${frame + 1}` : pose
  return poses.includes(name) ? spritePath(id, name) : poses.includes('stand') ? spritePath(id, 'stand') : null
}

// 정보창 초상화: public/portraits/{id}.png (128×128). 생기면 여기에 id를 적는다.
// 없는 캐릭터는 정보창에서 색 사각형으로 대신한다.
export const PORTRAITS = ['khice', 'tei', 'momo', 'thancred']
// 기분별 표정: public/portraits/{id}-{표정}.png. 여기 없는 기분(평온·신남·출출)은 기본 초상화를 쓴다.
// 기분 좋을 때가 가장 많아서 원본이 주로 보이게 하고, 웃는 얼굴(excited)은 기뻐하는 순간
// (하트·음표·반짝 감정이 떠 있는 동안: 쓰다듬기, 간식, 즐거운 대화 등)에만 잠깐 보인다.
export const MOOD_PORTRAIT = { 졸림: 'sleepy', 언짢음: 'grumpy', 외로움: 'lonely', 심심: 'bored' }
export const HAPPY_EMOTES = ['heart', 'note', 'sparkle']
export const portraitFace = (mood, emote) => (HAPPY_EMOTES.includes(emote) ? 'excited' : MOOD_PORTRAIT[mood] ?? null)
export const portraitPath = (id, mood, emote) => {
  if (!PORTRAITS.includes(id)) return null
  const face = portraitFace(mood, emote)
  return face ? `portraits/${id}-${face}.png` : `portraits/${id}.png`
}

// 그림이 없는 동안 쓰는 캐릭터 색 (무대에서 가장 채도가 높게)
export const CHAR_COLORS = {
  khice: '#ff8a3d',
  tei: '#3d7bff',
  thancred: '#e0457b',
  momo: '#9b6bff',
}

// 정보창(CharacterCard) 전용 포인트 색. 무대 이름표 색(CHAR_COLORS)과 따로 둔다.
export const CARD_COLORS = {
  khice: '#8CADAA',
  tei: '#DE8238',
  thancred: '#C7C3BE',
  momo: '#343633',
}
