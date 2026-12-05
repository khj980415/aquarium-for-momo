// 착용 악세사리 겹그림: data/accessories.json (scripts/gen-accessories.py 로 만든다)
// 캐릭터·포즈별로 64×96 그림 칸 기준 네모 목록 [x, y, w, color] 이 들어 있다.
import data from '../../data/accessories.json'

/** 포즈 이름(stand/walk/sit/lie) + 걸음 프레임 → 그림 파일 포즈 이름 */
const poseName = (pose, frame) => (pose === 'walk' ? `walk${(frame ?? 0) + 1}` : pose)

/** 하고 있는 악세사리 네모들 (없으면 빈 배열) */
export function accessoryRuns(charId, pose, frame, itemId) {
  if (!itemId) return []
  return data.overlays[charId]?.[poseName(pose, frame)]?.[itemId] ?? []
}
