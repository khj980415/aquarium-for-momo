// 겨울 장식 화면 배치 (돌의 집). 그림은 public/deco/*.png, 눈 덮임·지붕 전구는 픽셀 사각형으로 그린다.
import { GROUND_Y, OBJECTS, floorY } from './layout.js'

// 지붕선 (StoneStage ROOF_PX 와 같은 값: roof.png 에서 잰 실제 선)
const ROOF = { peak: -132.3, slope: 0.4055, left: 18, right: 982 }
export const roofY = (x) => ROOF.peak + ROOF.slope * Math.abs(x - 500)

// 고정 난수 (그릴 때마다 모양이 바뀌지 않게)
function rand(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

/** 지붕 위 쌓인 눈: 4px 폭 기둥들. amount 0~1 로 두께가 늘어난다 */
export function roofSnow(amount = 1) {
  const r = rand(11)
  const out = []
  const thick = 2 + Math.round(4 * Math.min(1, amount))
  for (let x = ROOF.left; x < ROOF.right; x += 4) {
    const y = Math.round(roofY(x + 2))
    const h = thick + Math.round(r() * 2)
    out.push({ x, y: y - h + 2, w: 4, h, shade: r() < 0.3 })
  }
  return out
}

/** 땅 위 눈 (집 양옆 풀밭). 집 벽(40~960) 밖만 보인다 */
export function groundSnow(amount = 1) {
  const r = rand(5)
  const out = []
  const thick = 3 + Math.round(4 * Math.min(1, amount))
  for (const [a, b] of [[0, 44], [956, 1000]]) {
    for (let x = a; x < b; x += 4) {
      const h = thick + Math.round(r() * 3)
      out.push({ x, y: GROUND_Y - 6 - h + 4, w: 4, h, shade: r() < 0.25 })
    }
  }
  return out
}

/** 지붕 처마 끝에 단 전구. 두 무리로 번갈아 반짝인다 */
export function roofLights() {
  const cols = ['#ff6b6b', '#ffe66b', '#6bc7ff', '#9bff8a']
  const out = []
  let i = 0
  for (let x = 40; x <= 960; x += 22) {
    if (Math.abs(x - 500) < 14) continue
    out.push({ x: x - 2, y: Math.round(roofY(x) + 9), color: cols[i % 4], group: i % 2 })
    i++
  }
  return out
}

// 장식 그림 자리 (무대 좌표, 그림 왼쪽 위)
const tree = OBJECTS['hall:tree']
const door = OBJECTS['entrance:door']
export const DECOR_SPRITES = {
  tree: { x: tree.x - 22, y: floorY('hall') - 72, w: 44, h: 72 },
  presents: { x: tree.x - 60, y: floorY('hall') - 20, w: 47, h: 21 },
  wreath: { x: door.x - 9, y: floorY('entrance') - door.h + 2, w: 18, h: 21 },
  snowman: { x: 3, y: GROUND_Y - 48 + 2, w: 38, h: 48 },
  snowmanBuilding: { x: 3, y: GROUND_Y - 33 + 2, w: 38, h: 33 },
}
