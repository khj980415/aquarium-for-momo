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

export function spriteFor(id, pose, frame) {
  const poses = SPRITES[id]
  if (!poses) return null
  const name = pose === 'walk' ? `walk${frame + 1}` : pose
  return poses.includes(name) ? spritePath(id, name) : poses.includes('stand') ? spritePath(id, 'stand') : null
}

// 정보창 초상화: public/portraits/{id}.png (128×128). 생기면 여기에 id를 적는다.
// 없는 캐릭터는 정보창에서 색 사각형으로 대신한다.
export const PORTRAITS = ['khice', 'tei', 'momo', 'thancred']
export const portraitPath = (id) => (PORTRAITS.includes(id) ? `portraits/${id}.png` : null)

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
